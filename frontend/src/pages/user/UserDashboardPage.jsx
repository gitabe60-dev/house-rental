import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck, CreditCard, Bell, HeadphonesIcon,
  Heart, Home, TrendingUp, CheckCircle, Clock, XCircle
} from "lucide-react";
import { bookingsAPI, paymentsAPI, notificationsAPI } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { formatETB, formatDate, statusBadge, buildImageUrl } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";

const STATUS_ICON = {
  pending:      <Clock size={14} className="text-amber-500" />,
  confirmed:    <CheckCircle size={14} className="text-green-500" />,
  verified:     <CheckCircle size={14} className="text-green-500" />,
  cancelled:    <XCircle size={14} className="text-red-400" />,
  rejected:     <XCircle size={14} className="text-red-400" />,
};

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings]     = useState([]);
  const [payments, setPayments]     = useState([]);
  const [notifs,   setNotifs]       = useState([]);
  const [loading,  setLoading]      = useState(true);

  useEffect(() => {
    Promise.all([
      bookingsAPI.my({ per_page: 5 }),
      paymentsAPI.my({ per_page: 5 }),
      notificationsAPI.list({ unread: "true", per_page: 5 }),
    ]).then(([b, p, n]) => {
      setBookings(b.data.data || []);
      setPayments(p.data.data || []);
      setNotifs(n.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const confirmedBookings = bookings.filter(b => b.status === "confirmed" || b.status === "checked_in");
  const pendingPayments   = payments.filter(p => p.status === "pending" || p.status === "under_review");

  return (
    <div className="space-y-6">

      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-primary-700 to-primary-900 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
        <div className="relative">
          <p className="text-primary-200 text-sm mb-1">Welcome back 👋</p>
          <h1 className="text-2xl font-bold">{user?.full_name}</h1>
          <p className="text-primary-300 text-sm mt-1">{user?.email}</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: CalendarCheck, label: "Total Bookings",    value: bookings.length,          color: "text-primary-600 bg-primary-50",   to: "/dashboard/bookings" },
          { icon: CheckCircle,   label: "Active Bookings",   value: confirmedBookings.length,  color: "text-green-600 bg-green-50",       to: "/dashboard/bookings" },
          { icon: CreditCard,    label: "Pending Payments",  value: pendingPayments.length,    color: "text-amber-600 bg-amber-50",       to: "/dashboard/payments" },
          { icon: Bell,          label: "Notifications",     value: notifs.length,             color: "text-purple-600 bg-purple-50",     to: "/notifications" },
        ].map(({ icon: Icon, label, value, color, to }) => (
          <Link key={label} to={to} className="card p-4 flex items-center gap-3 hover:shadow-card-hover transition-all">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="text-xs text-gray-500 leading-tight">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-5">
        <h2 className="font-bold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { emoji: "🏠", label: "Browse Houses",       to: "/properties?type=house" },
            { emoji: "🏢", label: "Find Apartments",     to: "/properties?type=apartment" },
            { emoji: "🏗️", label: "Office Space",        to: "/properties?type=office" },
            { emoji: "📋", label: "My Bookings",         to: "/dashboard/bookings" },
            { emoji: "💳", label: "My Payments",         to: "/dashboard/payments" },
            { emoji: "🎧", label: "Support",             to: "/support" },
            { emoji: "❤️", label: "Favorites",           to: "/favorites" },
            { emoji: "⚙️", label: "Settings",            to: "/dashboard/settings" },
          ].map(({ emoji, label, to }) => (
            <Link key={to} to={to}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-gray-50 hover:bg-primary-50 hover:text-primary-700 transition-colors border border-transparent hover:border-primary-200">
              <span className="text-2xl">{emoji}</span>
              <span className="text-xs font-semibold text-gray-600 text-center leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Bookings */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <CalendarCheck size={18} className="text-primary-600" /> Recent Bookings
            </h2>
            <Link to="/dashboard/bookings" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="py-10 text-center text-gray-400">
              <CalendarCheck size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium">No bookings yet</p>
              <Link to="/properties" className="text-primary-600 text-sm hover:underline mt-1 block">Browse properties →</Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {bookings.map(b => (
                <div key={b.id} className="flex items-center gap-3 p-4">
                  {/* Property thumbnail */}
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                    <img src={buildImageUrl(b.property_image)} alt=""
                      className="w-full h-full object-cover"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{b.property_title}</p>
                    <p className="text-xs text-gray-400">{b.booking_code} · {formatDate(b.check_in_date)}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {STATUS_ICON[b.status]}
                      <span className={`text-xs font-semibold capitalize ${statusBadge(b.status)}`}>
                        {b.status?.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-primary-700 text-sm">{formatETB(b.total_amount)}</p>
                    {b.payment_status && (
                      <span className={`text-xs ${statusBadge(b.payment_status)}`}>{b.payment_status}</span>
                    )}
                    {!b.has_payment && b.status === "pending" && (
                      <Link to="/payment/new" state={{ booking: b }}
                        className="block text-xs text-primary-600 font-semibold hover:underline mt-0.5">
                        Pay Now →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <CreditCard size={18} className="text-green-600" /> Recent Payments
            </h2>
            <Link to="/dashboard/payments" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          {payments.length === 0 ? (
            <div className="py-10 text-center text-gray-400">
              <CreditCard size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm font-medium">No payments yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {payments.map(p => (
                <div key={p.id} className="flex items-center gap-3 p-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                    p.status === "verified" ? "bg-green-100" :
                    p.status === "rejected" ? "bg-red-100" : "bg-amber-100"
                  }`}>
                    {p.status === "verified" ? "✅" : p.status === "rejected" ? "❌" : "⏳"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{p.property_title}</p>
                    <p className="text-xs text-gray-400">{p.payment_code} · <span className="capitalize">{p.method?.replace("_", " ")}</span></p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-primary-700 text-sm">{formatETB(p.amount)}</p>
                    <p className="text-xs text-gray-400">{formatDate(p.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Notifications */}
      {notifs.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Bell size={18} className="text-purple-600" /> Unread Notifications
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{notifs.length}</span>
            </h2>
            <Link to="/notifications" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {notifs.slice(0, 4).map(n => (
              <div key={n.id} className="flex items-start gap-3 p-4 bg-primary-50/30">
                <div className="w-8 h-8 rounded-xl bg-primary-100 flex items-center justify-center text-sm flex-shrink-0">
                  {n.type?.includes("payment") ? "💳" : n.type?.includes("booking") ? "📋" : "🔔"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 text-sm">{n.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatDate(n.created_at)}</p>
                </div>
                <div className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0 mt-2" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
