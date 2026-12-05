import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Building2, CalendarCheck, CreditCard, DollarSign,
  TrendingUp, CheckCircle, XCircle, Clock,
  Eye, X, Flag, Bell, AlertCircle, FileText,
  ZoomIn
} from "lucide-react";
import {
  dashboardAPI, bookingsAPI, paymentsAPI,
  propertiesAPI, notificationsAPI
} from "../../../api";
import { useAuth } from "../../../context/AuthContext";
import {
  formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg
} from "../../../utils/helpers";
import StatCard from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const ID_TYPE_LABEL = {
  national_id:     "🪪 National ID Card",
  passport:        "📘 Passport",
  driving_license: "🚗 Driving License",
};

export default function OwnerDashboardPage() {
  const { user } = useAuth();

  const [stats,       setStats]       = useState(null);
  const [bookings,    setBookings]     = useState([]);
  const [payments,    setPayments]     = useState([]);
  const [properties,  setProperties]   = useState([]);
  const [notifs,      setNotifs]       = useState([]);
  const [unreadCount, setUnreadCount]  = useState(0);
  const [loading,     setLoading]      = useState(true);
  const [activeTab,   setActiveTab]    = useState("bookings");
  const [selected,    setSelected]     = useState(null); // payment being reviewed
  const [remarks,     setRemarks]      = useState("");
  const [verifying,   setVerifying]    = useState(false);
  const [showNotifs,  setShowNotifs]   = useState(false);
  const [nationalID,  setNationalID]   = useState(null); // {url, type, bookingCode}
  const [fullImg,     setFullImg]      = useState(null); // full-screen image URL
  const notifRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const load = () => {
    setLoading(true);
    Promise.all([
      dashboardAPI.stats(),
      bookingsAPI.owner({ per_page: 30 }),
      paymentsAPI.owner({ per_page: 30, status: "" }),
      propertiesAPI.list({ per_page: 6 }),
      notificationsAPI.list({ per_page: 10 }),
      notificationsAPI.unreadCount(),
    ]).then(([s, b, p, pr, n, uc]) => {
      setStats(s.data.data);
      setBookings(b.data.data || []);
      setPayments(p.data.data || []);
      setProperties(pr.data.data || []);
      setNotifs(n.data.data || []);
      setUnreadCount(uc.data.data?.count || 0);
    }).catch(err => toast.error(getErrorMsg(err)))
    .finally(() => setLoading(false));
  };

  useEffect(load, []);

  // ── Load national ID for a booking ───────────────────────────────────────────
  const loadNationalID = async (bookingId, bookingCode) => {
    try {
      const { data } = await bookingsAPI.getNationalID(bookingId);
      setNationalID({ ...data.data, bookingCode });
    } catch {
      setNationalID({ url: "", type: "", bookingCode });
    }
  };

  // ── Verify payment ────────────────────────────────────────────────────────────
  const handleVerify = async (action) => {
    if (action === "rejected" && !remarks.trim()) {
      toast.error("Please add a reason for rejection");
      return;
    }
    setVerifying(true);
    try {
      await paymentsAPI.verify(selected.id, { action, remarks });
      const msg = {
        approved: "✅ Payment approved! Tenant has been notified.",
        rejected: "❌ Payment rejected. Tenant has been notified.",
        flagged:  "🚩 Payment flagged for review.",
      }[action];
      toast.success(msg);
      setSelected(null);
      setRemarks("");
      setNationalID(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  // ── Notifications ─────────────────────────────────────────────────────────────
  const markRead = async (id) => {
    await notificationsAPI.markRead(id).catch(() => {});
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnreadCount(c => Math.max(0, c - 1));
  };
  const markAllRead = async () => {
    await notificationsAPI.markAllRead().catch(() => {});
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const pendingPayments = payments.filter(p => p.status === "pending" || p.status === "under_review");
  const notifIcon = { payment_verified:"✅", payment_rejected:"❌", payment_submitted:"💳", booking_created:"📋", booking_confirmed:"✅", system:"🔔" };

  return (
    <div className="space-y-6">

      {/* ── Welcome Banner + Bell ── */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl font-black flex-shrink-0">
              {user?.full_name?.[0]?.toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold">Welcome, {user?.full_name}! 👋</h1>
              <p className="text-green-100 text-sm mt-0.5">Property Owner · Manage bookings & payments</p>
            </div>
          </div>

          {/* Notification Bell */}
          <div ref={notifRef} className="relative flex-shrink-0">
            <button onClick={() => setShowNotifs(s => !s)}
              className="relative w-11 h-11 bg-white/20 hover:bg-white/30 rounded-xl flex items-center justify-center transition-colors">
              <Bell size={20} className="text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-green-600">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-14 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-primary-600 font-semibold hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {notifs.length === 0
                    ? <div className="py-8 text-center text-gray-400 text-sm">No notifications</div>
                    : notifs.map(n => (
                      <div key={n.id} onClick={() => markRead(n.id)}
                        className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 ${!n.is_read ? "bg-primary-50/40" : ""}`}>
                        <span className="text-xl flex-shrink-0 mt-0.5">{notifIcon[n.type] || "🔔"}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold line-clamp-1 ${!n.is_read ? "text-primary-900" : "text-gray-800"}`}>{n.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{formatDate(n.created_at)}</p>
                        </div>
                        {!n.is_read && <div className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0 mt-1.5" />}
                      </div>
                    ))
                  }
                </div>
                <div className="p-3 border-t border-gray-100">
                  <Link to="/notifications" onClick={() => setShowNotifs(false)}
                    className="block text-center text-xs text-primary-600 font-semibold hover:underline">
                    View all notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pending alert */}
        {pendingPayments.length > 0 && (
          <div className="mt-4 bg-white/20 rounded-xl px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-amber-300" />
              <span className="text-sm font-semibold">
                {pendingPayments.length} payment{pendingPayments.length > 1 ? "s" : ""} waiting for your review
              </span>
            </div>
            <button onClick={() => setActiveTab("payments")}
              className="text-xs bg-white/30 hover:bg-white/40 px-3 py-1 rounded-lg font-bold transition-colors">
              Review now →
            </button>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2}     label="My Properties"   value={stats?.total_properties  || 0} color="blue" />
        <StatCard icon={CalendarCheck} label="Total Bookings"  value={stats?.total_bookings    || 0} color="green" />
        <StatCard icon={TrendingUp}    label="Active Bookings" value={stats?.active_bookings   || 0} color="primary" />
        <StatCard icon={DollarSign}    label="Revenue (ETB)"   value={formatETB(stats?.total_revenue || 0)} color="green" />
      </div>

      {/* Properties */}
      {properties.length > 0 && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 flex items-center gap-2"><Building2 size={18} className="text-primary-600" /> My Properties</h2>
            <Link to="/admin/owner/properties" className="text-sm text-primary-600 font-semibold hover:underline">View All →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-50">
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
        <div className="flex border-b border-gray-100">
          {[
            { id:"bookings", label:"Tenant Bookings", icon:CalendarCheck, count:bookings.length },
            { id:"payments", label:"Payments",         icon:CreditCard,    count:pendingPayments.length, alert:pendingPayments.length > 0 },
          ].map(({ id, label, icon:Icon, count, alert }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-bold transition-colors border-b-2 ${
                activeTab === id ? "border-primary-600 text-primary-700 bg-primary-50" : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              <Icon size={16} />
              {label}
              {count > 0 && (
                <span className={`text-xs font-black px-2 py-0.5 rounded-full ${alert ? "bg-amber-500 text-white" : "bg-gray-200 text-gray-600"}`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Bookings Tab */}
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
                    <th className="table-header text-left">ID Doc</th>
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
                        <p className="font-medium truncate max-w-[130px]">{b.property_title}</p>
                        <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                      </td>
                      <td className="table-cell text-gray-600">{formatDate(b.check_in_date)}</td>
                      <td className="table-cell text-center font-semibold">{b.number_of_months}</td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(b.total_amount)}</td>
                      <td className="table-cell"><span className={statusBadge(b.status)}>{b.status?.replace("_"," ")}</span></td>
                      <td className="table-cell">
                        <button onClick={() => loadNationalID(b.id, b.booking_code).then(() => setActiveTab("id_view"))}
                          className="flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline">
                          <FileText size={12} /> View ID
                        </button>
                      </td>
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

        {/* Payments Tab */}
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
                      (p.status === "pending" || p.status === "under_review") ? "bg-amber-50/40" : ""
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
                      <td className="table-cell capitalize">{p.method?.replace("_"," ")}</td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(p.amount)}</td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                      <td className="table-cell">
                        <span className={statusBadge(p.status)}>{p.status}</span>
                        {(p.status === "pending" || p.status === "under_review") && (
                          <p className="text-[10px] text-amber-600 font-semibold mt-0.5">⏳ Needs review</p>
                        )}
                      </td>
                      <td className="table-cell text-right">
                        <button onClick={async () => {
                          setSelected(p);
                          setRemarks("");
                          setNationalID(null);
                          // Load national ID for the booking
                          const bk = bookings.find(b => b.booking_code === p.booking_code);
                          if (bk) await loadNationalID(bk.id, bk.booking_code);
                        }}
                          className="flex items-center gap-1 text-xs text-primary-600 font-bold hover:underline ml-auto">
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
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[94vh] overflow-y-auto">

            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Review Payment & Identity</h3>
                <p className="text-xs text-gray-500 font-mono mt-0.5">{selected.payment_code}</p>
              </div>
              <button onClick={() => { setSelected(null); setNationalID(null); }}
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-5">

              {/* Two columns: Tenant + Payment */}
              <div className="grid grid-cols-2 gap-4">

                {/* Tenant info */}
                <div className="bg-gray-50 rounded-2xl p-4">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">👤 Tenant</p>
                  <p className="font-bold text-gray-900">{selected.user_name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{selected.user_email}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{selected.property_title}</p>
                  <p className="font-mono text-xs text-gray-400 mt-1">{selected.booking_code}</p>
                </div>

                {/* Payment info */}
                <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4">
                  <p className="text-xs font-bold text-primary-700 uppercase tracking-wider mb-3">💳 Payment</p>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Method</span>
                      <span className="font-bold capitalize">{selected.method?.replace("_"," ")}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Amount</span>
                      <span className="font-black text-primary-700 text-lg">{formatETB(selected.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Transaction ID</span>
                      <span className="font-mono text-xs bg-white px-2 py-0.5 rounded-lg border border-primary-200">{selected.transaction_id}</span>
                    </div>
                    {selected.payer_name && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Payer Name</span>
                        <span className="font-medium">{selected.payer_name}</span>
                      </div>
                    )}
                    {selected.payer_phone && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Payer Phone</span>
                        <span className="font-medium">{selected.payer_phone}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center border-t border-primary-200 pt-1.5">
                      <span className="text-gray-500">Status</span>
                      <span className={statusBadge(selected.status)}>{selected.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Screenshot */}
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">📸 Payment Screenshot</p>
                <div className="relative rounded-2xl overflow-hidden border-2 border-gray-200 bg-gray-50 group">
                  <img
                    src={buildImageUrl(selected.screenshot_url)}
                    alt="Payment screenshot"
                    className="w-full max-h-56 object-contain cursor-zoom-in"
                    onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}
                    onError={e => {
                      if (!e.target.dataset.tried) { e.target.dataset.tried = "1"; e.target.src = selected.screenshot_url; }
                      else e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable";
                    }}
                  />
                  <button onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}
                    className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn size={14} />
                  </button>
                </div>
                <div className="flex justify-end mt-1">
                  <a href={buildImageUrl(selected.screenshot_url)} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary-600 font-semibold hover:underline">
                    Open full size ↗
                  </a>
                </div>
              </div>

              {/* National ID Document */}
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">🪪 Tenant Identity Document</p>
                {nationalID === null ? (
                  <div className="bg-gray-50 rounded-xl p-4 text-center text-gray-400 text-sm">
                    Loading identity document...
                    <div className="w-5 h-5 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin mx-auto mt-2" />
                  </div>
                ) : !nationalID.url ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2 text-amber-700 text-sm">
                    <AlertCircle size={16} />
                    <span>No identity document uploaded for this booking.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2">
                      <span className="text-lg">{nationalID.type?.includes("passport") ? "📘" : nationalID.type?.includes("driving") ? "🚗" : "🪪"}</span>
                      <span className="text-sm font-bold text-blue-800">
                        {ID_TYPE_LABEL[nationalID.type] || nationalID.type || "Identity Document"}
                      </span>
                    </div>
                    <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50 group cursor-zoom-in"
                      onClick={() => nationalID.url && setFullImg(buildImageUrl(nationalID.url))}>
                      {nationalID.url.toLowerCase().endsWith(".pdf") ? (
                        <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                          <FileText size={48} className="mb-2 text-blue-500" />
                          <p className="font-semibold text-blue-700">PDF Document</p>
                          <a href={buildImageUrl(nationalID.url)} target="_blank" rel="noopener noreferrer"
                            className="mt-2 text-primary-600 text-sm font-semibold hover:underline"
                            onClick={e => e.stopPropagation()}>
                            Open PDF ↗
                          </a>
                        </div>
                      ) : (
                        <>
                          <img
                            src={buildImageUrl(nationalID.url)}
                            alt="Identity document"
                            className="w-full max-h-48 object-contain"
                            onError={e => {
                              if (!e.target.dataset.tried) { e.target.dataset.tried = "1"; e.target.src = nationalID.url; }
                            }}
                          />
                          <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                            <ZoomIn size={14} />
                          </div>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 text-center">Click to enlarge · Used for identity verification only</p>
                  </div>
                )}
              </div>

              {/* Verification Guide */}
              {(selected.status === "pending" || selected.status === "under_review") && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-800">
                  <p className="font-bold mb-2">🔍 Verification Checklist:</p>
                  <ul className="space-y-1.5 list-disc list-inside">
                    <li>Payment method matches what tenant selected</li>
                    <li>Amount equals <strong>{formatETB(selected.amount)}</strong></li>
                    <li>Transaction ID matches: <strong className="font-mono">{selected.transaction_id}</strong></li>
                    <li>Screenshot appears genuine and unedited</li>
                    <li>Identity document is valid and belongs to tenant</li>
                  </ul>
                </div>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Remarks
                  {selected.status === "pending" && (
                    <span className="text-red-500 font-normal text-xs ml-1">(required for rejection)</span>
                  )}
                </label>
                <textarea className="input-field resize-none" rows={3}
                  placeholder="Add notes — required when rejecting so tenant knows what to fix..."
                  value={remarks} onChange={e => setRemarks(e.target.value)} />
              </div>

              {/* Action Buttons */}
              {(selected.status === "pending" || selected.status === "under_review") ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleVerify("approved")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 disabled:opacity-50 transition-colors">
                      {verifying ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <CheckCircle size={16} />}
                      ✅ Approve Payment
                    </button>
                    <button onClick={() => handleVerify("rejected")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-3 bg-red-600 text-white rounded-xl font-bold text-sm hover:bg-red-700 disabled:opacity-50 transition-colors">
                      {verifying ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <XCircle size={16} />}
                      ❌ Reject Payment
                    </button>
                  </div>
                  <button onClick={() => handleVerify("flagged")} disabled={verifying}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 text-white rounded-xl font-bold text-sm hover:bg-amber-600 disabled:opacity-50">
                    <Flag size={15} /> 🚩 Flag for Further Review
                  </button>
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-700 flex items-start gap-2">
                    <CheckCircle size={12} className="flex-shrink-0 mt-0.5" />
                    <span>When you approve or reject, the tenant will receive an <strong>in-app notification</strong> immediately.</span>
                  </div>
                </div>
              ) : (
                <div className={`rounded-xl p-3 text-sm font-semibold flex items-center gap-2 ${
                  selected.status === "verified" ? "bg-green-50 text-green-700 border border-green-200" :
                  selected.status === "rejected" ? "bg-red-50 text-red-700 border border-red-200" :
                  "bg-gray-50 text-gray-600 border border-gray-200"
                }`}>
                  {selected.status === "verified" ? <CheckCircle size={16} /> : <XCircle size={16} />}
                  Payment has been {selected.status}
                  {selected.rejection_reason && <span className="font-normal"> — {selected.rejection_reason}</span>}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <button onClick={() => { setSelected(null); setNationalID(null); }} className="btn-secondary w-full">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Full-screen image viewer ── */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30">
            <X size={20} />
          </button>
          <img src={fullImg} alt="Full view"
            className="max-w-full max-h-full object-contain rounded-xl"
            onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
