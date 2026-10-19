import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Building2, CalendarCheck, CreditCard, DollarSign,
  TrendingUp, Users, CheckCircle, XCircle, Clock,
  Eye, X, Flag
} from "lucide-react";
import { dashboardAPI, bookingsAPI, paymentsAPI, propertiesAPI } from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import {
  formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg
} from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

export default function OwnerDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats]         = useState(null);
  const [bookings, setBookings]   = useState([]);
  const [payments, setPayments]   = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState("bookings"); // bookings | payments
  const [selected, setSelected]   = useState(null);       // for payment review modal
  const [remarks, setRemarks]     = useState("");
  const [verifying, setVerifying] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      dashboardAPI.stats(),
      bookingsAPI.owner({ per_page: 20 }),
      paymentsAPI.owner({ per_page: 20, status: "" }),
      propertiesAPI.list({ per_page: 6 }),
    ]).then(([s, b, p, pr]) => {
      setStats(s.data.data);
      setBookings(b.data.data || []);
      setPayments(p.data.data || []);
      setProperties(pr.data.data || []);
    }).catch(err => toast.error(getErrorMsg(err)))
    .finally(() => setLoading(false));
  };

  useEffect(load, []);

  // ── Verify payment (approve / reject / flag) ──────────────────────────────
  const handleVerify = async (action) => {
    if (action === "rejected" && !remarks.trim()) {
      toast.error("Please add a reason for rejection");
      return;
    }
    setVerifying(true);
    try {
      await paymentsAPI.verify(selected.id, { action, remarks });
      toast.success(`Payment ${action === "approved" ? "approved ✅" : action === "rejected" ? "rejected ❌" : "flagged 🚩"}`);
      setSelected(null);
      setRemarks("");
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const pendingPayments = payments.filter(p => p.status === "pending" || p.status === "under_review");

  return (
    <div className="space-y-6">

      {/* Welcome */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-black">
            {user?.full_name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold">Welcome, {user?.full_name}! 👋</h1>
            <p className="text-green-100 text-sm mt-0.5">Property Owner · Manage your bookings & payments</p>
          </div>
          {pendingPayments.length > 0 && (
            <div className="ml-auto flex-shrink-0 bg-white/20 rounded-xl px-4 py-2 text-center">
              <p className="text-2xl font-black">{pendingPayments.length}</p>
              <p className="text-xs text-green-100">Pending Review</p>
            </div>
          )}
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
        <StatCard icon={Clock}   label="Pending Payments" value={stats?.pending_payments || 0} color="amber" sub="Need your review" />
        <StatCard icon={Users}   label="Total Tenants"    value={bookings.length}               color="purple" />
      </div>

      {/* Properties */}
      {properties.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Building2 size={18} className="text-primary-600" /> My Properties
            </h2>
            <Link to="/admin/owner/properties" className="text-sm text-primary-600 hover:underline font-semibold">View All →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 divide-x divide-y divide-gray-50">
            {properties.map(p => (
              <div key={p.id} className="flex gap-3 p-4 items-start">
                <img src={buildImageUrl(p.primary_image)} alt=""
                  className="w-14 h-14 rounded-xl object-cover bg-gray-100 flex-shrink-0"
                  onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 text-sm truncate">{p.title}</p>
                  <p className="text-xs text-gray-400 capitalize">{p.property_type}</p>
                  <p className="text-xs font-bold text-primary-600 mt-0.5">{formatETB(p.monthly_price)}/mo</p>
                  <span className={`badge mt-1 ${p.is_available ? "badge-green" : "badge-red"}`}>
                    {p.is_available ? "Available" : "Booked"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bookings + Payments Tabs */}
      <div className="card overflow-hidden">
        {/* Tab Headers */}
        <div className="flex border-b border-gray-100">
          {[
            { id: "bookings", label: "Tenant Bookings", icon: CalendarCheck, count: bookings.length },
            { id: "payments", label: "Payments", icon: CreditCard,
              count: pendingPayments.length, badge: pendingPayments.length > 0 },
          ].map(({ id, label, icon: Icon, count, badge }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-semibold transition-colors border-b-2 ${
                activeTab === id
                  ? "border-primary-600 text-primary-700 bg-primary-50"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              <Icon size={16} />
              {label}
              {count > 0 && (
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  badge ? "bg-amber-500 text-white" : "bg-gray-200 text-gray-600"
                }`}>{count}</span>
              )}
            </button>
          ))}
        </div>

        {/* ── Bookings Tab ── */}
        {activeTab === "bookings" && (
          bookings.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <CalendarCheck size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">No bookings yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">Code</th>
                    <th className="table-header text-left">Tenant</th>
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left">Check-in</th>
                    <th className="table-header text-left">Months</th>
                    <th className="table-header text-left">Amount</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map(b => (
                    <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs flex-shrink-0">
                            {b.user_name?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{b.user_name}</p>
                            <p className="text-xs text-gray-400">{b.user_email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <p className="font-medium truncate max-w-[120px]">{b.property_title}</p>
                        <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                      </td>
                      <td className="table-cell text-gray-600">{formatDate(b.check_in_date)}</td>
                      <td className="table-cell text-center font-semibold">{b.number_of_months}</td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(b.total_amount)}</td>
                      <td className="table-cell"><span className={statusBadge(b.status)}>{b.status?.replace("_", " ")}</span></td>
                      <td className="table-cell">
                        {b.payment_status
                          ? <span className={statusBadge(b.payment_status)}>{b.payment_status}</span>
                          : <span className="text-gray-300 text-xs italic">No payment</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* ── Payments Tab ── */}
        {activeTab === "payments" && (
          payments.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <CreditCard size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">No payments yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">Code</th>
                    <th className="table-header text-left">Tenant</th>
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left">Method</th>
                    <th className="table-header text-left">Amount</th>
                    <th className="table-header text-left">Date</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payments.map(p => (
                    <tr key={p.id} className={`hover:bg-gray-50 transition-colors ${
                      (p.status === "pending" || p.status === "under_review") ? "bg-amber-50/30" : ""
                    }`}>
                      <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                      <td className="table-cell">
                        <p className="font-medium text-gray-800">{p.user_name}</p>
                        <p className="text-xs text-gray-400">{p.user_email}</p>
                      </td>
                      <td className="table-cell">
                        <p className="truncate max-w-[120px] font-medium">{p.property_title}</p>
                        <p className="text-xs text-gray-400">{p.booking_code}</p>
                      </td>
                      <td className="table-cell capitalize">{p.method?.replace("_", " ")}</td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(p.amount)}</td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                      <td className="table-cell">
                        <span className={statusBadge(p.status)}>{p.status}</span>
                      </td>
                      <td className="table-cell text-right">
                        <button onClick={() => { setSelected(p); setRemarks(""); }}
                          className="flex items-center gap-1 text-xs text-primary-600 font-semibold hover:underline ml-auto">
                          <Eye size={13} /> Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {/* ── Payment Review Modal ── */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Review Payment</h3>
                <p className="text-xs text-gray-500 mt-0.5">{selected.payment_code}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Payment Info */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2.5 text-sm">
                {[
                  ["Tenant",         selected.user_name],
                  ["Property",       selected.property_title],
                  ["Method",         selected.method?.replace("_", " ")],
                  ["Amount",         formatETB(selected.amount)],
                  ["Transaction ID", selected.transaction_id],
                  ["Submitted",      formatDate(selected.created_at)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between items-start gap-4">
                    <span className="text-gray-500 flex-shrink-0">{label}</span>
                    <span className={`font-semibold text-right ${label === "Amount" ? "text-primary-700 text-lg" : "text-gray-800"}`}>
                      {value}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-1 border-t border-gray-200">
                  <span className="text-gray-500">Status</span>
                  <span className={statusBadge(selected.status)}>{selected.status}</span>
                </div>
              </div>

              {/* Screenshot */}
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">Payment Screenshot</p>
                <img
                  src={buildImageUrl(selected.screenshot_url)}
                  alt="Payment proof"
                  className="w-full rounded-2xl border-2 border-gray-200 max-h-72 object-contain bg-gray-50"
                  onError={e => { e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable"; }}
                />
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Remarks <span className="text-gray-400 font-normal">(required for rejection)</span>
                </label>
                <textarea className="input-field resize-none" rows={2}
                  placeholder="Add notes about this payment..."
                  value={remarks} onChange={e => setRemarks(e.target.value)} />
              </div>

              {/* Actions */}
              {(selected.status === "pending" || selected.status === "under_review") && (
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => handleVerify("approved")} disabled={verifying}
                    className="flex items-center justify-center gap-1.5 py-3 bg-green-600 text-white rounded-xl font-semibold text-sm hover:bg-green-700 disabled:opacity-50 transition-colors">
                    <CheckCircle size={15} /> Approve
                  </button>
                  <button onClick={() => handleVerify("flagged")} disabled={verifying}
                    className="flex items-center justify-center gap-1.5 py-3 bg-amber-500 text-white rounded-xl font-semibold text-sm hover:bg-amber-600 disabled:opacity-50 transition-colors">
                    <Flag size={15} /> Flag
                  </button>
                  <button onClick={() => handleVerify("rejected")} disabled={verifying}
                    className="flex items-center justify-center gap-1.5 py-3 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700 disabled:opacity-50 transition-colors">
                    <XCircle size={15} /> Reject
                  </button>
                </div>
              )}

              {selected.status === "verified" && (
                <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl p-3 text-green-700 text-sm">
                  <CheckCircle size={16} /> This payment has already been approved.
                </div>
              )}
              {selected.status === "rejected" && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm">
                  <XCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Payment was rejected</p>
                    {selected.rejection_reason && <p className="text-xs mt-0.5">{selected.rejection_reason}</p>}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <button onClick={() => setSelected(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
