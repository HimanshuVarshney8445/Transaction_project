import { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import api from "../services/api";
import Navbar from "../components/Navbar";

export default function Settings({ shopName, onSettingsSaved }) {
  const [form, setForm] = useState({ shopName: shopName || "My Shop", ownerPhone: "", smsTemplate: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api.get("/settings")
      .then(({ data }) => setForm({ shopName: data.shopName || "My Shop", ownerPhone: data.ownerPhone || "", smsTemplate: data.smsTemplate || "" }))
      .catch((err) => setError(err.response?.data?.message || "Unable to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const { data } = await api.put("/settings", form);
      setForm({ shopName: data.shopName, ownerPhone: data.ownerPhone, smsTemplate: data.smsTemplate || "" });
      onSettingsSaved(data);
      setSuccess("Settings saved successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Navbar title="Settings" shopName={shopName} />
      {error && <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"><CheckCircle2 size={17} />{success}</div>}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-400">Loading settings...</div>
      ) : (
        <form onSubmit={submit} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-5 text-lg font-bold text-slate-900">Shop Information</h2>
          <label className="block text-sm font-bold text-slate-700">
            Shop Name
            <input value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
          </label>
          <label className="mt-4 block text-sm font-bold text-slate-700">
            Owner Mobile Number
            <input inputMode="tel" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} placeholder="9876543210" className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
            <span className="mt-2 block text-xs font-normal text-slate-400">Use an Indian or international mobile number with country code if needed.</span>
          </label>
          <label className="mt-4 block text-sm font-bold text-slate-700">
            Default SMS Format <span className="font-normal text-slate-400">(optional)</span>
            <textarea value={form.smsTemplate} onChange={(e) => setForm({ ...form, smsTemplate: e.target.value })} rows={4} placeholder="Optional custom format notes" className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400" />
          </label>
          <button type="submit" disabled={saving} className="mt-6 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60">
            <Save size={17} />{saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      )}
    </div>
  );
}
