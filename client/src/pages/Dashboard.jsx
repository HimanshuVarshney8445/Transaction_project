import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, IndianRupee, ReceiptText, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/Navbar";
import SummaryCard from "../components/SummaryCard";
import TransactionTable from "../components/TransactionTable";

export default function Dashboard({ shopName }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/transactions/dashboard/summary")
      .then(({ data }) => setSummary(data))
      .catch((err) => setError(err.response?.data?.message || "Unable to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

  return (
    <div>
      <Navbar
        title="Dashboard"
        shopName={shopName}
        action={
          <Link to="/new" className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
            <Plus size={17} /><span className="hidden sm:inline">New Transaction</span>
          </Link>
        }
      />
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">Loading dashboard...</div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard title="Cash Received" value={money(summary?.received)} icon={ArrowDownRight} tone="green" note="Today's total" />
            <SummaryCard title="Cash Paid" value={money(summary?.paid)} icon={ArrowUpRight} tone="red" note="Today's total" />
            <SummaryCard title="Net Cash" value={money(summary?.net)} icon={IndianRupee} tone="blue" note="Received minus paid" />
            <SummaryCard title="Transactions" value={summary?.count || 0} icon={ReceiptText} tone="slate" note="Recorded today" />
          </section>
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-bold text-slate-900">Recent Transactions</h2>
                <p className="mt-0.5 text-xs text-slate-400">Latest shop activity</p>
              </div>
              <Link to="/history" className="text-sm font-bold text-slate-600 hover:text-slate-900">View all</Link>
            </div>
            <TransactionTable transactions={summary?.recent || []} compact />
          </section>
        </>
      )}
    </div>
  );
}
