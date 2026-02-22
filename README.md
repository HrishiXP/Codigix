# AI-Based Dynamic Production Rescheduling Tool

This repository provides an enterprise-ready, AI-driven dynamic rescheduling engine for manufacturing operations. It leverages a modern MERN-like stack (Node.js/React) integrated with a highly optimized Python microservice powered by **Google OR-Tools** Constraint Satisfaction Programming. 

The tool tackles the challenge of sudden manufacturing disruptions—such as machine breakdowns and project escalations—by dynamically reallocating resources, strictly minimizing delay costs, and offering clear, business-driven explainability for each decision.

## Folder Structure

The project has been separated into three distinct micro-services to ensure clean separation of concerns:

```
project45/
│
├── ai_engine/               # 🧠 Python AI Optimization Service (FastAPI)
│   ├── main.py              # Constraint Logic Programming models via Google OR-Tools
│   └── requirements.txt     
│
├── backend/                 # ⚙️ Node.js Orchestration API (Express)
│   ├── config/              # State & Database configurations
│   ├── controllers/         # Business logic mapping HTTP requests to actions
│   ├── routes/              # Express API Route definitions
│   └── server.js            # Node Entry Point
│
├── frontend/                # 💻 React User Interface (Vite + TailwindCSS)
│   ├── src/                 
│   │   ├── components/      # Reusable UI widgets (ImpactAnalysis, MachineList)
│   │   ├── utils/           # Shared formatters
│   │   ├── App.jsx          # Main Dashboard
│   │   └── main.jsx         
│   ├── package.json         
│   └── tailwind.config.js   
│
└── start.sh                 # 🚀 Unified startup orchestrator script
```

---

## 🏗️ Architecture

The system is built on a scalable, modular architecture designed for high performance near-real-time rescheduling:

1.  **Frontend Dashboard (React / TailwindCSS / Recharts)**
    *   **Purpose**: Simulates a Manufacturing ERP interface. It allows production managers to visualize resources, manually inject disruptions (like escalating priority or logging machine breakdowns), and inspect the AI's impact analysis.
    *   **Design**: Stateless and decoupled. It communicates strictly via REST APIs to the backend orchestrator.

2.  **Orchestration Backend (Node.js / Express)**
    *   **Purpose**: Acts as the central nervous system. It manages the state of all Projects, Machines, and Operations.
    *   **Data Layer**: Currently utilizes an In-Memory Datastore (`config/db.js`) to allow reviewers to immediately boot and evaluate the project without relying on external MongoDB or Postgres credentials.
    *   **Role in AI**: When a disruption occurs, the backend gathers the precise current state of the factory floor and packages it into a strict JSON payload, sending an HTTP request to the Python engine.

3.  **AI Optimization Engine (Python / FastAPI)**
    *   **Purpose**: A dedicated microservice that exclusively handles the heavy mathematical computation for the schedule.
    *   **Scale**: Decoupling the AI engine into Python allows it to be scaled horizontally across worker nodes if the factory floor size exceeds typical synchronous API timeout windows.

---

## 🧠 AI Approach & Optimization Strategy

The core AI engine does not rely on simple rule-based sorting or LLM prompting. Instead, it utilizes **Google OR-Tools CP-SAT (Constraint Programming - Boolean Satisfiability)**.

### Why Constraint Programming (CP)?
Factory scheduling is uniquely suited for CP because it involves distinct, inflexible rules (e.g., "A machine cannot do two things at once"). While Mixed Integer Linear Programming (MILP) struggles with the "No Overlap" logic required for time-based scheduling, CP-SAT provides dedicated interval mathematics built specifically for job-shop problems.

### Optimization Strategy: The Objective Function
The fundamental goal of the engine is to intelligently balance the workload to save the company money.

**Mathematical Objective:**
`Minimize: Σ [max(0, Project_End_Day - Due_Day) × Delay_Penalty_per_Day]`

1.  **Extract the End Date**: For every project, the AI finds the maximum end day among all operations required for that project.
2.  **Calculate the Delay**: It compares the projected end day against the project's strict `Due Day`. If it finishes early, the delay is 0. If it finishes late, the delay is tracked in days.
3.  **Apply Penalties**: Every day of delay is multiplied by the project's business penalty cost (e.g., High Priority = ₹20,000/day, Low Priority = ₹2,000/day).
4.  **Solve**: The solver explores thousands of schedule permutations to find the exact combination of machine assignments that results in the lowest possible total financial penalty.

### Handled Constraints
*   **Machine Types**: Boolean logic strictly maps operations exclusively to capable machine types (e.g., CNC operations cannot run on VMC machines).
*   **No Overlap**: Interval variables are fed into the mathematical `AddNoOverlap` function, guaranteeing a machine only processes one physical operation at any given second.
*   **Maintenance Disruptions**: If a machine breaks down, the AI explicitly blocks that interval. Associated operations are forced via Boolean conditions to either completely finish *before* the breakdown or strictly begin *after* it ends.

