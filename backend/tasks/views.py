from django.db import IntegrityError
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Task, TaskDependency
from .serializers import (
    TaskDependencyCreateSerializer,
    TaskDependencySerializer,
    TaskSerializer,
)
from .services import (
    DependencyError,
    create_dependency,
    recalculate_task_status,
    update_dependents_after_status_change,
)


class TaskViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.UpdateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Task.objects.all().order_by("id")
    serializer_class = TaskSerializer

    def partial_update(self, request, *args, **kwargs):
        task = self.get_object()
        previous_status = task.status

        client_updated_at = request.data.get("updated_at")
        if client_updated_at:
            parsed = parse_datetime(client_updated_at)
            if not parsed:
                return Response(
                    {"error": "Invalid updated_at value."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if timezone.is_naive(parsed):
                parsed = timezone.make_aware(parsed, timezone.utc)
            if task.updated_at > parsed:
                return Response(
                    {"error": "Task was updated by another request. Refresh and retry."},
                    status=status.HTTP_409_CONFLICT,
                )

        serializer = self.get_serializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        task.refresh_from_db()

        # Enforce dependency-driven status rules (if not completed).
        recalculate_task_status(task)

        if previous_status != task.status and task.status == Task.STATUS_COMPLETED:
            update_dependents_after_status_change(task)
        elif previous_status != task.status:
            update_dependents_after_status_change(task)

        return Response(self.get_serializer(task).data)

    def destroy(self, request, *args, **kwargs):
        task = self.get_object()
        dependent_ids = list(
            TaskDependency.objects.filter(depends_on=task).values_list("task_id", flat=True)
        )
        self.perform_destroy(task)

        for dependent in Task.objects.filter(id__in=dependent_ids):
            recalculate_task_status(dependent)

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], url_path="dependencies")
    def add_dependency(self, request, pk=None):
        task = self.get_object()
        serializer = TaskDependencyCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        depends_on_id = serializer.validated_data["depends_on_id"]
        depends_on = Task.objects.get(id=depends_on_id)

        try:
            dependency = create_dependency(task=task, depends_on=depends_on)
        except DependencyError as exc:
            payload = {"error": exc.message}
            if exc.cycle_path:
                payload["cycle_path"] = exc.cycle_path
            return Response(payload, status=status.HTTP_400_BAD_REQUEST)
        except IntegrityError:
            return Response(
                {"error": "Dependency already exists."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(TaskDependencySerializer(dependency).data, status=status.HTTP_201_CREATED)
