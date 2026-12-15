import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";

export default function TransactionHistory({ shopName }) {
  const [months, setMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/transactions/monthly-summary")
      .then(({ data }) => setMonths(data.months))
      .catch((err) => setError(err.response?.data?.message || "Unable to load monthly totals"))
      .finally(() => setLoading(false));
  }, []);

  const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  const formatMonth = (value) => new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${value}-01T00:00:00+05:30`));

  return (
    <div>
      <Navbar title="Transaction History" shopName={shopName} />
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-bold text-slate-900">Monthly Totals</h2>
          <p className="mt-1 text-xs text-slate-500">Showing the latest 12 calendar months. Older transaction records are deleted.</p>
        </div>
        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Loading monthly totals...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3">Month</th>
                  <th className="px-5 py-3 text-right">Money In</th>
                  <th className="px-5 py-3 text-right">Money Out</th>
                </tr>
              </thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month.month} className="border-b border-slate-100 last:border-0">
                    <td className="px-5 py-4 font-semibold text-slate-800">{formatMonth(month.month)}</td>
                    <td className="px-5 py-4 text-right font-bold text-emerald-600">{money(month.received)}</td>
                    <td className="px-5 py-4 text-right font-bold text-red-600">{money(month.paid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
