import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapPin, Shield, Building2, Users, TrendingUp, CreditCard } from "lucide-react";
import { dashboardAPI, citiesAPI, usersAPI } from "../../../api";
import { formatETB } from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

export default function SuperDashboardPage() {
  const [stats, setStats]   = useState(null);
  const [cities, setCities] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.stats(),
      citiesAPI.list({ all: "true" }),
      usersAPI.list({ role: "sub_admin", per_page: 5 }),
    ]).then(([s, c, a]) => {
      setStats(s.data.data);
      setCities(c.data.data || []);
      setAdmins(a.data.data || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="bg-gradient-to-r from-primary-700 to-primary-900 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-1">Super Admin Dashboard</h1>
        <p className="text-primary-200 text-sm">Full system overview — manage cities and sub-admins</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={MapPin}    label="Total Cities"      value={stats?.total_cities || 0}      color="primary" />
        <StatCard icon={Shield}    label="Sub-Admins"        value={stats?.total_sub_admins || 0}  color="blue" />
        <StatCard icon={Building2} label="Total Properties"  value={stats?.total_properties || 0}  color="green" />
        <StatCard icon={Users}     label="Total Users"       value={stats?.total_users || 0}        color="purple" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={TrendingUp} label="Active Bookings"  value={stats?.active_bookings || 0}   color="green" />
        <StatCard icon={CreditCard} label="Pending Payments" value={stats?.pending_payments || 0}  color="amber"  sub="Need verification" />
        <StatCard icon={TrendingUp} label="Total Revenue"    value={formatETB(stats?.total_revenue || 0)} color="green" />
      </div>

      {/* Two main modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Cities Module */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                <MapPin size={16} className="text-primary-600" />
              </div>
              <h2 className="font-bold text-gray-900">Cities</h2>
            </div>
            <Link to="/admin/super/cities" className="text-sm text-primary-600 font-semibold hover:underline">Manage →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {cities.slice(0, 6).map(c => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-primary-400" />
                  <span className="text-sm font-medium text-gray-800">{c.name}</span>
                  <span className="text-xs text-gray-400">{c.region}</span>
                </div>
                <span className={`badge ${c.is_active ? "badge-green" : "badge-red"}`}>
                  {c.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
            {cities.length === 0 && (
              <div className="py-8 text-center text-gray-400 text-sm">
                No cities yet. <Link to="/admin/super/cities" className="text-primary-600 hover:underline">Add one</Link>
              </div>
            )}
          </div>
          <div className="p-4 bg-gray-50 border-t border-gray-100">
            <Link to="/admin/super/cities" className="btn-primary w-full text-sm justify-center">
              <MapPin size={14} /> Manage All Cities
            </Link>
          </div>
        </div>

        {/* Sub-Admins Module */}
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Shield size={16} className="text-blue-600" />
              </div>
              <h2 className="font-bold text-gray-900">Sub-Admins</h2>
            </div>
            <Link to="/admin/super/subadmins" className="text-sm text-primary-600 font-semibold hover:underline">Manage →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {admins.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
                    {a.full_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{a.full_name}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <MapPin size={10} />{a.city_name || "No city"}
                    </p>
                  </div>
                </div>
                <span className={`badge ${a.is_active ? "badge-green" : "badge-red"}`}>
                  {a.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
            {admins.length === 0 && (
              <div className="py-8 text-center text-gray-400 text-sm">
                No sub-admins yet. <Link to="/admin/super/subadmins" className="text-primary-600 hover:underline">Add one</Link>
              </div>
            )}
          </div>
          <div className="p-4 bg-gray-50 border-t border-gray-100">
            <Link to="/admin/super/subadmins" className="btn-primary w-full text-sm justify-center">
              <Shield size={14} /> Manage All Sub-Admins
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
