const API_BASE = "/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!response.ok) {
    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = { error: "Unexpected server error." };
    }
    const error = new Error(payload.error || "Request failed.");
    error.payload = payload;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function getTasks() {
  return request("/tasks/");
}

export function createTask(data) {
  return request("/tasks/", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export function updateTask(taskId, data) {
  return request(`/tasks/${taskId}/`, {
    method: "PATCH",
    body: JSON.stringify(data)
  });
}

export function deleteTask(taskId) {
  return request(`/tasks/${taskId}/`, { method: "DELETE" });
}

export function addDependency(taskId, dependsOnId) {
  return request(`/tasks/${taskId}/dependencies/`, {
    method: "POST",
    body: JSON.stringify({ depends_on_id: dependsOnId })
  });
}
