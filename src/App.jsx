import { useState } from "react";
import { useAuth } from "./context/AuthContext.jsx";
import { useLanguage } from "./context/LanguageContext.jsx";
import AuthPage from "./pages/frontpages/AuthPage.jsx";
import AdminDashboard from "./pages/adminpages/AdminDashboard.jsx";
import AdminProfiles from "./pages/adminpages/AdminProfiles.jsx";
import AdminMapPage from "./pages/adminpages/AdminMapPage.jsx";
import AdminVisaPage from "./pages/adminpages/AdminVisaPage.jsx";
import MemberPortal from "./pages/frontpages/MemberPortal.jsx";
import PortalLayout from "./layouts/PortalLayout.jsx";

export default function App() {
  const { user, authLoading, logout } = useAuth();
  const { t } = useLanguage();
  const [page, setPage] = useState("Ringkasan");

  if (authLoading) return <main className="grid min-h-screen place-items-center bg-slate-100 text-sm text-slate-600">{t("auth.checkSession")}</main>;
  if (!user) return <AuthPage />;
  if (user.role !== "admin") return <MemberPortal user={user} onLogout={logout} />;

  let content;
  if (page === "Data WNI") content = <AdminProfiles />;
  else if (page === "Peta Sebaran") content = <AdminMapPage />;
  else if (page === "Visa") content = <AdminVisaPage />;
  else content = <AdminDashboard onNavigate={setPage} />;

  return <PortalLayout user={user} active={page} onNavigate={setPage} onLogout={logout}>{content}</PortalLayout>;
}





