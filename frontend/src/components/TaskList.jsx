const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  blocked: "Blocked"
};

export default function TaskList({
  tasks,
  statusColors,
  onStatusChange,
  onDelete,
  disabled
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="pb-2">Task</th>
            <th className="pb-2">Status</th>
            <th className="pb-2">Updated</th>
            <th className="pb-2">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {tasks.map((task) => (
            <tr key={task.id}>
              <td className="py-3 pr-4">
                <div className="font-medium text-slate-900">{task.title}</div>
                <div className="text-xs text-slate-500">{task.description}</div>
              </td>
              <td className="py-3 pr-4">
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${statusColors[task.status]}`}
                  >
                    {STATUS_LABELS[task.status]}
                  </span>
                  <select
                    value={task.status}
                    onChange={(event) =>
                      onStatusChange(task.id, event.target.value, task.updated_at)
                    }
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                    disabled={disabled}
                  >
                    {Object.keys(STATUS_LABELS).map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
              </td>
              <td className="py-3 pr-4 text-xs text-slate-500">
                {new Date(task.updated_at).toLocaleString()}
              </td>
              <td className="py-3">
                <button
                  onClick={() => onDelete(task.id)}
                  disabled={disabled}
                  className="rounded-md border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
