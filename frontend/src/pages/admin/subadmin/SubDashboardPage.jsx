import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Building2, Users, BedDouble, Plus, Settings,
  CalendarCheck, CreditCard, Clock, TrendingUp
} from "lucide-react";
import { dashboardAPI, propertiesAPI, usersAPI, bookingsAPI, paymentsAPI } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import { formatETB, buildImageUrl } from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

export default function SubDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats]       = useState(null);
  const [properties, setProps]  = useState([]);
  const [owners, setOwners]     = useState([]);
  const [recentBk,  setRecentBk]  = useState([]);
  const [pendingPay, setPendingPay] = useState(0);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.stats(),
      propertiesAPI.list({ per_page: 6 }),
      usersAPI.list({ role: "owner", per_page: 5 }),
      bookingsAPI.adminList({ per_page: 5, page: 1 }),
      paymentsAPI.adminList({ status: "pending", per_page: 1 }),
    ]).then(([s, p, o, b, pay]) => {
      setStats(s.data.data);
      setProps(p.data.data || []);
      setOwners(o.data.data || []);
      setRecentBk(b.data.data || []);
      setPendingPay(pay.data.meta?.total || 0);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const typeIcon = { house: "🏠", apartment: "🏢", office: "🏗️", other: "🏘️" };

  return (
    <div className="space-y-6">

      {/* Welcome */}
      <div className="bg-gradient-to-r from-primary-700 to-primary-800 rounded-2xl p-6 text-white flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Sub-Admin Dashboard</h1>
          <p className="text-primary-200 text-sm mt-0.5">
            Managing <strong className="text-white">{user?.city_name || "your city"}</strong> — properties, owners & rooms
          </p>
        </div>
        <Link to="/admin/sub/settings" className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
          <Settings size={15} /> Settings
        </Link>
      </div>

      {/* Stats — properties, owners, bookings, pending payments */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2}    label="Properties"       value={stats?.total_properties || 0} color="blue" />
        <StatCard icon={Users}        label="Owners"           value={stats?.total_owners     || 0} color="green" />
        <StatCard icon={CalendarCheck} label="Active Bookings" value={stats?.active_bookings  || 0} color="primary" />
        <StatCard icon={CreditCard}   label="Pending Payments" value={pendingPay}                   color="amber"  sub="Need verification" />
      </div>

      {/* Revenue highlight */}
      {stats?.total_revenue_etb > 0 && (
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-5 text-white flex items-center justify-between">
          <div>
            <p className="text-green-200 text-xs font-semibold uppercase tracking-wider">Total Verified Revenue (Your City)</p>
            <p className="text-3xl font-black mt-1">{formatETB(stats.total_revenue_etb)}</p>
          </div>
          <TrendingUp size={40} className="text-green-300 opacity-60" />
        </div>
      )}

      {/* Quick Actions */}
      <div className="card p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: "🏠", label: "Add House",      to: "/admin/sub/properties?add=true&type=house",      bg:"bg-blue-50 text-blue-700 border-blue-100" },
            { icon: "🏢", label: "Add Apartment",  to: "/admin/sub/properties?add=true&type=apartment",  bg:"bg-purple-50 text-purple-700 border-purple-100" },
            { icon: "🏗️", label: "Add Office",     to: "/admin/sub/properties?add=true&type=office",     bg:"bg-green-50 text-green-700 border-green-100" },
            { icon: "👤", label: "Add Owner",       to: "/admin/sub/owners?add=true",                     bg:"bg-orange-50 text-orange-700 border-orange-100" },
            { icon: "📋", label: "View Bookings",  to: "/admin/sub/bookings",                             bg:"bg-primary-50 text-primary-700 border-primary-100" },
            { icon: "💳", label: "Verify Payments",to: "/admin/sub/payments",                             bg:"bg-amber-50 text-amber-700 border-amber-100" },
            { icon: "🏘️", label: "Manage Rooms",   to: "/admin/sub/properties",                          bg:"bg-teal-50 text-teal-700 border-teal-100" },
            { icon: "⚙️", label: "Settings",        to: "/admin/sub/settings",                            bg:"bg-gray-50 text-gray-700 border-gray-100" },
          ].map(({ icon, label, to, bg }) => (
            <Link key={to} to={to}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all text-center border hover:shadow-sm active:scale-[0.98] ${bg}`}>
              <span className="text-2xl">{icon}</span>
              <span className="text-xs font-semibold leading-tight">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Bookings */}
      {recentBk.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <CalendarCheck size={18} className="text-primary-600" />
              <h2 className="font-bold text-gray-900">Recent Bookings</h2>
            </div>
            <Link to="/admin/sub/bookings" className="text-sm text-primary-600 font-semibold hover:underline flex items-center gap-1">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs">
                  <th className="table-header text-left">Code</th>
                  <th className="table-header text-left">Tenant</th>
                  <th className="table-header text-left">Property</th>
                  <th className="table-header text-left">Amount</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-left">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentBk.map(b => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                    <td className="table-cell">
                      <p className="font-medium text-gray-800 truncate max-w-[100px]">{b.user_name}</p>
                      <p className="text-xs text-gray-400 truncate max-w-[100px]">{b.user_email}</p>
                    </td>
                    <td className="table-cell text-xs text-gray-600 truncate max-w-[120px]">{b.property_title}</td>
                    <td className="table-cell font-bold text-primary-700 text-xs">{formatETB(b.total_amount)}</td>
                    <td className="table-cell">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        b.status === "confirmed" ? "bg-green-100 text-green-700" :
                        b.status === "pending"   ? "bg-amber-100 text-amber-700" :
                        b.status === "cancelled" ? "bg-red-100 text-red-600"    : "bg-gray-100 text-gray-600"
                      }`}>{b.status?.replace("_"," ")}</span>
                    </td>
                    <td className="table-cell">
                      {b.payment_status
                        ? <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            b.payment_status === "verified" ? "bg-green-100 text-green-700" :
                            b.payment_status === "pending"  ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600"
                          }`}>{b.payment_status}</span>
                        : <span className="text-gray-300 text-xs">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pendingPay > 0 && (
            <div className="p-4 bg-amber-50 border-t border-amber-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-amber-700 font-semibold">
                <Clock size={14} className="text-amber-500" />
                {pendingPay} payment{pendingPay > 1 ? "s" : ""} waiting for verification
              </div>
              <Link to="/admin/sub/payments"
                className="text-xs bg-amber-500 text-white font-bold px-3 py-1.5 rounded-lg hover:bg-amber-600 transition-colors">
                Review now →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Recent Properties */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-primary-600" />
            <h2 className="font-bold text-gray-900">Recent Properties</h2>
          </div>
          <Link to="/admin/sub/properties" className="text-sm text-primary-600 font-semibold hover:underline flex items-center gap-1">
            <Plus size={13} /> Add / View All
          </Link>
        </div>
        {properties.length === 0 ? (
          <div className="py-10 text-center text-gray-400 text-sm">
            No properties yet.{" "}
            <Link to="/admin/sub/properties" className="text-primary-600 hover:underline font-semibold">Add your first property</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-50">
            {properties.map(p => (
              <div key={p.id} className="p-4 flex gap-3 items-start">
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                  <img src={buildImageUrl(p.primary_image)} alt=""
                    className="w-full h-full object-cover"
                    onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{p.title}</p>
                  <p className="text-xs text-gray-400 capitalize flex items-center gap-1">
                    <span>{typeIcon[p.property_type]}</span>{p.property_type}
                  </p>
                  <p className="text-xs font-bold text-primary-600 mt-0.5">{formatETB(p.monthly_price)}/mo</p>
                  <div className="flex gap-1.5 mt-1">
                    <span className={`badge ${p.is_available ? "badge-green" : "badge-red"}`}>
                      {p.is_available ? "Available" : "Booked"}
                    </span>
                    {p.property_type === "apartment" && (
                      <Link to={`/admin/sub/rooms/${p.id}`}
                        className="badge badge-blue cursor-pointer hover:bg-blue-200 transition-colors">
                        Rooms
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Owners */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-green-600" />
            <h2 className="font-bold text-gray-900">Property Owners</h2>
          </div>
          <Link to="/admin/sub/owners" className="text-sm text-primary-600 font-semibold hover:underline flex items-center gap-1">
            <Plus size={13} /> Add / View All
          </Link>
        </div>
        {owners.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-sm">
            No owners yet.{" "}
            <Link to="/admin/sub/owners" className="text-primary-600 hover:underline font-semibold">Add first owner</Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {owners.map(o => (
              <div key={o.id} className="px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">
                    {o.full_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{o.full_name}</p>
                    <p className="text-xs text-gray-400">{o.email}</p>
                  </div>
                </div>
                <span className={`badge ${o.is_active ? "badge-green" : "badge-red"}`}>
                  {o.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
