import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard, Building2, Users, MapPin, CreditCard,
  CalendarCheck, Settings, LogOut, Shield, DollarSign,
  Home, ChevronLeft, HeadphonesIcon, Star, Bell
} from "lucide-react";
import LanguageSwitcher from "../common/LanguageSwitcher";

const superAdminLinks = [
  { to: "/admin/super",            icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/super/cities",     icon: MapPin,          label: "Cities" },
  { to: "/admin/super/subadmins",  icon: Shield,          label: "Sub-Admins" },
  { to: "/admin/super/settings",   icon: Settings,        label: "Settings" },
];

const subAdminLinks = [
  { to: "/admin/sub",              icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/sub/properties",   icon: Building2,       label: "Properties" },
  { to: "/admin/sub/owners",       icon: Users,           label: "Owners" },
  { to: "/admin/sub/bookings",     icon: CalendarCheck,   label: "Bookings" },
  { to: "/admin/sub/payments",     icon: CreditCard,      label: "Payments" },
  { to: "/admin/sub/settings",     icon: Settings,        label: "Settings" },
];

const ownerLinks = [
  { to: "/admin/owner",            icon: LayoutDashboard, label: "Dashboard" },
  { to: "/admin/owner/bookings",   icon: CalendarCheck,   label: "Bookings" },
  { to: "/admin/owner/payments",   icon: CreditCard,      label: "Payments" },
  { to: "/admin/owner/properties", icon: Building2,       label: "My Properties" },
  { to: "/admin/owner/settings",   icon: Settings,        label: "Settings" },
];

const userLinks = [
  { to: "/dashboard",           icon: LayoutDashboard, label: "Dashboard" },
  { to: "/dashboard/bookings",  icon: CalendarCheck,   label: "My Bookings" },
  { to: "/dashboard/payments",  icon: CreditCard,      label: "My Payments" },
  { to: "/notifications",       icon: Bell,            label: "Notifications" },
  { to: "/support",             icon: HeadphonesIcon,  label: "Support" },
  { to: "/favorites",           icon: Star,            label: "Favorites" },
  { to: "/dashboard/settings",  icon: Settings,        label: "Settings" },
];

const roleBadge = {
  super_admin: { label: "Super Admin", color: "bg-red-100 text-red-700" },
  sub_admin:   { label: "Sub Admin",   color: "bg-blue-100 text-blue-700" },
  owner:       { label: "Owner",       color: "bg-green-100 text-green-700" },
  user:        { label: "User",        color: "bg-gray-100 text-gray-600" },
};

export default function DashboardSidebar({ collapsed, onToggle }) {
  const { user, logout, isRole } = useAuth();
  const navigate = useNavigate();

  const links = isRole("super_admin") ? superAdminLinks
              : isRole("sub_admin")   ? subAdminLinks
              : isRole("owner")       ? ownerLinks
              : userLinks;

  const badge = roleBadge[user?.role] || roleBadge.user;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <aside className={`flex flex-col bg-white border-r border-gray-100 h-screen transition-all duration-300 ${collapsed ? "w-16" : "w-60"}`}>

      {/* Logo */}
      <div className={`h-16 flex items-center border-b border-gray-100 px-3 ${collapsed ? "justify-center" : "justify-between"}`}>
        {!collapsed && (
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              <Home size={15} className="text-white" />
            </div>
            <span className="font-black text-gray-900">
              Rent<span className="text-primary-600">Et</span>
            </span>
          </Link>
        )}
        <button onClick={onToggle}
          className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
          <ChevronLeft size={16} className={`transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* User Info */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.full_name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">{user?.full_name}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.color}`}>{badge.label}</span>
              {user?.city_name && (
                <p className="text-xs text-primary-500 flex items-center gap-1 mt-0.5">
                  <MapPin size={10} />{user.city_name}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to.split("/").length <= 3}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
              ${isActive ? "bg-primary-600 text-white shadow-sm" : "text-gray-600 hover:bg-primary-50 hover:text-primary-700"}
              ${collapsed ? "justify-center" : ""}`
            }
            title={collapsed ? label : undefined}>
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom - Language + Logout */}
      <div className="border-t border-gray-100 p-3 space-y-1">
        {/* Language switcher in sidebar */}
        {!collapsed && (
          <div className="px-1 pb-1">
            <LanguageSwitcher />
          </div>
        )}
        <button onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors ${collapsed ? "justify-center" : ""}`}
          title={collapsed ? "Sign Out" : undefined}>
          <LogOut size={16} className="flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
