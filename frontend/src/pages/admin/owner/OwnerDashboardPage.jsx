import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Building2, CalendarCheck, CreditCard, DollarSign,
  TrendingUp, Users, CheckCircle, Clock, XCircle
} from "lucide-react";
import { dashboardAPI, bookingsAPI, paymentsAPI, propertiesAPI } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import { formatETB, formatDate, statusBadge, buildImageUrl } from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats]         = useState(null);
  const [bookings, setBookings]   = useState([]);
  const [payments, setPayments]   = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.stats(),
      bookingsAPI.owner({ per_page: 5 }),
      paymentsAPI.owner({ per_page: 5 }),
      propertiesAPI.list({ per_page: 6 }),
    ]).then(([s, b, p, pr]) => {
      setStats(s.data.data);
      setBookings(b.data.data || []);
      setPayments(p.data.data || []);
      setProperties(pr.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="space-y-6">

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl font-bold">
            {user?.full_name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold">Welcome, {user?.full_name}!</h1>
            <p className="text-green-100 text-sm">Property Owner Dashboard — manage your properties and track income</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2}     label="My Properties"    value={stats?.total_properties  || 0} color="blue" />
        <StatCard icon={CalendarCheck} label="Total Bookings"   value={stats?.total_bookings    || 0} color="green" />
        <StatCard icon={TrendingUp}    label="Active Bookings"  value={stats?.active_bookings   || 0} color="primary" />
        <StatCard icon={DollarSign}    label="Revenue (ETB)"    value={formatETB(stats?.total_revenue || 0)} color="green" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard icon={Clock}         label="Pending Payments" value={stats?.pending_payments  || 0} color="amber" sub="Awaiting verification" />
        <StatCard icon={Users}         label="Unique Tenants"   value={stats?.total_bookings    || 0} color="purple" sub="Total bookings received" />
      </div>

      {/* My Properties */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-primary-600" />
            <h2 className="font-bold text-gray-900">My Properties</h2>
          </div>
          <Link to="/admin/owner/properties" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
        </div>
        {properties.length === 0 ? (
          <div className="py-10 text-center text-gray-400 text-sm">No properties assigned yet</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-50">
            {properties.map(p => (
              <div key={p.id} className="p-4 flex gap-3">
                <img src={buildImageUrl(p.primary_image)} alt=""
                  className="w-14 h-14 rounded-xl object-cover bg-gray-100 flex-shrink-0"
                  onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 text-sm truncate">{p.title}</p>
                  <p className="text-xs text-gray-400 capitalize">{p.property_type} · {p.city_name}</p>
                  <p className="text-xs font-bold text-primary-600 mt-1">{formatETB(p.monthly_price)}/mo</p>
                  <span className={`badge mt-1 ${p.is_available ? "badge-green" : "badge-red"}`}>
                    {p.is_available ? "Available" : "Booked"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent Bookings */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <CalendarCheck size={18} className="text-primary-600" />
              <h2 className="font-bold text-gray-900">Recent Bookings</h2>
            </div>
            <Link to="/admin/owner/bookings" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">No bookings yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {bookings.map(b => (
                <div key={b.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <div className="w-6 h-6 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-bold flex-shrink-0">
                        {b.user_name?.[0]?.toUpperCase()}
                      </div>
                      <p className="font-medium text-gray-800 text-sm truncate">{b.user_name}</p>
                    </div>
                    <p className="text-xs text-gray-400 truncate ml-8">{b.property_title}</p>
                    <p className="text-xs text-gray-400 ml-8">{formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-primary-700 text-sm">{formatETB(b.total_amount)}</p>
                    <span className={statusBadge(b.status)}>{b.status?.replace("_", " ")}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-green-600" />
              <h2 className="font-bold text-gray-900">Recent Payments</h2>
            </div>
            <Link to="/admin/owner/payments" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          {payments.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-sm">No payments yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {payments.map(p => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800 text-sm">{p.user_name}</p>
                    <p className="text-xs text-gray-400">{p.payment_code} · <span className="capitalize">{p.method?.replace("_", " ")}</span></p>
                    <p className="text-xs text-gray-400 truncate">{p.property_title}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-primary-700 text-sm">{formatETB(p.amount)}</p>
                    <span className={statusBadge(p.status)}>{p.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
