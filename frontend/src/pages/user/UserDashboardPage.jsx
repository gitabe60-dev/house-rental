import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CreditCard, Bell, HeadphonesIcon, Heart } from "lucide-react";
import { bookingsAPI, paymentsAPI, notificationsAPI } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { formatETB, formatDate, statusBadge } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";

export default function UserDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings]   = useState([]);
  const [payments, setPayments]   = useState([]);
  const [notifs, setNotifs]       = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      bookingsAPI.my({ per_page: 5 }),
      paymentsAPI.my({ per_page: 5 }),
      notificationsAPI.list({ unread: true, per_page: 5 }),
    ]).then(([b, p, n]) => {
      setBookings(b.data.data || []);
      setPayments(p.data.data || []);
      setNotifs(n.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard…" />;

  const stats = [
    { icon: CalendarCheck, label: "Total Bookings", value: bookings.length, color: "text-primary-600 bg-primary-50" },
    { icon: CreditCard,    label: "Payments",       value: payments.length, color: "text-green-600 bg-green-50" },
    { icon: Bell,          label: "Notifications",  value: notifs.length,   color: "text-amber-600 bg-amber-50" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.full_name?.split(" ")[0]}! 👋</h1>
        <p className="text-gray-500 text-sm mt-1">Here's a summary of your rental activity.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="card p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
              <Icon size={22} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: "🏠", label: "Browse Properties", to: "/properties" },
            { icon: "📋", label: "My Bookings",        to: "/dashboard/bookings" },
            { icon: "💳", label: "My Payments",        to: "/dashboard/payments" },
            { icon: "🎧", label: "Support",            to: "/support" },
          ].map(({ icon, label, to }) => (
            <Link key={to} to={to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-gray-50 hover:bg-primary-50 hover:text-primary-700 transition-colors text-center">
              <span className="text-2xl">{icon}</span>
              <span className="text-xs font-medium text-gray-600">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-gray-50 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Recent Bookings</h2>
          <Link to="/dashboard/bookings" className="text-sm text-primary-600 hover:underline">View All</Link>
        </div>
        {bookings.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <CalendarCheck size={32} className="mx-auto mb-2 opacity-30" />
            <p>No bookings yet. <Link to="/properties" className="text-primary-600 hover:underline">Browse properties</Link></p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {bookings.map((b) => (
              <div key={b.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 text-sm truncate">{b.property_title}</p>
                  <p className="text-xs text-gray-400">{b.booking_code} · {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-semibold text-primary-700 text-sm">{formatETB(b.total_amount)}</p>
                  <span className={statusBadge(b.status)}>{b.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notifications */}
      {notifs.length > 0 && (
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-gray-800">Unread Notifications</h2>
            <Link to="/notifications" className="text-sm text-primary-600 hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {notifs.map((n) => (
              <div key={n.id} className="p-4">
                <p className="text-sm font-medium text-gray-800">{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{formatDate(n.created_at)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
