import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Bell, Menu, X, Home, User, LogOut, ChevronDown, Heart, Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { notificationsAPI } from "../../api";
import LanguageSwitcher from "../common/LanguageSwitcher";
import { useLang } from "../../context/LanguageContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [unread,   setUnread]   = useState(0);
  const dropRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    notificationsAPI.unreadCount()
      .then(({ data }) => setUnread(data.data?.count || 0))
      .catch(() => {});
  }, [user, location.pathname]);

  useEffect(() => {
    const h = (e) => { if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const dashboardPath = () => {
    const role = user?.role;
    if (role === "super_admin") return "/admin/super";
    if (role === "sub_admin")   return "/admin/sub";
    if (role === "owner")       return "/admin/owner";
    return "/dashboard";
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const NAV_LINKS = [
    { to: "/",                           label: t("home") },
    { to: "/properties",                 label: t("properties") },
    { to: "/properties?type=house",      label: t("houses") },
    { to: "/properties?type=apartment",  label: t("apartments") },
    { to: "/properties?type=office",     label: t("offices") },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="page-container">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm">
              <Home size={18} className="text-white" />
            </div>
            <span className="font-black text-lg text-gray-900">
              Rent<span className="text-primary-600">Et</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-5">
            {NAV_LINKS.map(({ to, label }) => (
              <Link key={to} to={to}
                className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors">
                {label}
              </Link>
            ))}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">

            {/* Language Switcher */}
            <LanguageSwitcher />

            {user ? (
              <>
                {/* Bell */}
                <Link to="/notifications"
                  className="relative p-2 text-gray-500 hover:text-primary-600 transition-colors rounded-xl hover:bg-gray-100">
                  <Bell size={20} />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div ref={dropRef} className="relative">
                  <button onClick={() => setDropOpen(!dropOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-black text-sm">
                      {user.full_name?.[0]?.toUpperCase()}
                    </div>
                    <span className="hidden md:block text-sm font-semibold text-gray-700 max-w-[100px] truncate">
                      {user.full_name}
                    </span>
                    <ChevronDown size={14} className="text-gray-400" />
                  </button>

                  {dropOpen && (
                    <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-2 border-b border-gray-50 mb-1">
                        <p className="text-xs font-bold text-gray-400 uppercase">{user.role?.replace("_", " ")}</p>
                        <p className="text-sm font-semibold text-gray-800 truncate">{user.email}</p>
                      </div>
                      <Link to={dashboardPath()} onClick={() => setDropOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                        <Settings size={15} /> {t("dashboard")}
                      </Link>
                      <Link to="/favorites" onClick={() => setDropOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                        <Heart size={15} /> {t("favorites")}
                      </Link>
                      <Link to="/settings" onClick={() => setDropOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50">
                        <User size={15} /> {t("profile")}
                      </Link>
                      <hr className="my-1 border-gray-100" />
                      <button onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50">
                        <LogOut size={15} /> {t("signOut")}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-ghost text-sm">{t("signIn")}</Link>
                <Link to="/register" className="btn-primary text-sm">{t("getStarted")}</Link>
              </div>
            )}

            {/* Mobile hamburger */}
            <button className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl"
              onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden border-t border-gray-100 py-3 space-y-1 pb-4">
            {NAV_LINKS.map(({ to, label }) => (
              <Link key={to} to={to} onClick={() => setMenuOpen(false)}
                className="block px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-xl">
                {label}
              </Link>
            ))}
            <div className="px-4 pt-2">
              <LanguageSwitcher />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
