export default function SummaryCard({ title, value, icon: Icon, tone = "slate", note }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-600",
    blue: "bg-blue-50 text-blue-700",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        </div>
        {Icon && (
          <div className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}>
            <Icon size={19} />
          </div>
        )}
      </div>
      {note && <p className="mt-3 text-xs font-medium text-slate-400">{note}</p>}
    </div>
  );
}
