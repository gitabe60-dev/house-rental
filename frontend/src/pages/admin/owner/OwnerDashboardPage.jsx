import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Building2, CalendarCheck, CreditCard, DollarSign,
  TrendingUp, CheckCircle, XCircle, Clock, Flag,
  Eye, X, Bell, AlertCircle, FileText, ZoomIn,
  Users, MapPin, Shield, ArrowRight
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
import DeadlineTimer from "../../../components/common/DeadlineTimer";
import toast from "react-hot-toast";

const ID_TYPE_LABEL = {
  national_id:     "🪪 National ID Card",
  passport:        "📘 Passport",
  driving_license: "🚗 Driving License",
};

const TYPE_ICON = { house:"🏠", apartment:"🏢", office:"🏗️", other:"🏘️" };

export default function OwnerDashboardPage() {
  const { user } = useAuth();

  const [stats,        setStats]        = useState(null);
  const [bookings,     setBookings]     = useState([]);
  const [payments,     setPayments]     = useState([]);
  const [properties,   setProperties]   = useState([]);
  const [notifs,       setNotifs]       = useState([]);
  const [unreadCount,  setUnreadCount]  = useState(0);
  const [loading,      setLoading]      = useState(true);

  // Active tab: payments | bookings | properties
  const [activeTab, setActiveTab] = useState("payments");

  // Payment review modal
  const [selected,     setSelected]    = useState(null);
  const [remarks,      setRemarks]     = useState("");
  const [verifying,    setVerifying]   = useState(false);

  // National ID viewer (bookings tab)
  const [viewNatID,    setViewNatID]   = useState(null);
  const [viewNatIDTab, setViewNatIDTab]= useState("front"); // "front" | "back"

  // Full-screen zoom overlay
  const [fullImg,      setFullImg]     = useState(null);

  // Notification dropdown
  const [showNotifs,   setShowNotifs]  = useState(false);
  const notifRef = useRef(null);

  // Property status modal
  const [statusProp,   setStatusProp]  = useState(null);
  const [statusVal,    setStatusVal]   = useState(true);
  const [statusNote,   setStatusNote]  = useState("");
  const [statusSaving, setStatusSaving]= useState(false);

  useEffect(() => {
    const h = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // ── Load all data ──────────────────────────────────────────────────────────
  const load = () => {
    setLoading(true);
    Promise.all([
      dashboardAPI.stats(),
      bookingsAPI.owner({ per_page: 50 }),
      paymentsAPI.owner({ per_page: 50, status: "" }),
      propertiesAPI.list({ per_page: 100 }),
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

  // ── Load national ID for booking ──────────────────────────────────────────
  const loadNationalID = async (booking) => {
    setViewNatIDTab("front");
    try {
      const { data } = await bookingsAPI.getNationalID(booking.id);
      setViewNatID({
        url:         data.data?.url     || "",
        backUrl:     data.data?.back_url || "",
        type:        data.data?.type    || "national_id",
        bookingCode: booking.booking_code,
        tenantName:  booking.user_name,
        tenantEmail: booking.user_email,
      });
    } catch {
      setViewNatID({
        url: "", backUrl: "", type: "national_id",
        bookingCode: booking.booking_code,
        tenantName:  booking.user_name,
        tenantEmail: booking.user_email,
      });
    }
  };

  // ── Open payment review modal ─────────────────────────────────────────────
  const openReview = async (payment) => {
    setSelected(payment);
    setRemarks("");
    const booking = bookings.find(b => b.booking_code === payment.booking_code);
    if (booking) {
      try {
        const { data } = await bookingsAPI.getNationalID(booking.id);
        setSelected(p => ({ ...p, _nationalID: data.data }));
        // data.data shape: { url, back_url, type }
      } catch {}
    }
  };

  // ── Approve / Reject / Flag payment ──────────────────────────────────────
  const handleVerify = async (action) => {
    if (action === "rejected" && !remarks.trim()) {
      toast.error("Please add a reason for rejection so the tenant knows what to fix");
      return;
    }
    setVerifying(true);
    try {
      await paymentsAPI.ownerVerify(selected.id, { action, remarks });
      const messages = {
        approved: "✅ Payment APPROVED! Tenant notified — booking confirmed.",
        rejected: "❌ Payment REJECTED. Tenant notified with your reason.",
        flagged:  "🚩 Payment flagged for further review.",
      };
      toast.success(messages[action]);
      setSelected(null);
      setRemarks("");
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  // ── Notifications ─────────────────────────────────────────────────────────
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

  // ── Property status ───────────────────────────────────────────────────────
  const openStatusModal = (prop) => {
    setStatusProp(prop);
    setStatusVal(prop.is_available);
    setStatusNote("");
  };
  const handleStatusSave = async () => {
    if (!statusProp) return;
    setStatusSaving(true);
    try {
      await propertiesAPI.updateStatus(statusProp.id, {
        is_available:     statusVal,
        maintenance_note: statusNote,
      });
      toast.success(statusVal ? "✅ Property marked as Available" : "🔧 Property status updated");
      setStatusProp(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setStatusSaving(false); }
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const pendingPayments = payments.filter(p => p.status === "pending" || p.status === "under_review");
  const availProps      = properties.filter(p => p.is_available).length;
  const unavailProps    = properties.length - availProps;

  const notifIcon = {
    payment_verified: "✅", payment_rejected: "❌", payment_submitted: "💳",
    booking_created:  "📋", booking_confirmed: "✅", booking_cancelled: "❌", system: "🔔",
  };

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
              <p className="text-green-100 text-sm mt-0.5">Property Owner · Review payments &amp; manage bookings</p>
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
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <Bell size={14} className="text-primary-600" /> Notifications
                    {unreadCount > 0 && <span className="bg-red-500 text-white text-xs font-black px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
                  </h3>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-primary-600 font-semibold hover:underline">Mark all read</button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                  {notifs.length === 0
                    ? <div className="py-8 text-center text-gray-400 text-sm">No notifications</div>
                    : notifs.map(n => (
                      <div key={n.id} onClick={() => markRead(n.id)}
                        className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors ${!n.is_read ? "bg-primary-50/40" : ""}`}>
                        <span className="text-xl flex-shrink-0 mt-0.5">{notifIcon[n.type] || "🔔"}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold line-clamp-1 ${!n.is_read ? "text-primary-900" : "text-gray-800"}`}>{n.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{formatDate(n.created_at)}</p>
                        </div>
                        {!n.is_read && <div className="w-2 h-2 bg-primary-600 rounded-full flex-shrink-0 mt-1.5" />}
                      </div>
                    ))}
                </div>
                <div className="p-3 border-t border-gray-100 bg-gray-50">
                  <Link to="/notifications" onClick={() => setShowNotifs(false)}
                    className="block text-center text-xs text-primary-600 font-semibold hover:underline">
                    View all notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pending payment alert */}
        {pendingPayments.length > 0 && (
          <div className="mt-4 bg-white/20 rounded-xl px-4 py-3 flex items-center justify-between border border-white/30">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-amber-300" />
              <span className="text-sm font-bold">
                {pendingPayments.length} payment{pendingPayments.length > 1 ? "s" : ""} waiting for your review
              </span>
            </div>
            <button onClick={() => setActiveTab("payments")}
              className="text-xs bg-white text-green-700 hover:bg-green-50 px-3 py-1.5 rounded-lg font-black transition-colors flex items-center gap-1">
              Review now <ArrowRight size={12} />
            </button>
          </div>
        )}
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Building2}     label="My Properties"   value={properties.length || stats?.total_properties  || 0} color="blue" />
        <StatCard icon={CalendarCheck} label="Total Bookings"  value={stats?.total_bookings    || 0} color="green" />
        <StatCard icon={TrendingUp}    label="Active Bookings" value={stats?.active_bookings   || 0} color="primary" />
        <StatCard icon={DollarSign}    label="Revenue (ETB)"   value={formatETB(stats?.total_revenue_etb || stats?.total_revenue || 0)} color="green" />
      </div>

      {/* ── Main Tabs: Payments | Bookings | Properties ── */}
      <div className="card overflow-hidden">
        <div className="flex border-b border-gray-100 overflow-x-auto">
          {[
            { id:"payments",   label:"💳 Payments",     count:pendingPayments.length, alert:pendingPayments.length > 0 },
            { id:"bookings",   label:"📋 Bookings",     count:bookings.length },
            { id:"properties", label:"🏠 My Properties", count:properties.length },
          ].map(({ id, label, count, alert }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-bold transition-colors border-b-2 whitespace-nowrap ${
                activeTab === id
                  ? "border-primary-600 text-primary-700 bg-primary-50"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}>
              {label}
              {count > 0 && (
                <span className={`text-xs font-black px-2 py-0.5 rounded-full ${
                  alert ? "bg-amber-500 text-white animate-pulse" : "bg-gray-200 text-gray-600"
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ════ PAYMENTS TAB ════ */}
        {activeTab === "payments" && (
          payments.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <CreditCard size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">No payments yet</p>
            </div>
          ) : (() => {
            // Classify pending payments by urgency
            const now = Date.now();
            const expiringSoon = payments.filter(p =>
              (p.status === "pending" || p.status === "under_review") &&
              p.payment_deadline &&
              new Date(p.payment_deadline).getTime() - now < 3 * 3600 * 1000 &&
              new Date(p.payment_deadline).getTime() > now
            );
            const expired = payments.filter(p =>
              (p.status === "pending" || p.status === "under_review") &&
              p.payment_deadline &&
              new Date(p.payment_deadline).getTime() <= now
            );

            return (
              <>
                {/* Urgency banner */}
                {(expiringSoon.length > 0 || expired.length > 0) && (
                  <div className={`mx-4 mt-4 rounded-2xl border-2 p-3.5 flex items-start gap-3 ${
                    expired.length > 0
                      ? "bg-red-50 border-red-300 text-red-900"
                      : "bg-orange-50 border-orange-300 text-orange-900"
                  }`}>
                    <span className="text-2xl flex-shrink-0">
                      {expired.length > 0 ? "🚨" : "⚠️"}
                    </span>
                    <div>
                      {expired.length > 0 && (
                        <p className="font-black text-sm">
                          {expired.length} payment{expired.length > 1 ? "s" : ""} passed the 24-hour deadline without verification!
                        </p>
                      )}
                      {expiringSoon.length > 0 && (
                        <p className={`font-black text-sm ${expired.length > 0 ? "mt-1" : ""}`}>
                          {expiringSoon.length} payment{expiringSoon.length > 1 ? "s" : ""} expiring within 3 hours — verify now!
                        </p>
                      )}
                      <p className="text-xs mt-1 opacity-80">
                        Review each payment below and approve or reject. Tenants are waiting for your decision.
                      </p>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="table-header text-left">Code</th>
                        <th className="table-header text-left">Tenant</th>
                        <th className="table-header text-left">Property</th>
                        <th className="table-header text-left">Method</th>
                        <th className="table-header text-left">Amount</th>
                        <th className="table-header text-left">Status</th>
                        <th className="table-header text-left">Deadline</th>
                        <th className="table-header text-right">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {payments.map(p => {
                        const isPending  = p.status === "pending" || p.status === "under_review";
                        const dl         = p.payment_deadline ? new Date(p.payment_deadline) : null;
                        const msLeft     = dl ? dl.getTime() - Date.now() : null;
                        const isExpired  = dl && msLeft <= 0;
                        const isUrgent   = dl && msLeft > 0 && msLeft < 3 * 3600 * 1000;
                        const isWarning  = dl && msLeft > 0 && msLeft < 12 * 3600 * 1000;

                        return (
                          <tr key={p.id} className={`transition-colors ${
                            isPending && isExpired  ? "bg-red-50/70 hover:bg-red-50"       :
                            isPending && isUrgent   ? "bg-orange-50/70 hover:bg-orange-50" :
                            isPending && isWarning  ? "bg-amber-50/50 hover:bg-amber-50"   :
                            isPending               ? "bg-amber-50/30 hover:bg-amber-50"   :
                                                      "hover:bg-gray-50"
                          }`}>
                            <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                            <td className="table-cell">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs flex-shrink-0">
                                  {p.user_name?.[0]?.toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-medium text-gray-800">{p.user_name}</p>
                                  <p className="text-xs text-gray-400">{p.user_email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="table-cell">
                              <p className="truncate max-w-[130px] font-medium">{p.property_title}</p>
                              <p className="text-xs text-gray-400">{p.booking_code}</p>
                            </td>
                            <td className="table-cell capitalize font-medium">{p.method?.replace("_"," ")}</td>
                            <td className="table-cell font-bold text-primary-700">{formatETB(p.amount)}</td>
                            <td className="table-cell">
                              <span className={statusBadge(p.status)}>{p.status?.replace("_"," ")}</span>
                              {isPending && (
                                <p className="text-[10px] text-amber-600 font-bold mt-0.5 animate-pulse">⏳ Needs review</p>
                              )}
                            </td>
                            <td className="table-cell">
                              {isPending && dl ? (
                                <DeadlineTimer deadline={dl} compact />
                              ) : (
                                <span className="text-xs text-gray-300">—</span>
                              )}
                            </td>
                            <td className="table-cell text-right">
                              <button onClick={() => openReview(p)}
                                className={`flex items-center gap-1 text-xs font-bold ml-auto px-2.5 py-1.5 rounded-lg transition-colors ${
                                  isPending && isExpired  ? "bg-red-100 text-red-700 hover:bg-red-200"       :
                                  isPending && isUrgent   ? "bg-orange-100 text-orange-700 hover:bg-orange-200" :
                                  isPending               ? "bg-primary-50 text-primary-600 hover:bg-primary-100" :
                                                            "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}>
                                <Eye size={13} />
                                {isPending && isExpired ? "Overdue!" : isPending && isUrgent ? "Urgent!" : "Review"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()
        )}

        {/* ════ BOOKINGS TAB ════ */}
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
                    <th className="table-header text-left">Dates</th>
                    <th className="table-header text-left">Amount</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Payment</th>
                    <th className="table-header text-right">ID Doc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map(b => (
                    <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">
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
                      <td className="table-cell text-gray-500 text-xs">
                        <p>{formatDate(b.check_in_date)}</p>
                        <p className="text-gray-400">→ {formatDate(b.check_out_date)}</p>
                      </td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(b.total_amount)}</td>
                      <td className="table-cell"><span className={statusBadge(b.status)}>{b.status?.replace("_"," ")}</span></td>
                      <td className="table-cell">
                        {b.payment_status
                          ? <span className={statusBadge(b.payment_status)}>{b.payment_status}</span>
                          : <span className="text-gray-300 text-xs italic">No payment</span>}
                      </td>
                      <td className="table-cell text-right">
                        <button onClick={() => loadNationalID(b)}
                          className="flex items-center gap-1 text-xs text-blue-600 font-bold hover:underline ml-auto bg-blue-50 px-2 py-1.5 rounded-lg hover:bg-blue-100 transition-colors">
                          <FileText size={12} /> View ID
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* ════ PROPERTIES TAB ════ */}
        {activeTab === "properties" && (
          properties.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">No properties assigned to you yet</p>
              <p className="text-xs mt-1 text-gray-400">Ask your sub-admin to assign properties to your account</p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Summary row */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label:"Total",        value:properties.length, bg:"bg-primary-100 text-primary-700" },
                  { label:"Available",    value:availProps,         bg:"bg-green-100 text-green-700"   },
                  { label:"Unavailable",  value:unavailProps,       bg:"bg-red-100 text-red-700"       },
                ].map(({ label, value, bg }) => (
                  <div key={label} className={`${bg} rounded-2xl p-3 text-center`}>
                    <p className="text-2xl font-black">{value}</p>
                    <p className="text-xs font-semibold mt-0.5">{label}</p>
                  </div>
                ))}
              </div>

              {/* Property cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {properties.map(p => (
                  <div key={p.id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group">
                    {/* Image */}
                    <div className="relative h-36 bg-gray-100 overflow-hidden">
                      <img src={buildImageUrl(p.primary_image)} alt={p.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }} />

                      {/* Type badge */}
                      <span className="absolute top-2 left-2 bg-primary-600/90 text-white text-xs font-bold px-2 py-0.5 rounded-full capitalize backdrop-blur-sm">
                        {TYPE_ICON[p.property_type]} {p.property_type}
                      </span>

                      {/* Availability badge */}
                      <span className={`absolute top-2 right-2 text-xs font-bold px-2 py-0.5 rounded-full backdrop-blur-sm ${
                        p.is_available ? "bg-green-500/90 text-white" : "bg-red-500/90 text-white"
                      }`}>
                        {p.is_available ? "✅ Available" : "⚠️ Unavailable"}
                      </span>

                      {/* Map pin if GPS coords exist */}
                      {p.latitude && p.longitude && (
                        <a href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
                          target="_blank" rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 hover:bg-black/80 text-white text-xs px-2 py-1 rounded-full transition-colors">
                          <MapPin size={9} /> View on Map
                        </a>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-3">
                      <p className="font-bold text-gray-900 text-sm truncate">{p.title}</p>
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin size={9} className="text-primary-400 flex-shrink-0" />
                        {p.city_name}{p.address ? ` · ${p.address}` : ""}
                      </p>
                      <p className="text-sm font-black text-primary-700 mt-1.5">
                        {formatETB(p.monthly_price)}
                        <span className="text-xs text-gray-400 font-normal">/mo</span>
                      </p>

                      {/* Manage status */}
                      <button onClick={() => openStatusModal(p)}
                        className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border-2 border-gray-200 bg-gray-50 text-gray-700 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-700 transition-all">
                        <Shield size={12} /> Manage Status
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════
          PAYMENT REVIEW MODAL
      ═══════════════════════════════════════════════════════════ */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[94vh] overflow-y-auto">

            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-black text-gray-900 text-xl flex items-center gap-2">
                  <Shield size={20} className="text-primary-600" /> Payment Review
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{selected.payment_code}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">

              {/* Tenant + Payment Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-2xl p-4">
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Users size={12} /> Tenant Details
                  </p>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-black text-sm flex-shrink-0">
                      {selected.user_name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{selected.user_name}</p>
                      <p className="text-xs text-gray-500">{selected.user_email}</p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Property</span>
                      <span className="font-semibold truncate max-w-[130px]">{selected.property_title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Booking</span>
                      <span className="font-mono font-semibold text-primary-600">{selected.booking_code}</span>
                    </div>
                    {selected.payer_name && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Payer Name</span>
                        <span className="font-semibold">{selected.payer_name}</span>
                      </div>
                    )}
                    {selected.payer_phone && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Payer Phone</span>
                        <span className="font-semibold">{selected.payer_phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4">
                  <p className="text-xs font-black text-primary-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <CreditCard size={12} /> Payment Details
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">Method</span>
                      <span className="font-black capitalize text-gray-800">{selected.method?.replace("_"," ")}</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-primary-200 pt-2">
                      <span className="text-gray-500">Amount</span>
                      <span className="font-black text-primary-700 text-2xl">{formatETB(selected.amount)}</span>
                    </div>
                    <div className="flex justify-between items-start">
                      <span className="text-gray-500">Transaction ID</span>
                      <span className="font-mono text-xs bg-white px-2 py-1 rounded-lg border border-primary-200 text-right break-all max-w-[140px]">
                        {selected.transaction_id}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500">Status</span>
                      <span className={statusBadge(selected.status)}>{selected.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Screenshot */}
              <div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  📸 Payment Screenshot
                  <span className="text-gray-400 font-normal normal-case">(click to zoom)</span>
                </p>
                <div className="relative rounded-2xl overflow-hidden border-2 border-gray-200 bg-gray-50 cursor-zoom-in group"
                  onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}>
                  <img src={buildImageUrl(selected.screenshot_url)} alt="Payment screenshot"
                    className="w-full max-h-64 object-contain"
                    onError={e => {
                      if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=selected.screenshot_url; }
                      else e.target.src="https://via.placeholder.com/600x300?text=Screenshot+unavailable";
                    }} />
                  <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                    <ZoomIn size={12} /> Zoom
                  </div>
                </div>
                <div className="flex justify-end mt-1.5 gap-3">
                  <button onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}
                    className="text-xs text-primary-600 font-semibold hover:underline flex items-center gap-1">
                    <ZoomIn size={11} /> Full size
                  </button>
                  <a href={buildImageUrl(selected.screenshot_url)} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary-600 font-semibold hover:underline">
                    Open in new tab ↗
                  </a>
                </div>
              </div>

              {/* National ID Document — front + back tabs */}
              <div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileText size={12} /> Tenant Identity Document
                </p>
                {!selected._nationalID || !selected._nationalID.url ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3 text-sm text-amber-700">
                    <AlertCircle size={16} className="flex-shrink-0" />
                    <span>No identity document uploaded for this booking.</span>
                  </div>
                ) : (() => {
                  const nid     = selected._nationalID;
                  const hasBack = !!nid.back_url;
                  const idTab   = selected._idTab || "front";
                  const activeUrl = idTab === "back" && hasBack ? nid.back_url : nid.url;
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5">
                        <span className="text-xl">
                          {nid.type === "passport" ? "📘" : nid.type === "driving_license" ? "🚗" : "🪪"}
                        </span>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-blue-800">
                            {ID_TYPE_LABEL[nid.type] || "Identity Document"}
                          </p>
                          <p className="text-xs text-blue-600">Uploaded by tenant during booking</p>
                        </div>
                        {hasBack && (
                          <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">✓ Both sides</span>
                        )}
                      </div>
                      {hasBack && (
                        <div className="flex gap-2">
                          {[{ id:"front", icon:"🪪", label:"Front Side" }, { id:"back", icon:"🔄", label:"Back Side" }].map(({ id, icon, label }) => (
                            <button key={id} type="button"
                              onClick={() => setSelected(p => ({ ...p, _idTab: id }))}
                              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                                idTab === id ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                              }`}>
                              {icon} {label}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50 cursor-zoom-in group min-h-[100px]"
                        onClick={() => activeUrl && setFullImg(buildImageUrl(activeUrl))}>
                        {activeUrl.toLowerCase().endsWith(".pdf") ? (
                          <div className="flex flex-col items-center justify-center py-10 text-gray-500">
                            <FileText size={48} className="mb-2 text-blue-500" />
                            <p className="font-bold text-blue-700">PDF Document</p>
                            <a href={buildImageUrl(activeUrl)} target="_blank" rel="noopener noreferrer"
                              className="mt-2 text-sm text-primary-600 font-bold hover:underline"
                              onClick={e => e.stopPropagation()}>
                              Open PDF ↗
                            </a>
                          </div>
                        ) : (
                          <>
                            <img src={buildImageUrl(activeUrl)} alt="Identity document"
                              className="w-full max-h-56 object-contain"
                              onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=activeUrl; }}} />
                            <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                              <ZoomIn size={12} /> Zoom
                            </div>
                          </>
                        )}
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          {idTab === "back" ? "🔄 Back Side" : "🪪 Front Side"}
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 text-center">Click image to enlarge · Used for identity verification only</p>
                    </div>
                  );
                })()}
              </div>

              {/* Verification Checklist */}
              {(selected.status === "pending" || selected.status === "under_review") && (
                <>
                  {/* Deadline reminder inside the review modal */}
                  {selected.payment_deadline && (
                    <DeadlineTimer deadline={selected.payment_deadline} />
                  )}

                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-sm font-black text-blue-900 mb-2.5 flex items-center gap-2">🔍 Verification Checklist</p>
                  <ul className="space-y-2 text-xs text-blue-800">
                    {[
                      `Payment method is "${selected.method?.replace("_"," ")}"`,
                      `Amount equals ${formatETB(selected.amount)}`,
                      `Transaction ID: ${selected.transaction_id}`,
                      "Screenshot appears genuine and unedited",
                      "Identity document matches the tenant",
                    ].map((item, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-blue-200 rounded-full flex items-center justify-center text-blue-700 font-bold flex-shrink-0 text-[10px]">{i+1}</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                </>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Remarks
                  {(selected.status === "pending" || selected.status === "under_review") && (
                    <span className="text-red-500 font-normal text-xs ml-1">(required for rejection)</span>
                  )}
                </label>
                <textarea className="input-field resize-none" rows={3}
                  placeholder="Add notes — required when rejecting so tenant knows what to fix..."
                  value={remarks} onChange={e => setRemarks(e.target.value)} />
              </div>

              {/* Action Buttons */}
              {(selected.status === "pending" || selected.status === "under_review") ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleVerify("approved")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-green-600 text-white rounded-2xl font-black text-base hover:bg-green-700 disabled:opacity-50 transition-all shadow-lg shadow-green-200 active:scale-[0.98]">
                      {verifying ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <CheckCircle size={20} />}
                      ✅ APPROVE
                    </button>
                    <button onClick={() => handleVerify("rejected")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-red-600 text-white rounded-2xl font-black text-base hover:bg-red-700 disabled:opacity-50 transition-all shadow-lg shadow-red-200 active:scale-[0.98]">
                      {verifying ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <XCircle size={20} />}
                      ❌ REJECT
                    </button>
                  </div>
                  <button onClick={() => handleVerify("flagged")} disabled={verifying}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 disabled:opacity-50 transition-colors">
                    <Flag size={16} /> 🚩 Flag for Further Review
                  </button>
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-start gap-2 text-xs text-green-800">
                    <Bell size={13} className="flex-shrink-0 mt-0.5 text-green-600" />
                    <div>
                      <p className="font-bold">Automatic tenant notification:</p>
                      <p><strong>Approve</strong> → "✅ Booking Confirmed!" notification + property marked Reserved</p>
                      <p className="mt-0.5"><strong>Reject</strong> → "❌ Payment Rejected" with your reason</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`rounded-2xl p-4 flex items-center gap-3 text-sm font-bold border-2 ${
                  selected.status === "verified" ? "bg-green-50 text-green-700 border-green-200" :
                  selected.status === "rejected" ? "bg-red-50 text-red-700 border-red-200" :
                  "bg-gray-50 text-gray-600 border-gray-200"
                }`}>
                  {selected.status === "verified" ? <CheckCircle size={20} /> : <XCircle size={20} />}
                  <div>
                    <p>Payment has been <span className="uppercase">{selected.status}</span></p>
                    {selected.rejection_reason && (
                      <p className="text-xs font-normal mt-0.5">Reason: {selected.rejection_reason}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
              <button onClick={() => setSelected(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ National ID Viewer (Bookings tab) — front + back tabs ═══ */}
      {viewNatID && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  🪪 Identity Document
                  {viewNatID.backUrl && (
                    <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">Both sides</span>
                  )}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{viewNatID.tenantName} · {viewNatID.bookingCode}</p>
              </div>
              <button onClick={() => setViewNatID(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Tenant info */}
              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0">
                  {viewNatID.tenantName?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-sm">{viewNatID.tenantName}</p>
                  <p className="text-xs text-gray-500">{viewNatID.tenantEmail}</p>
                </div>
                <div className="ml-auto">
                  <span className="text-xs bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-full border border-blue-200">
                    {viewNatID.type === "passport" ? "📘 Passport" : viewNatID.type === "driving_license" ? "🚗 Driving License" : "🪪 National ID"}
                  </span>
                </div>
              </div>

              {!viewNatID.url ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2 text-sm text-amber-700">
                  <AlertCircle size={16} className="flex-shrink-0" /> No identity document uploaded for this booking.
                </div>
              ) : (
                <>
                  {/* Front / Back tab switcher */}
                  {viewNatID.backUrl && (
                    <div className="flex gap-2">
                      {[{ id:"front", icon:"🪪", label:"Front Side" }, { id:"back", icon:"🔄", label:"Back Side" }].map(({ id, icon, label }) => (
                        <button key={id} type="button"
                          onClick={() => setViewNatIDTab(id)}
                          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold border-2 transition-all ${
                            viewNatIDTab === id
                              ? "border-blue-500 bg-blue-50 text-blue-700 shadow-sm"
                              : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                          }`}>
                          <span className="text-base">{icon}</span> {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* ID image */}
                  {(() => {
                    const url = viewNatIDTab === "back" && viewNatID.backUrl ? viewNatID.backUrl : viewNatID.url;
                    return (
                      <div className="rounded-2xl overflow-hidden border-2 border-blue-200 cursor-zoom-in group relative bg-gray-50"
                        onClick={() => setFullImg(buildImageUrl(url))}>
                        {url.toLowerCase().endsWith(".pdf") ? (
                          <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                            <FileText size={48} className="mb-2 text-blue-500" />
                            <p className="font-bold text-blue-700 mb-2">PDF Document</p>
                            <a href={buildImageUrl(url)} target="_blank" rel="noopener noreferrer"
                              className="text-sm text-primary-600 font-bold hover:underline"
                              onClick={e => e.stopPropagation()}>
                              Open PDF ↗
                            </a>
                          </div>
                        ) : (
                          <>
                            <img src={buildImageUrl(url)} alt="ID document"
                              className="w-full max-h-72 object-contain"
                              onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=url; }}} />
                            <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                              <ZoomIn size={12} /> Zoom
                            </div>
                          </>
                        )}
                        {/* Side label */}
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          {viewNatIDTab === "back" ? "🔄 Back Side" : "🪪 Front Side"}
                        </div>
                      </div>
                    );
                  })()}

                  <p className="text-xs text-gray-400 text-center">
                    Click to enlarge · Confidential — for owner verification only
                  </p>
                </>
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <button onClick={() => setViewNatID(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Property Status Modal ═══ */}
      {statusProp && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  <Shield size={18} className="text-primary-600" /> Manage Status
                </h3>
                <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{statusProp.title}</p>
              </div>
              <button onClick={() => setStatusProp(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2.5 mb-4">
              {[
                { val:true,  icon:"✅", label:"Available",             desc:"Ready for booking by tenants",          cls:"border-green-400 bg-green-50 text-green-700" },
                { val:false, icon:"🔧", label:"Maintenance/Unavailable", desc:"Block new bookings — notify tenants why", cls:"border-amber-400 bg-amber-50 text-amber-700" },
              ].map(({ val, icon, label, desc, cls }) => (
                <button key={String(val)} type="button" onClick={() => setStatusVal(val)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                    statusVal === val ? cls : "border-gray-200 hover:border-gray-300"
                  }`}>
                  <span className="text-2xl">{icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm">{label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                  </div>
                  {statusVal === val && <CheckCircle size={18} className="flex-shrink-0 text-current" />}
                </button>
              ))}
            </div>
            {!statusVal && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Reason <span className="text-gray-400 font-normal text-xs">(shown to tenants)</span>
                </label>
                <textarea className="input-field resize-none" rows={2}
                  placeholder="e.g. Under renovation until March 2027..."
                  value={statusNote} onChange={e => setStatusNote(e.target.value)} />
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => setStatusProp(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleStatusSave} disabled={statusSaving} className="btn-primary flex-1">
                {statusSaving
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Saving...</span>
                  : "Update Status"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Full-screen image zoom ═══ */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30 transition-colors z-10">
            <X size={20} />
          </button>
          <div className="text-center" onClick={e => e.stopPropagation()}>
            <img src={fullImg} alt="Full view"
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
              onError={e => { e.target.src="https://via.placeholder.com/800x500?text=Image+not+available"; }} />
            <p className="text-white/60 text-xs mt-3">Click outside or × to close</p>
          </div>
        </div>
      )}
    </div>
  );
}
