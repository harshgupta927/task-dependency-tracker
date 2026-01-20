import { useEffect, useMemo, useState } from "react";
import {
  addDependency,
  createTask,
  deleteTask,
  getTasks,
  updateTask
} from "./api";
import TaskForm from "./components/TaskForm.jsx";
import TaskList from "./components/TaskList.jsx";
import DependencyForm from "./components/DependencyForm.jsx";
import Graph from "./components/Graph.jsx";

const STATUS_COLORS = {
  pending: "bg-gray-200 text-gray-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  blocked: "bg-red-100 text-red-700"
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyAction, setBusyAction] = useState(false);
  const [checkingDependency, setCheckingDependency] = useState(false);

  const dependencyMap = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => map.set(task.id, task.dependencies || []));
    return map;
  }, [tasks]);

  const dependentsMap = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => map.set(task.id, []));
    tasks.forEach((task) => {
      (task.dependencies || []).forEach((depId) => {
        if (map.has(depId)) {
          map.get(depId).push(task.id);
        }
      });
    });
    return map;
  }, [tasks]);

  async function refreshTasks() {
    setLoading(true);
    setError("");
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (err) {
      setError(err.message || "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshTasks();
  }, []);

  async function handleCreateTask(payload) {
    setBusyAction(true);
    setActionError("");
    try {
      await createTask(payload);
      await refreshTasks();
    } catch (err) {
      setActionError(err.message || "Failed to create task.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleStatusChange(taskId, status, updatedAt) {
    setBusyAction(true);
    setActionError("");
    try {
      await updateTask(taskId, { status, updated_at: updatedAt });
      await refreshTasks();
    } catch (err) {
      setActionError(err.message || "Failed to update status.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleDeleteTask(taskId) {
    const dependents = dependentsMap.get(taskId) || [];
    const message = dependents.length
      ? `This task is a dependency for ${dependents.length} task(s). Deleting it will remove those dependencies. Continue?`
      : "Are you sure you want to delete this task?";

    if (!window.confirm(message)) {
      return;
    }

    setBusyAction(true);
    setActionError("");
    try {
      await deleteTask(taskId);
      await refreshTasks();
    } catch (err) {
      setActionError(err.message || "Failed to delete task.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleAddDependency(taskId, dependsOnId) {
    setCheckingDependency(true);
    setActionError("");
    try {
      await addDependency(taskId, dependsOnId);
      await refreshTasks();
    } catch (err) {
      const cyclePath = err.payload?.cycle_path;
      if (cyclePath?.length) {
        setActionError(`Circular dependency detected: ${cyclePath.join(" → ")}`);
      } else {
        setActionError(err.message || "Failed to add dependency.");
      }
    } finally {
      setCheckingDependency(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <h1 className="text-2xl font-semibold">Task Dependency Tracker</h1>
          <p className="text-sm text-slate-600">
            Manage tasks, dependencies, and visualize progress.
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-6">
            <TaskForm onCreate={handleCreateTask} disabled={busyAction} />
            <DependencyForm
              tasks={tasks}
              dependencies={dependencyMap}
              onAdd={handleAddDependency}
              loading={checkingDependency}
            />
            {actionError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
                {actionError}
              </div>
            ) : null}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold mb-3">Dependency Graph</h2>
            <Graph tasks={tasks} />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Tasks</h2>
            {loading ? (
              <span className="text-xs text-slate-500">Loading...</span>
            ) : null}
          </div>
          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          {!loading && tasks.length === 0 ? (
            <div className="text-sm text-slate-500">No tasks yet. Add one above.</div>
          ) : null}
          {tasks.length > 0 ? (
            <TaskList
              tasks={tasks}
              statusColors={STATUS_COLORS}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteTask}
              disabled={busyAction}
            />
          ) : null}
        </section>
      </main>
    </div>
  );
}
