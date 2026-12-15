import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LogOut } from "lucide-react";
import api from "./services/api";
import AuthPage from "./pages/AuthPage";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import NewTransaction from "./pages/NewTransaction";
import TransactionHistory from "./pages/TransactionHistory";
import Settings from "./pages/Settings";

export default function App() {
  const [session, setSession] = useState({
    loading: true,
    accountExists: false,
    user: null,
    error: "",
  });

  useEffect(() => {
    let active = true;
    const loadAccountStatus = () => api.get("/auth/status")
      .then(({ data }) => {
        if (active) {
          setSession({ loading: false, accountExists: data.accountExists, user: null, error: "" });
        }
      })
      .catch((error) => {
        if (active) {
          setSession({
            loading: false,
            accountExists: false,
            user: null,
            error: error.response?.data?.message || "Unable to connect to the server",
          });
        }
      });

    if (localStorage.getItem("transaction-auth-token")) {
      api.get("/auth/me")
        .then(({ data }) => {
          if (active) setSession({ loading: false, accountExists: true, user: data, error: "" });
        })
        .catch(() => {
          localStorage.removeItem("transaction-auth-token");
          return loadAccountStatus();
        });
    } else {
      loadAccountStatus();
    }
    return () => {
      active = false;
    };
  }, []);

  const onAuthenticated = ({ token, user }) => {
    localStorage.setItem("transaction-auth-token", token);
    setSession({ loading: false, accountExists: true, user, error: "" });
  };

  const signOut = () => {
    localStorage.removeItem("transaction-auth-token");
    setSession((current) => ({ ...current, user: null, accountExists: true }));
  };

  if (session.loading) {
    return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading...</div>;
  }
  if (!session.user) {
    return (
      <AuthPage
        accountExists={session.accountExists}
        onAuthenticated={onAuthenticated}
        statusError={session.error}
      />
    );
  }

  const shopName = session.user.shopName || "My Shop";
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <Sidebar shopName={shopName} />
      <main className="min-w-0 flex-1 px-4 py-6 pb-24 md:px-8 md:pb-8 lg:px-10">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-4 flex justify-end">
            <button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">
              <LogOut size={15} /> Sign out
            </button>
          </div>
          <Routes>
            <Route path="/" element={<Dashboard shopName={shopName} />} />
            <Route path="/new" element={<NewTransaction shopName={shopName} />} />
            <Route path="/history" element={<TransactionHistory shopName={shopName} />} />
            <Route path="/settings" element={<Settings shopName={shopName} onSettingsSaved={(settings) => setSession((current) => ({ ...current, user: { ...current.user, shopName: settings.shopName } }))} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
