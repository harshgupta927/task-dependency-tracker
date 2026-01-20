import { useMemo, useState } from "react";

export default function DependencyForm({ tasks, dependencies, onAdd, loading }) {
  const [taskId, setTaskId] = useState("");
  const [dependsOnId, setDependsOnId] = useState("");
  const [error, setError] = useState("");

  const taskOptions = useMemo(() => tasks, [tasks]);

  const dependencyOptions = useMemo(() => {
    if (!taskId) {
      return tasks;
    }
    return tasks.filter((task) => String(task.id) !== String(taskId));
  }, [tasks, taskId]);

  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!taskId || !dependsOnId) {
      setError("Select both tasks.");
      return;
    }

    if (String(taskId) === String(dependsOnId)) {
      setError("A task cannot depend on itself.");
      return;
    }

    const currentDependencies = dependencies.get(Number(taskId)) || [];
    if (currentDependencies.includes(Number(dependsOnId))) {
      setError("This dependency already exists.");
      return;
    }

    onAdd(Number(taskId), Number(dependsOnId));
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold mb-3">Add Dependency</h2>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Task</label>
          <select
            value={taskId}
            onChange={(event) => setTaskId(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          >
            <option value="">Select task</option>
            {taskOptions.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Depends on</label>
          <select
            value={dependsOnId}
            onChange={(event) => setDependsOnId(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            disabled={loading}
          >
            <option value="">Select dependency</option>
            {dependencyOptions.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </div>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Checking..." : "Add Dependency"}
        </button>
      </form>
    </div>
  );
}
