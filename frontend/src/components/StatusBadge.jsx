const STATUS_STYLES = {
  Available: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Rented: "bg-amber-100 text-amber-800 border-amber-200",
  Maintenance: "bg-rose-100 text-rose-800 border-rose-200",
};

export default function StatusBadge({ status = "Available" }) {
  const style = STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {status}
    </span>
  );
}
