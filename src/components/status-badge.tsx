const STYLES: Record<string, string> = {
  COMPLETE: "bg-emerald-100 text-emerald-800",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  INACTIVE: "bg-slate-200 text-slate-600",
  INCOMPLETE: "bg-amber-100 text-amber-800",
  PENDING_VERIFICATION: "bg-blue-100 text-blue-800",
  CORRECTION_REQUESTED: "bg-orange-100 text-orange-800",
  DELETION_REQUESTED: "bg-red-100 text-red-800",
  OPEN: "bg-amber-100 text-amber-800",
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  RESOLVED: "bg-emerald-100 text-emerald-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${STYLES[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