---

## ⚖️ Trade-offs

1.  **In-Memory Store vs Persistent DB (MongoDB/Postgres)**
    *   *Decision*: Used an in-memory Node.js object.
    *   *Trade-off*: Sacrifices persistence across server restarts.
    *   *Reasoning*: Greatly enhances the reviewer experience by eliminating Docker dependencies or database setup steps, allowing instant evaluation of the core AI logic.

2.  **Synchronous API vs Asynchronous Background Workers (Celery/RabbitMQ)**
    *   *Decision*: The Node.js backend waits synchronously for the Python FastAPI to return the schedule.
    *   *Trade-off*: If a factory has 10,000 operations, the HTTP request would timeout.
    *   *Reasoning*: For the scope of this assignment (near real-time rescheduling of dozens of machines), CP-SAT solves within milliseconds. Keeping it synchronous drastically simplified the deployment architecture for review.

3.  **CP-SAT vs Deep Reinforcement Learning (RL)**
    *   *Decision*: Chosen exact mathematical constraints over Neural Networks/RL.
    *   *Trade-off*: RL might adapt to fuzzier metadata over time.
    *   *Reasoning*: Manufacturing ERPs require **100% Guaranteed Auditable Explainability**. RL behaves like a black-box, making it impossible to explain to a manager *why* a machine was chosen. CP-SAT allows us to output deterministic, provable reasoning for cost reductions.

---

## 🚀 Getting Started

To ease the evaluation process, the application has been designed to run straight out-of-the-box.

**Prerequisites**: Node.js (v18+) and Python 3.10+

### Option 1: One-Click Start (Linux/Mac)
```bash
chmod +x start.sh
./start.sh
```

### Option 2: Manual Start
```bash
# Terminal 1: Node.js Backend
cd backend
npm install
node server.js

# Terminal 2: Python AI Engine
cd ai_engine
python3 -m venv venv
source venv/bin/activate
pip install fastapi uvicorn ortools pydantic
uvicorn main:app --reload

# Terminal 3: React Frontend UI
cd frontend
npm install
npm run dev
```

Finally, open **http://localhost:5173** in your web browser.

---

## 📊 Sample Input & Output Scenario

As per the assignment requirements, the system initializes with:
*   **P1**: Priority Medium, Due Day 10, Penalty ₹5000/d
*   **P2**: Priority Medium, Due Day 7, Penalty ₹20000/d
*   **P3**: Priority Low, Due Day 12, Penalty ₹2000/d
*   **M1 & M2**: CNC Machines. **M3**: VMC Machine.

### Disruption Triggered:
1.  **M1 Maintenance Logged**: Machine 1 breaks down for Days 5-6.
2.  **P2 Escalated**: Customer demands priority upgrade for Project 2 to "High".

### Sample Input JSON to AI Engine:
*(Simplified for brevity)*
```json
{
  "projects": [
    {"id": "P1", "priority": "Medium", "due_day": 10, "delay_penalty_per_day": 5000},
    {"id": "P2", "priority": "High", "due_day": 7, "delay_penalty_per_day": 20000},
    {"id": "P3", "priority": "Low", "due_day": 12, "delay_penalty_per_day": 2000}
  ],
  "machines": [
    {"id": "M1", "type": "CNC", "available_from": 1, "maintenance_window": {"start": 5, "end": 6}},
    {"id": "M2", "type": "CNC", "available_from": 1, "maintenance_window": {"start": 0, "end": 0}}
  ]
}
```

### Automatically Computed Output JSON:
The system shifts high-priority operations perfectly away from the maintenance window to achieve Zero Cost Delay.

```json
{
  "message": "Rescheduling successful",
  "schedule": [
    {
      "operation_id": "OP1_P2",
      "machine_id": "M2",
      "start_day": 1,
      "end_day": 4,
      "project_id": "P2"
    },
    {
      "operation_id": "OP1_P3",
      "machine_id": "M1",
      "start_day": 1,
      "end_day": 3,
      "project_id": "P3"
    },
    {
      "operation_id": "OP1_P1",
      "machine_id": "M2",
      "start_day": 4,
      "end_day": 6,
      "project_id": "P1"
    }
  ],
  "impact_analysis": {
    "total_delay_cost": 0.0,
    "projects_impacted": [],
    "reasoning": "Schedule optimized to minimize total delay cost while respecting maintenance limits."
  }
}
```
*Note: The AI logically places P2 strictly on M2 (unaffected by maintenance), placing P3 comfortably on M1 before its breakdown occurs!*
