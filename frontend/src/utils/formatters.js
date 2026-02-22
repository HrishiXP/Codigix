export const formatCurrency = (value) => `₹${value.toLocaleString()}`;

export const getPriorityColors = (priority) => {
    switch (priority) {
        case 'High':
            return 'bg-red-500/20 text-red-400';
        case 'Medium':
            return 'bg-yellow-500/20 text-yellow-400';
        default:
            return 'bg-blue-500/20 text-blue-400';
    }
};
