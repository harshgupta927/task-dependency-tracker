from rest_framework import serializers

from .models import Task, TaskDependency


class TaskSerializer(serializers.ModelSerializer):
    dependencies = serializers.SerializerMethodField()

    def get_dependencies(self, obj: Task):
        return list(obj.dependencies.values_list("depends_on_id", flat=True))

    class Meta:
        model = Task
        fields = [
            "id",
            "title",
            "description",
            "status",
            "dependencies",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class TaskStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = ["status"]


class TaskDependencyCreateSerializer(serializers.Serializer):
    depends_on_id = serializers.IntegerField()

    def validate_depends_on_id(self, value: int) -> int:
        if not Task.objects.filter(id=value).exists():
            raise serializers.ValidationError("depends_on task does not exist.")
        return value


class TaskDependencySerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskDependency
        fields = ["id", "task", "depends_on", "created_at"]
        read_only_fields = ["id", "created_at"]
