import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import api from "./services/api";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import NewTransaction from "./pages/NewTransaction";
import TransactionHistory from "./pages/TransactionHistory";
import Settings from "./pages/Settings";

export default function App() {
  const [shopName, setShopName] = useState("My Shop");

  useEffect(() => {
    api.get("/settings")
      .then(({ data }) => setShopName(data.shopName || "My Shop"))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <Sidebar shopName={shopName} />
      <main className="min-w-0 flex-1 px-4 py-6 pb-24 md:px-8 md:pb-8 lg:px-10">
        <div className="mx-auto max-w-[1180px]">
          <Routes>
            <Route path="/" element={<Dashboard shopName={shopName} />} />
            <Route path="/new" element={<NewTransaction shopName={shopName} />} />
            <Route path="/history" element={<TransactionHistory shopName={shopName} />} />
            <Route path="/settings" element={<Settings shopName={shopName} onSettingsSaved={(settings) => setShopName(settings.shopName)} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
