import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import TransactionTable from "../components/TransactionTable";

export default function TransactionHistory({ shopName }) {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api.get("/transactions", { params: { search, type, date, sort, page, limit: 10 } })
      .then(({ data: result }) => setData(result))
      .catch((err) => setError(err.response?.data?.message || "Unable to load transactions"))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, type, date, sort, page]);

  const remove = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    try {
      await api.delete(`/transactions/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete transaction");
    }
  };

  return (
    <div>
      <Navbar title="Transaction History" shopName={shopName} />
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <section className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        <label className="relative">
          <Search className="absolute left-3 top-3 text-slate-400" size={17} />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search customer..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400" />
        </label>
        <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none">
          <option value="">All types</option>
          <option value="received">Cash Received</option>
          <option value="paid">Cash Paid</option>
        </select>
        <input type="date" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none" />
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-600 outline-none">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? <div className="py-16 text-center text-sm text-slate-400">Loading transactions...</div> : <TransactionTable transactions={data.items} onDelete={remove} />}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
          <span>{data.total} transaction(s)</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Previous</button>
            <span className="px-2 py-1.5">Page {data.page} of {Math.max(1, data.pages)}</span>
            <button disabled={page >= data.pages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 font-bold disabled:opacity-40">Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
