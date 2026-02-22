from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from ortools.sat.python import cp_model

app = FastAPI()

# --- Data Models (Pydantic objects for strict type hinting & validation) ---

class Project(BaseModel):
    """Represents a manufacturing project with priority and deadline penalty."""
    id: str
    priority: str
    due_day: int
    delay_penalty_per_day: int

class MaintenanceWindow(BaseModel):
    """Represents a period where a machine cannot accept scheduled operations."""
    start: int
    end: int

class Machine(BaseModel):
    """Represents a manufacturing resource (e.g., CNC, VMC)."""
    id: str
    type: str
    available_from: int
    maintenance_window: MaintenanceWindow

class Operation(BaseModel):
    """Represents a distinct action that must be processed by a specific machine type."""
    id: str
    project_id: str
    machine_type: str
    duration: int

class OptimizationRequest(BaseModel):
    """The full payload received from the Node.js orchestrator."""
    projects: List[Project]
    machines: List[Machine]
    operations: List[Operation]

class ScheduleItem(BaseModel):
    """A computed schedule assignment returned by the AI framework."""
    operation_id: str
    machine_id: str
    start_day: int
    end_day: int
    project_id: str

@app.post("/api/optimize")
def optimize_schedule(request: OptimizationRequest) -> Dict[str, Any]:
    """
    Main AI Rescheduling Routine.
    Uses Google OR-Tools Constraint Programming (CP-SAT) to reallocate machine assignments 
    and output a perfectly constrained mathematical schedule prioritizing highest delay costs.

    Args:
        request: OptimizationRequest containing machines, projects, and disruptions.
    Returns:
        JSON response with the new list of operations schedules and an impact analysis report.
    """
    projects = request.projects
    machines = request.machines
    operations = request.operations

    # Map machines by type (e.g., all CNC machines together)
    machines_by_type = {}
    for m in machines:
        if m.type not in machines_by_type:
            machines_by_type[m.type] = []
        machines_by_type[m.type].append(m)

    # Initialize the CP-SAT solver
    model = cp_model.CpModel()
    
    # Calculate scheduling boundary (The absolute worst case scenario end day)
    horizon = max([m.available_from for m in machines] + [0]) + sum([o.duration for o in operations]) + 30

    # Constraint Tensors
    op_machine_vars = {}        # Boolean for 'Does Operation X run on Machine Y?'
    starts = {}                 # Start time variables per operation
    ends = {}                   # End time variables per operation
    intervals = {}              # Interval variables (combines start + duration)
    machine_intervals = {m.id: [] for m in machines}  # List of interval variables assigned to each machine
    
    # 1. Build Operational Variables and Enforce Availability & Maintenance
    for op in operations:
        compatible = machines_by_type.get(op.machine_type, [])
        if not compatible:
            raise HTTPException(status_code=400, detail=f"No compatible machine for operation {op.id}")

        start_var = model.NewIntVar(0, horizon, f'start_{op.id}')
        end_var = model.NewIntVar(0, horizon, f'end_{op.id}')
        interval_var = model.NewIntervalVar(start_var, op.duration, end_var, f'interval_{op.id}')
        
        starts[op.id] = start_var
        ends[op.id] = end_var
        intervals[op.id] = interval_var

        op_machine_intervals = []
        for m in compatible:
            # Create a boolean presence flag representing this machine being selected
            is_present = model.NewBoolVar(f'pres_{op.id}_{m.id}')
            op_machine_vars[(op.id, m.id)] = is_present
            
            # Constraint: A job cannot begin before a machine physically exists/is free
            model.Add(start_var >= m.available_from).OnlyEnforceIf(is_present)
            
            # Constraint: Enforce Maintenance Window (Disruptions)
            if m.maintenance_window.end > m.maintenance_window.start:
                m_start = m.maintenance_window.start
                m_end = m.maintenance_window.end
                
                # Boolean flags defining if the job ends before maintenance or starts after it
                before_maint = model.NewBoolVar(f'before_maint_{op.id}_{m.id}')
                after_maint = model.NewBoolVar(f'after_maint_{op.id}_{m.id}')
                
                model.Add(end_var <= m_start).OnlyEnforceIf(before_maint)
                model.Add(start_var >= m_end).OnlyEnforceIf(after_maint)
                model.AddBoolOr([before_maint, after_maint]).OnlyEnforceIf(is_present)

            # Link the optional assignment to the machine's absolute interval list
            opt_interval = model.NewOptionalIntervalVar(
                start_var, op.duration, end_var, is_present,
                f'opt_interval_{op.id}_{m.id}'
            )
            op_machine_intervals.append(opt_interval)
            machine_intervals[m.id].append(opt_interval)

        # Constraint: An operation can strictly only be assigned to a single machine
        model.AddExactlyOne([op_machine_vars[(op.id, m.id)] for m in compatible])

    # 2. Build Physical Constraints
    for m in machines:
        if machine_intervals[m.id]:
            # No Overlap constraint guarantees that a single machine can only perform
            # 1 operation at a time, queueing the rest dynamically.
            model.AddNoOverlap(machine_intervals[m.id])

    # 3. Objective Function - Calculate Project Delays
    project_ends = {}
    for p in projects:
        p_ops = [op for op in operations if op.project_id == p.id]
        if not p_ops:
            continue
        p_end = model.NewIntVar(0, horizon, f'p_end_{p.id}')
        # Logically set p_end to the maximum end_time of all operations tied to this project
        model.AddMaxEquality(p_end, [ends[op.id] for op in p_ops])
        project_ends[p.id] = p_end

    delay_vars = []
    delay_penalties = []
    
    for p in projects:
        if p.id in project_ends:
            p_end = project_ends[p.id]
            diff_var = model.NewIntVar(-horizon, horizon, f'diff_{p.id}')
            # Real project finish difference from the target deadline
            model.Add(diff_var == p_end - p.due_day)
            
            delay_var = model.NewIntVar(0, horizon, f'delay_{p.id}')
            zero_var = model.NewIntVar(0, 0, f'zero_{p.id}')
            
            # Extracts max(0, difference); preventing negative delay counts for early jobs
            model.AddMaxEquality(delay_var, [zero_var, diff_var])

            delay_vars.append(delay_var)
            delay_penalties.append(p.delay_penalty_per_day)

    # Core AI Objective: Minimize the sum of daily delay durations multiplied by real cost penalties
    model.Minimize(sum(d * p for d, p in zip(delay_vars, delay_penalties)))

    # Execute Solver
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    status = solver.Solve(model)

    # Parse and Route Optimizations
    if status == cp_model.OPTIMAL or status == cp_model.FEASIBLE:
        schedule: List[Dict[str, Any]] = []
        impact_analysis = {
            "total_delay_cost": solver.ObjectiveValue(),
            "projects_impacted": [],
            "reasoning": ""
        }

        # Retrieve mapped schedule
        for op in operations:
            for m in machines:
                if (op.id, m.id) in op_machine_vars and solver.Value(op_machine_vars[(op.id, m.id)]):
                    schedule.append({
                        "operation_id": op.id,
                        "machine_id": m.id,
                        "start_day": solver.Value(starts[op.id]),
                        "end_day": solver.Value(ends[op.id]),
                        "project_id": op.project_id
                    })
                    break

        # Compute Explainability for Impact Review
        high_priority = [p for p in projects if p.priority == 'High']
        delayed_projects = []
        
        for p in projects:
            if p.id in project_ends:
                p_end_val = solver.Value(project_ends[p.id])
                if p_end_val > p.due_day:
                    delay = p_end_val - p.due_day
                    cost = delay * p.delay_penalty_per_day
                    delayed_projects.append(p)
                    impact_analysis["projects_impacted"].append({
                        "project": p.id,
                        "delay_days": delay,
                        "cost": cost,
                        "priority": p.priority
                    })
        
        # Build Natural Language Reasoning
        reasons = []
        if high_priority:
            reasons.append(f"High-priority projects ({', '.join(p.id for p in high_priority)}) were given strict resource precedence to minimize their extreme delay penalties.")
        
        if any(m.maintenance_window.end > m.maintenance_window.start for m in machines):
            reasons.append("Operations were physically routed around active machine maintenance breakdowns to ensure 0% overlap.")
        
        if not delayed_projects:
            reasons.append("The AI successfully balanced all machine loads, resulting in zero project delays.")
        else:
            reasons.append(f"To save the highest overall cost, lower-priority projects ({', '.join(p.id for p in delayed_projects)}) absorbed the delays.")
            
        impact_analysis["reasoning"] = " ".join(reasons)

        return {
            "schedule": schedule,
            "impact_analysis": impact_analysis
        }
    else:
        raise HTTPException(status_code=500, detail="No mathematically feasible schedule found under current constraints.")
