import { LayoutDashboard, PlusCircle, History, Settings, Store } from "lucide-react";
import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/new", label: "New Transaction", icon: PlusCircle },
  { to: "/history", label: "Transaction History", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ shopName }) {
  return (
    <>
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-5 py-6">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white">
            <Store size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-bold text-slate-900">{shopName || "My Shop"}</p>
            <p className="text-xs text-slate-500">Transaction Notifier</p>
          </div>
        </div>
        <nav className="space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t border-slate-200 bg-white md:hidden">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                isActive ? "text-slate-900" : "text-slate-400"
              }`
            }
          >
            <Icon size={19} />
            {label === "Transaction History" ? "History" : label.replace("New ", "")}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
