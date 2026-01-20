const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  blocked: "Blocked"
};

export default function StatusBadge({ status, className }) {
  return (
    <span className={className}>{STATUS_LABELS[status] || status}</span>
  );
}
