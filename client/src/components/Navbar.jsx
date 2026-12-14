import { CalendarDays } from "lucide-react";

export default function Navbar({ title, shopName, action }) {
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  return (
    <header className="mb-6 flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-slate-500">{shopName || "My Shop"}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 sm:flex">
          <CalendarDays size={16} />
          {date}
        </div>
        {action}
      </div>
    </header>
  );
}
