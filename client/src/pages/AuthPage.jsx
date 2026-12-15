import { useState } from "react";
import api from "../services/api";

export default function AuthPage({ accountExists, onAuthenticated, statusError }) {
  const isSignUp = !accountExists;
  const [form, setForm] = useState({ shopName: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/${isSignUp ? "signup" : "login"}`, form);
      onAuthenticated(data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to authenticate");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold text-slate-500">Transaction Notifier</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {isSignUp ? "Create owner account" : "Sign in"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isSignUp
            ? "Create the single owner account for this shop. Signup closes after the account is created."
            : "Sign in to access your shop's transactions and monthly history."}
        </p>
        {(statusError || error) && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error || statusError}
          </div>
        )}
        {isSignUp && (
          <label className="mt-5 block text-sm font-bold text-slate-700">
            Shop Name
            <input
              value={form.shopName}
              onChange={(event) => setForm({ ...form, shopName: event.target.value })}
              maxLength={100}
              className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400"
              placeholder="My Shop"
            />
          </label>
        )}
        <label className="mt-5 block text-sm font-bold text-slate-700">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400"
          />
        </label>
        <label className="mt-4 block text-sm font-bold text-slate-700">
          Password
          <input
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 12 : undefined}
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 font-normal outline-none focus:border-slate-400"
          />
          {isSignUp && (
            <span className="mt-2 block text-xs font-normal text-slate-400">
              Use at least 12 characters.
            </span>
          )}
        </label>
        <button
          type="submit"
          disabled={loading || Boolean(statusError)}
          className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
        </button>
      </form>
    </main>
  );
}
