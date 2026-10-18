import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Building2, Users, BedDouble, Plus, Settings } from "lucide-react";
import { dashboardAPI, propertiesAPI, usersAPI } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import { formatETB, buildImageUrl } from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

export default function SubDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats]       = useState(null);
  const [properties, setProps]  = useState([]);
  const [owners, setOwners]     = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardAPI.stats(),
      propertiesAPI.list({ per_page: 6 }),
      usersAPI.list({ role: "owner", per_page: 5 }),
    ]).then(([s, p, o]) => {
      setStats(s.data.data);
      setProps(p.data.data || []);
      setOwners(o.data.data || []);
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

      {/* Stats — only property/owner/room related */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={Building2} label="Total Properties" value={stats?.total_properties || 0} color="blue" />
        <StatCard icon={Users}     label="Owners/Landlords" value={stats?.total_owners    || 0} color="green" />
        <StatCard icon={BedDouble} label="Active Bookings"  value={stats?.active_bookings  || 0} color="primary" />
      </div>

      {/* Quick Actions */}
      <div className="card p-5">
        <h2 className="font-semibold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: "🏠", label: "Add House",      to: "/admin/sub/properties?add=true&type=house" },
            { icon: "🏢", label: "Add Apartment",  to: "/admin/sub/properties?add=true&type=apartment" },
            { icon: "🏗️", label: "Add Office",     to: "/admin/sub/properties?add=true&type=office" },
            { icon: "👤", label: "Add Owner",       to: "/admin/sub/owners?add=true" },
          ].map(({ icon, label, to }) => (
            <Link key={to} to={to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-primary-50 hover:bg-primary-100 text-primary-700 transition-colors text-center border border-primary-100">
              <span className="text-2xl">{icon}</span>
              <span className="text-xs font-semibold">{label}</span>
            </Link>
          ))}
        </div>
      </div>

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
