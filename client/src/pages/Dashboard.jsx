import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, IndianRupee, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/Navbar";
import SummaryCard from "../components/SummaryCard";
import { formatCurrency } from "../utils/formatCurrency";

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
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryCard title="Total Amount" value={formatCurrency(summary?.totalAmount)} icon={IndianRupee} tone="blue" note="Received minus paid" />
            <SummaryCard title="This Month Received" value={formatCurrency(summary?.monthReceived)} icon={ArrowDownRight} tone="green" note="Current calendar month" />
            <SummaryCard title="This Month Paid" value={formatCurrency(summary?.monthPaid)} icon={ArrowUpRight} tone="red" note="Current calendar month" />
          </section>
        </>
      )}
    </div>
  );
}
