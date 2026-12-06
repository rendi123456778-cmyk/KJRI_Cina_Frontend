import { useState } from "react";
import { useAuth } from "./context/useAuth.js";
import { useLanguage } from "./context/useLanguage.js";
import { useToast } from "./context/toastStore.js";
import { usePageMetadata } from "./hooks/usePageMetadata.js";
import AuthPage from "./pages/frontpages/AuthPage.jsx";
import AdminDashboard from "./pages/adminpages/AdminDashboard.jsx";
import AdminProfiles from "./pages/adminpages/AdminProfiles.jsx";
import AdminMapPage from "./pages/adminpages/AdminMapPage.jsx";
import AdminVisaPage from "./pages/adminpages/AdminVisaPage.jsx";
import MemberPortal from "./pages/frontpages/MemberPortal.jsx";
import PortalLayout from "./layouts/PortalLayout.jsx";

export default function App() {
  const { user, authLoading, logout } = useAuth();
  const { t, language } = useLanguage();
  const toast = useToast();
  const [page, setPage] = useState("Ringkasan");
  const [profileAction, setProfileAction] = useState(null);

  // judul dan deskripsi ikut layar aktif, sementara halaman dalam disembunyikan dari mesin pencari.
  usePageMetadata({
    enabled: Boolean(user),
    title: user?.role === "admin"
      ? `${page} | Admin KJRI China`
      : `${language === "id" ? "Profil WNI" : "WNI Profile"} | KJRI China`,
    description: user?.role === "admin"
      ? language === "id"
        ? `Halaman ${page} untuk pengelolaan data WNI oleh administrator KJRI China.`
        : `${page} page for KJRI China administrator management of Indonesian citizens.`
      : language === "id"
        ? "Halaman profil pribadi WNI terdaftar pada portal KJRI China."
        : "Private profile page for registered Indonesian citizens in the KJRI China portal.",
    robots: "noindex, nofollow",
  });

  function openAdminProfile(id, action) {
    setProfileAction({ id, action });
    setPage("Data WNI");
  }

  async function handleLogout() {
    await logout();
    toast.info(t("feedback.logoutSuccess"));
  }

  if (authLoading)
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 text-sm text-slate-600">
        {t("auth.checkSession")}
      </main>
    );
  // pisahkan jalur admin dan wni setelah identitas akun selesai dicek.
  if (!user) return <AuthPage />;
  if (user.role !== "admin")
    return <MemberPortal user={user} onLogout={handleLogout} />;

  let content;
  if (page === "Data WNI") content = <AdminProfiles profileAction={profileAction} onProfileActionHandled={setProfileAction} />;
  else if (page === "Peta Sebaran") content = <AdminMapPage onNavigate={setPage} onOpenProfile={openAdminProfile} />;
  else if (page === "Visa") content = <AdminVisaPage onOpenProfile={openAdminProfile} />;
  else content = <AdminDashboard onNavigate={setPage} />;

  return (
    <PortalLayout
      user={user}
      active={page}
      onNavigate={setPage}
      onLogout={handleLogout}
    >
      {content}
    </PortalLayout>
  );
}
