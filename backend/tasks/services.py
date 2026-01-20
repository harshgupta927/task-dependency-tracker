from __future__ import annotations

from collections import defaultdict
from typing import Dict, List, Optional, Set

from django.db import transaction

from .models import Task, TaskDependency


class DependencyError(Exception):
    def __init__(self, message: str, cycle_path: Optional[List[int]] = None) -> None:
        super().__init__(message)
        self.message = message
        self.cycle_path = cycle_path or []


def _build_dependency_graph() -> Dict[int, List[int]]:
    """Return adjacency list mapping task_id -> list of depends_on_ids."""
    graph: Dict[int, List[int]] = defaultdict(list)
    for dep in TaskDependency.objects.all().only("task_id", "depends_on_id"):
        graph[dep.task_id].append(dep.depends_on_id)
    return graph


def _find_path_dfs(
    graph: Dict[int, List[int]], start: int, target: int
) -> Optional[List[int]]:
    """Return a path from start to target using DFS, or None if unreachable."""
    visited: Set[int] = set()
    path: List[int] = []

    def dfs(node: int) -> bool:
        visited.add(node)
        path.append(node)
        if node == target:
            return True
        for neighbor in graph.get(node, []):
            if neighbor in visited:
                continue
            if dfs(neighbor):
                return True
        path.pop()
        return False

    if dfs(start):
        return path
    return None


def detect_cycle_path(task_id: int, depends_on_id: int) -> Optional[List[int]]:
    """
    Check whether adding edge task_id -> depends_on_id would create a cycle.
    If so, return the exact cycle path like [task_id, ..., task_id].
    """
    graph = _build_dependency_graph()
    # If depends_on can reach task_id, adding the new edge creates a cycle.
    path = _find_path_dfs(graph, depends_on_id, task_id)
    if not path:
        return None
    return [task_id] + path


def recalculate_task_status(task: Task) -> bool:
    """
    Recalculate task status based on dependency rules.
    Returns True if status was changed.
    """
    if task.status == Task.STATUS_COMPLETED:
        return False

    dependency_statuses = list(
        Task.objects.filter(dependents__task=task).values_list("status", flat=True)
    )
    if not dependency_statuses:
        return False

    if Task.STATUS_BLOCKED in dependency_statuses:
        new_status = Task.STATUS_BLOCKED
    elif all(status == Task.STATUS_COMPLETED for status in dependency_statuses):
        new_status = Task.STATUS_IN_PROGRESS
    else:
        new_status = Task.STATUS_PENDING

    if new_status != task.status:
        task.status = new_status
        task.save(update_fields=["status", "updated_at"])
        return True
    return False


def update_dependents_after_status_change(task: Task) -> None:
    """Update all tasks that depend on the given task."""
    dependent_ids = (
        TaskDependency.objects.filter(depends_on=task).values_list("task_id", flat=True)
    )
    for dependent in Task.objects.filter(id__in=list(dependent_ids)):
        recalculate_task_status(dependent)


def create_dependency(task: Task, depends_on: Task) -> TaskDependency:
    if task.id == depends_on.id:
        raise DependencyError("Task cannot depend on itself.")

    cycle_path = detect_cycle_path(task.id, depends_on.id)
    if cycle_path:
        raise DependencyError("Circular dependency detected.", cycle_path)

    with transaction.atomic():
        dependency = TaskDependency.objects.create(task=task, depends_on=depends_on)
        recalculate_task_status(task)

    return dependency
