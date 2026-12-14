import { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import SMSPreview from "../components/SMSPreview";
import { generateSMS } from "../utils/generateSMS";

const initialForm = {
  transactionType: "received",
  personName: "",
  amount: "",
  description: "",
  recordedBy: "",
};

export default function NewTransaction({ shopName }) {
  const [form, setForm] = useState(initialForm);
  const [ownerPhone, setOwnerPhone] = useState("");
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/settings").then(({ data }) => setOwnerPhone(data.ownerPhone || "")).catch(() => {});
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!form.personName.trim() || !form.description.trim()) {
      setError("Name and description are required.");
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/transactions", { ...form, amount: Number(form.amount) });
      setSaved(data);
      setMessage(generateSMS(data));
      setNotice("Transaction saved. Review the SMS before opening it.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save transaction");
    } finally {
      setLoading(false);
    }
  };

  const sendSMS = async () => {
    if (!ownerPhone || !saved) return;
    try {
      await api.patch(`/transactions/${saved._id}/sms-status`, { smsStatus: "pending_confirmation" });
      setSaved((current) => ({ ...current, smsStatus: "pending_confirmation" }));
      const smsUrl = `sms:${ownerPhone}?body=${encodeURIComponent(message)}`;
      window.location.href = smsUrl;
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update SMS status");
    }
  };

  const markSent = async () => {
    try {
      await api.patch(`/transactions/${saved._id}/sms-status`, { smsStatus: "marked_sent" });
      setSaved((current) => ({ ...current, smsStatus: "marked_sent" }));
      setNotice("Marked sent manually. This does not verify delivery.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update SMS status");
    }
  };

  const reset = () => {
    setForm(initialForm);
    setSaved(null);
    setMessage("");
    setNotice("");
    setError("");
  };

  return (
    <div>
      <Navbar title="New Transaction" shopName={shopName} />
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={17} />{notice}</div>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-lg font-bold text-slate-900">Transaction Details</h2>
          <fieldset className="mb-5">
            <legend className="mb-2 text-sm font-bold text-slate-700">Transaction Type</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["received", "Cash Received", "border-emerald-200 bg-emerald-50 text-emerald-700"],
                ["paid", "Cash Paid", "border-red-200 bg-red-50 text-red-600"],
              ].map(([value, label, tone]) => (
                <label key={value} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-bold transition ${form.transactionType === value ? tone : "border-slate-200 text-slate-500"}`}>
                  <input type="radio" name="type" value={value} checked={form.transactionType === value} onChange={() => update("transactionType", value)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-700">
              Customer / Person Name
              <input value={form.personName} onChange={(e) => update("personName", e.target.value)} placeholder="Enter name" className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
            </label>
            <label className="text-sm font-bold text-slate-700">
              Amount (INR)
              <div className="relative mt-2">
                <span className="absolute left-3.5 top-3 text-slate-400">₹</span>
                <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => update("amount", e.target.value)} placeholder="0.00" className="w-full rounded-xl border border-slate-200 py-3 pl-8 pr-3.5 font-normal outline-none focus:border-slate-400" />
              </div>
            </label>
          </div>
          <label className="mt-4 block text-sm font-bold text-slate-700">
            Description / Purpose
            <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={3} placeholder="What was this transaction for?" className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
          </label>
          <label className="mt-4 block text-sm font-bold text-slate-700">
            Recorded By <span className="font-normal text-slate-400">(optional)</span>
            <input value={form.recordedBy} onChange={(e) => update("recordedBy", e.target.value)} placeholder="Employee name" className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
          </label>
          <div className="mt-6 flex gap-3">
            <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60">
              {loading ? "Saving..." : "Save Transaction"}
            </button>
            {saved && (
              <button type="button" onClick={reset} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">
                <RotateCcw size={16} /> Add Another
              </button>
            )}
          </div>
        </form>
        <SMSPreview
          ownerPhone={ownerPhone}
          message={message}
          onMessageChange={setMessage}
          onSend={sendSMS}
          onMarkSent={markSent}
          transactionId={saved?._id}
        />
      </div>
    </div>
  );
}
