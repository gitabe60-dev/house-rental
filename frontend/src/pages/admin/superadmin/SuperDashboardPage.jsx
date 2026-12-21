import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  MapPin, Shield, Building2, Users, TrendingUp, CreditCard,
  Search, Filter, X, Eye, CheckCircle, XCircle, Flag,
  Bell, FileText, ZoomIn, AlertCircle, RefreshCw,
  ChevronDown, Download, Calendar, DollarSign, Clock,
  ArrowUpRight, Trash2, Edit2, Mail, Phone,
} from "lucide-react";
import {
  dashboardAPI, citiesAPI, usersAPI,
  bookingsAPI, paymentsAPI, notificationsAPI,
} from "../../../api";
import {
  formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg,
} from "../../../utils/helpers";
import StatCard    from "../../../components/common/StatCard";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination  from "../../../components/common/Pagination";
import toast       from "react-hot-toast";

// ─── constants ────────────────────────────────────────────────────────────────
const BOOKING_STATUSES = ["", "pending", "confirmed", "cancelled", "checked_in", "checked_out", "rejected"];
const PAYMENT_STATUSES = ["", "pending", "verified", "rejected", "under_review"];
const PAYMENT_METHODS  = ["", "telebirr", "cbe_birr", "awash_birr", "dashen_birr", "bank_transfer", "chapa", "cash"];
const TABS = [
  { id:"overview",   label:"📊 Overview"      },
  { id:"bookings",   label:"📋 Bookings"      },
  { id:"payments",   label:"💳 Payments"      },
  { id:"subadmins",  label:"🛡️ Sub-Admins"   },
  { id:"owners",     label:"🏠 Owners"        },
];

const ID_TYPE_LABEL = {
  national_id:     "🪪 National ID",
  passport:        "📘 Passport",
  driving_license: "🚗 Driving License",
};

// ─── small helpers ─────────────────────────────────────────────────────────────
function SearchBar({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="relative flex-1 min-w-0">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      <input
        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      {value && (
        <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          onClick={() => onChange("")}><X size={13} /></button>
      )}
    </div>
  );
}

function Select({ value, onChange, children, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <select
        className="w-full appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300"
        value={value} onChange={e => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function SuperDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");

  // ── Overview state ─────────────────────────────────────────────────────────
  const [stats,     setStats]   = useState(null);
  const [cities,    setCities]  = useState([]);
  const [recentBk,  setRecentBk]= useState([]);
  const [recentPay, setRecentPay]=useState([]);
  const [ovLoading, setOvLoading]=useState(true);

  // ── Bookings state ─────────────────────────────────────────────────────────
  const [bookings,   setBookings]  = useState([]);
  const [bkMeta,     setBkMeta]    = useState(null);
  const [bkPage,     setBkPage]    = useState(1);
  const [bkSearch,   setBkSearch]  = useState("");
  const [bkStatus,   setBkStatus]  = useState("");
  const [bkCity,     setBkCity]    = useState("");
  const [bkLoading,  setBkLoading] = useState(false);

  // national ID viewer (bookings)
  const [viewNatID,     setViewNatID]    = useState(null);
  const [viewNatIDTab,  setViewNatIDTab] = useState("front");

  // ── Payments state ─────────────────────────────────────────────────────────
  const [payments,   setPayments]  = useState([]);
  const [payMeta,    setPayMeta]   = useState(null);
  const [payPage,    setPayPage]   = useState(1);
  const [paySearch,  setPaySearch] = useState("");
  const [payStatus,  setPayStatus] = useState("");
  const [payMethod,  setPayMethod] = useState("");
  const [payCity,    setPayCity]   = useState("");
  const [payLoading, setPayLoading]= useState(false);

  // payment review modal
  const [selPay,     setSelPay]    = useState(null);
  const [payRemarks, setPayRemarks]= useState("");
  const [verifying,  setVerifying] = useState(false);

  // ── Sub-Admins state ───────────────────────────────────────────────────────
  const [subAdmins,  setSubAdmins] = useState([]);
  const [saSearch,   setSaSearch]  = useState("");
  const [saLoading,  setSaLoading] = useState(false);

  // ── Owners state ──────────────────────────────────────────────────────────
  const [owners,     setOwners]    = useState([]);
  const [owSearch,   setOwSearch]  = useState("");
  const [owCity,     setOwCity]    = useState("");
  const [owLoading,  setOwLoading] = useState(false);

  // shared
  const [fullImg, setFullImg] = useState(null);

  // ── debounce search inputs ─────────────────────────────────────────────────
  const bkSearchRef  = useRef(bkSearch);
  const paySearchRef = useRef(paySearch);
  bkSearchRef.current  = bkSearch;
  paySearchRef.current = paySearch;

  // ── Load overview ──────────────────────────────────────────────────────────
  const loadOverview = useCallback(() => {
    setOvLoading(true);
    Promise.all([
      dashboardAPI.stats(),
      citiesAPI.list({ all: "true" }),
      bookingsAPI.adminList({ per_page: 5, page: 1 }),
      paymentsAPI.adminList({ per_page: 5, page: 1 }),
    ]).then(([s, c, b, p]) => {
      setStats(s.data.data);
      setCities(c.data.data || []);
      setRecentBk(b.data.data  || []);
      setRecentPay(p.data.data || []);
    }).catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setOvLoading(false));
  }, []);

  // ── Load bookings ──────────────────────────────────────────────────────────
  const loadBookings = useCallback(() => {
    setBkLoading(true);
    bookingsAPI.adminList({
      page: bkPage, per_page: 20,
      search:  bkSearch,
      status:  bkStatus,
      city_id: bkCity,
    }).then(r => { setBookings(r.data.data || []); setBkMeta(r.data.meta); })
      .catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setBkLoading(false));
  }, [bkPage, bkSearch, bkStatus, bkCity]);

  // ── Load payments ──────────────────────────────────────────────────────────
  const loadPayments = useCallback(() => {
    setPayLoading(true);
    paymentsAPI.adminList({
      page: payPage, per_page: 20,
      search:  paySearch,
      status:  payStatus,
      method:  payMethod,
      city_id: payCity,
    }).then(r => { setPayments(r.data.data || []); setPayMeta(r.data.meta); })
      .catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setPayLoading(false));
  }, [payPage, paySearch, payStatus, payMethod, payCity]);

  // ── Load sub-admins ────────────────────────────────────────────────────────
  const loadSubAdmins = useCallback(() => {
    setSaLoading(true);
    usersAPI.list({ role: "sub_admin", per_page: 100, search: saSearch })
      .then(r => setSubAdmins(r.data.data || []))
      .catch(() => {})
      .finally(() => setSaLoading(false));
  }, [saSearch]);

  // ── Load owners ────────────────────────────────────────────────────────────
  const loadOwners = useCallback(() => {
    setOwLoading(true);
    usersAPI.list({ role: "owner", per_page: 100, search: owSearch, city_id: owCity })
      .then(r => setOwners(r.data.data || []))
      .catch(() => {})
      .finally(() => setOwLoading(false));
  }, [owSearch, owCity]);

  // ── Trigger loads when tabs are opened ────────────────────────────────────
  useEffect(() => { if (activeTab === "overview")  loadOverview();  }, [activeTab]);
  useEffect(() => { if (activeTab === "bookings")  loadBookings();  }, [activeTab, bkPage, bkStatus, bkCity]);
  useEffect(() => { if (activeTab === "payments")  loadPayments();  }, [activeTab, payPage, payStatus, payMethod, payCity]);
  useEffect(() => { if (activeTab === "subadmins") loadSubAdmins(); }, [activeTab]);
  useEffect(() => { if (activeTab === "owners")    loadOwners();    }, [activeTab]);

  // ── Debounce search ────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab !== "bookings") return;
    const t = setTimeout(() => { setBkPage(1); loadBookings(); }, 400);
    return () => clearTimeout(t);
  }, [bkSearch]);

  useEffect(() => {
    if (activeTab !== "payments") return;
    const t = setTimeout(() => { setPayPage(1); loadPayments(); }, 400);
    return () => clearTimeout(t);
  }, [paySearch]);

  useEffect(() => {
    if (activeTab !== "subadmins") return;
    const t = setTimeout(() => loadSubAdmins(), 400);
    return () => clearTimeout(t);
  }, [saSearch]);

  useEffect(() => {
    if (activeTab !== "owners") return;
    const t = setTimeout(() => loadOwners(), 400);
    return () => clearTimeout(t);
  }, [owSearch, owCity]);

  // ── Load national ID ───────────────────────────────────────────────────────
  const loadNatID = async (booking) => {
    setViewNatIDTab("front");
    try {
      const { data } = await bookingsAPI.getNationalID(booking.id);
      setViewNatID({
        url:      data.data?.url      || "",
        backUrl:  data.data?.back_url || "",
        type:     data.data?.type     || "national_id",
        tenant:   booking.user_name,
        email:    booking.user_email,
        code:     booking.booking_code,
      });
    } catch {
      setViewNatID({ url:"", backUrl:"", type:"national_id",
        tenant: booking.user_name, email: booking.user_email, code: booking.booking_code });
    }
  };

  // ── Payment verify / reject ────────────────────────────────────────────────
  const handleVerify = async (action) => {
    if (action === "rejected" && !payRemarks.trim()) {
      toast.error("Add a rejection reason so the tenant knows what to fix");
      return;
    }
    setVerifying(true);
    try {
      await paymentsAPI.verify(selPay.id, { action, remarks: payRemarks });
      toast.success(
        action === "approved" ? "✅ Payment approved — booking confirmed!" :
        action === "rejected" ? "❌ Payment rejected — tenant notified" :
        "🚩 Payment flagged for review"
      );
      setSelPay(null); setPayRemarks("");
      loadPayments(); loadOverview();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  // ── User toggle/delete ─────────────────────────────────────────────────────
  const toggleUser = async (u, reload) => {
    try {
      await usersAPI.setStatus(u.id, { is_active: !u.is_active });
      toast.success(`${u.full_name} ${u.is_active ? "deactivated" : "activated"}`);
      reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };
  const deleteUser = async (u, reload) => {
    if (!confirm(`Permanently delete "${u.full_name}"? This cannot be undone.`)) return;
    try {
      await usersAPI.delete(u.id);
      toast.success(`${u.full_name} deleted`);
      reload();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5">

      {/* ── Banner ── */}
      <div className="bg-gradient-to-r from-primary-800 via-primary-700 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-black">👑</div>
          <div>
            <h1 className="text-2xl font-black">Super Admin Control Center</h1>
            <p className="text-primary-200 text-sm mt-0.5">
              Full system oversight — bookings · payments · sub-admins · owners · cities
            </p>
          </div>
          <div className="ml-auto hidden sm:flex gap-3">
            <Link to="/admin/super/cities"    className="bg-white/20 hover:bg-white/30 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"><MapPin size={13}/>Cities</Link>
            <Link to="/admin/super/subadmins" className="bg-white/20 hover:bg-white/30 text-white text-xs font-bold px-4 py-2 rounded-xl transition-colors flex items-center gap-1.5"><Shield size={13}/>Sub-Admins</Link>
          </div>
        </div>
      </div>

      {/* ── Tab Bar ── */}
      <div className="card overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-100">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-shrink-0 px-5 py-3.5 text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary-600 text-primary-700 bg-primary-50"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════════
            TAB: OVERVIEW
        ════════════════════════════════════════════════════════════ */}
        {activeTab === "overview" && (
          ovLoading ? <div className="p-8"><LoadingSpinner text="Loading overview…" /></div> :
          <div className="p-5 space-y-6">
            {/* Stats grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={MapPin}    label="Active Cities"    value={stats?.total_cities      || 0} color="primary" />
              <StatCard icon={Shield}    label="Sub-Admins"       value={stats?.total_sub_admins  || 0} color="blue" />
              <StatCard icon={Users}     label="Owners"           value={stats?.total_owners      || 0} color="purple" />
              <StatCard icon={Building2} label="Properties"       value={stats?.total_properties  || 0} color="green" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={Users}      label="Registered Users" value={stats?.total_users       || 0} color="primary" />
              <StatCard icon={Calendar}   label="Total Bookings"   value={stats?.total_bookings    || 0} color="blue" />
              <StatCard icon={Clock}      label="Active Bookings"  value={stats?.active_bookings   || 0} color="green" />
              <StatCard icon={CreditCard} label="Pending Payments" value={stats?.pending_payments  || 0} color="amber" sub="Need action" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-5 text-white">
                <p className="text-green-200 text-xs font-semibold uppercase tracking-wider">Total Verified Revenue</p>
                <p className="text-3xl font-black mt-1">{formatETB(stats?.total_revenue_etb || stats?.total_revenue || 0)}</p>
                <p className="text-green-200 text-xs mt-1">From all verified payments</p>
              </div>
              <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-5 text-white">
                <p className="text-amber-100 text-xs font-semibold uppercase tracking-wider">Open Support Tickets</p>
                <p className="text-3xl font-black mt-1">{stats?.open_tickets || 0}</p>
                <p className="text-amber-100 text-xs mt-1">Awaiting staff response</p>
              </div>
            </div>

            {/* City breakdown */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-gray-900 flex items-center gap-2"><MapPin size={16} className="text-primary-600" />Cities Overview</h3>
                <Link to="/admin/super/cities" className="text-xs text-primary-600 font-semibold hover:underline">Manage all →</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {cities.slice(0, 9).map(c => (
                  <div key={c.id} className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-primary-500" />
                      <div>
                        <p className="text-sm font-bold text-gray-800">{c.name}</p>
                        <p className="text-xs text-gray-400">{c.region}</p>
                      </div>
                    </div>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                      {c.is_active ? "Active" : "Off"}
                    </span>
                  </div>
                ))}
                {cities.length === 0 && (
                  <div className="col-span-3 text-center py-8 text-gray-400 text-sm">
                    No cities yet. <Link to="/admin/super/cities" className="text-primary-600 hover:underline font-semibold">Add a city</Link>
                  </div>
                )}
              </div>
            </div>

            {/* Recent rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Recent bookings */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2"><Calendar size={15} className="text-blue-600" />Recent Bookings</h3>
                  <button onClick={() => setActiveTab("bookings")} className="text-xs text-primary-600 font-semibold hover:underline">View all →</button>
                </div>
                <div className="space-y-2">
                  {recentBk.map(b => (
                    <div key={b.id} className="bg-gray-50 rounded-xl px-3 py-2.5 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                        {b.user_name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-800 truncate">{b.user_name}</p>
                        <p className="text-xs text-gray-400 truncate">{b.property_title} · {b.city_name}</p>
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${statusBadge(b.status)}`}>{b.status}</span>
                    </div>
                  ))}
                  {recentBk.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No bookings yet</p>}
                </div>
              </div>

              {/* Recent payments */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-gray-900 flex items-center gap-2"><CreditCard size={15} className="text-green-600" />Recent Payments</h3>
                  <button onClick={() => setActiveTab("payments")} className="text-xs text-primary-600 font-semibold hover:underline">View all →</button>
                </div>
                <div className="space-y-2">
                  {recentPay.map(p => (
                    <div key={p.id} className="bg-gray-50 rounded-xl px-3 py-2.5 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">
                        {p.user_name?.[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-800 truncate">{p.user_name}</p>
                        <p className="text-xs text-gray-400 truncate">{p.property_title} · {formatETB(p.amount)}</p>
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${statusBadge(p.status)}`}>{p.status}</span>
                    </div>
                  ))}
                  {recentPay.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No payments yet</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            TAB: BOOKINGS
        ════════════════════════════════════════════════════════════ */}
        {activeTab === "bookings" && (
          <div className="p-5 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <SearchBar value={bkSearch} onChange={v => { setBkSearch(v); setBkPage(1); }}
                placeholder="Search tenant, property, booking code…" />
              <Select value={bkStatus} onChange={v => { setBkStatus(v); setBkPage(1); }} className="w-40">
                {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s || "All Statuses"}</option>)}
              </Select>
              <Select value={bkCity} onChange={v => { setBkCity(v); setBkPage(1); }} className="w-44">
                <option value="">All Cities</option>
                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <button onClick={() => { setBkSearch(""); setBkStatus(""); setBkCity(""); setBkPage(1); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors">
                <RefreshCw size={12} /> Reset
              </button>
            </div>

            {/* Summary strip */}
            {bkMeta && (
              <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">
                <TrendingUp size={12} className="text-primary-500" />
                <span>Showing <strong>{bookings.length}</strong> of <strong>{bkMeta.total}</strong> bookings</span>
                {(bkSearch || bkStatus || bkCity) && (
                  <span className="ml-auto text-primary-600 font-semibold">Filtered results</span>
                )}
              </div>
            )}

            {bkLoading ? <LoadingSpinner text="Loading bookings…" /> : (
              <>
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="table-header text-left">Code</th>
                        <th className="table-header text-left">Tenant</th>
                        <th className="table-header text-left">Property</th>
                        <th className="table-header text-left">City</th>
                        <th className="table-header text-left">Owner</th>
                        <th className="table-header text-left">Sub-Admin</th>
                        <th className="table-header text-left">Dates</th>
                        <th className="table-header text-left">Amount</th>
                        <th className="table-header text-left">Status</th>
                        <th className="table-header text-left">Payment</th>
                        <th className="table-header text-right">ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {bookings.map(b => (
                        <tr key={b.id} className="hover:bg-blue-50/30 transition-colors">
                          <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                                {b.user_name?.[0]?.toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-800 truncate max-w-[100px]">{b.user_name}</p>
                                <p className="text-xs text-gray-400 truncate max-w-[100px]">{b.user_email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="table-cell">
                            <p className="font-medium truncate max-w-[120px]">{b.property_title}</p>
                            <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            <div className="flex items-center gap-1"><MapPin size={10} className="text-primary-400 flex-shrink-0" />{b.city_name}</div>
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            {b.owner_name || <span className="text-gray-300">—</span>}
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            {b.sub_admin_name || <span className="text-gray-300">—</span>}
                          </td>
                          <td className="table-cell text-xs text-gray-500">
                            <p>{formatDate(b.check_in_date)}</p>
                            <p className="text-gray-400">→ {formatDate(b.check_out_date)}</p>
                          </td>
                          <td className="table-cell font-bold text-primary-700 text-xs">{formatETB(b.total_amount)}</td>
                          <td className="table-cell">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(b.status)}`}>
                              {b.status?.replace("_"," ")}
                            </span>
                          </td>
                          <td className="table-cell">
                            {b.payment_status
                              ? <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(b.payment_status)}`}>{b.payment_status}</span>
                              : <span className="text-xs text-gray-300">—</span>}
                          </td>
                          <td className="table-cell text-right">
                            <button onClick={() => loadNatID(b)}
                              className="flex items-center gap-1 text-xs text-blue-600 font-semibold bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-lg transition-colors ml-auto">
                              <FileText size={11} /> ID
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bookings.length === 0 && (
                    <div className="py-16 text-center text-gray-400">
                      <Calendar size={36} className="mx-auto mb-3 opacity-20" />
                      <p className="font-medium">No bookings found</p>
                      {(bkSearch || bkStatus || bkCity) && (
                        <button onClick={() => { setBkSearch(""); setBkStatus(""); setBkCity(""); }}
                          className="text-sm text-primary-600 hover:underline mt-2">Clear filters</button>
                      )}
                    </div>
                  )}
                </div>
                <Pagination meta={bkMeta} onPageChange={p => { setBkPage(p); }} />
              </>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            TAB: PAYMENTS
        ════════════════════════════════════════════════════════════ */}
        {activeTab === "payments" && (
          <div className="p-5 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <SearchBar value={paySearch} onChange={v => { setPaySearch(v); setPayPage(1); }}
                placeholder="Search tenant, transaction ID, property…" />
              <Select value={payStatus} onChange={v => { setPayStatus(v); setPayPage(1); }} className="w-40">
                {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{s || "All Statuses"}</option>)}
              </Select>
              <Select value={payMethod} onChange={v => { setPayMethod(v); setPayPage(1); }} className="w-40">
                {PAYMENT_METHODS.map(m => <option key={m} value={m}>{m || "All Methods"}</option>)}
              </Select>
              <Select value={payCity} onChange={v => { setPayCity(v); setPayPage(1); }} className="w-44">
                <option value="">All Cities</option>
                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <button onClick={() => { setPaySearch(""); setPayStatus(""); setPayMethod(""); setPayCity(""); setPayPage(1); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors">
                <RefreshCw size={12} /> Reset
              </button>
            </div>

            {payMeta && (
              <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl px-3 py-2">
                <CreditCard size={12} className="text-green-500" />
                <span>Showing <strong>{payments.length}</strong> of <strong>{payMeta.total}</strong> payments</span>
              </div>
            )}

            {payLoading ? <LoadingSpinner text="Loading payments…" /> : (
              <>
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="table-header text-left">Code</th>
                        <th className="table-header text-left">Tenant</th>
                        <th className="table-header text-left">Property</th>
                        <th className="table-header text-left">City</th>
                        <th className="table-header text-left">Method</th>
                        <th className="table-header text-left">Amount</th>
                        <th className="table-header text-left">Transaction ID</th>
                        <th className="table-header text-left">Status</th>
                        <th className="table-header text-left">Verified By</th>
                        <th className="table-header text-left">Date</th>
                        <th className="table-header text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {payments.map(p => (
                        <tr key={p.id} className={`hover:bg-green-50/30 transition-colors ${
                          (p.status === "pending" || p.status === "under_review") ? "bg-amber-50/40" : ""
                        }`}>
                          <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">
                                {p.user_name?.[0]?.toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-800 truncate max-w-[100px]">{p.user_name}</p>
                                <p className="text-xs text-gray-400 truncate max-w-[100px]">{p.user_email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="table-cell">
                            <p className="font-medium truncate max-w-[120px]">{p.property_title}</p>
                            <p className="text-xs text-gray-400 capitalize">{p.property_type}</p>
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            <div className="flex items-center gap-1"><MapPin size={10} className="text-primary-400 flex-shrink-0" />{p.city_name}</div>
                          </td>
                          <td className="table-cell text-xs font-semibold capitalize text-gray-700">{p.method?.replace("_"," ")}</td>
                          <td className="table-cell font-bold text-primary-700 text-xs">{formatETB(p.amount)}</td>
                          <td className="table-cell font-mono text-xs text-gray-500 max-w-[100px] truncate">{p.transaction_id}</td>
                          <td className="table-cell">
                            <div>
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(p.status)}`}>{p.status}</span>
                              {(p.status === "pending" || p.status === "under_review") && (
                                <p className="text-[10px] text-amber-600 font-bold mt-0.5 animate-pulse">⏳ Needs review</p>
                              )}
                            </div>
                          </td>
                          <td className="table-cell text-xs text-gray-500">
                            {p.verifier_name || <span className="text-gray-300">—</span>}
                          </td>
                          <td className="table-cell text-xs text-gray-400">{formatDate(p.created_at)}</td>
                          <td className="table-cell text-right">
                            <button onClick={() => { setSelPay(p); setPayRemarks(""); }}
                              className="flex items-center gap-1 text-xs text-primary-600 font-semibold bg-primary-50 hover:bg-primary-100 px-2.5 py-1.5 rounded-lg transition-colors ml-auto">
                              <Eye size={11} /> Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {payments.length === 0 && (
                    <div className="py-16 text-center text-gray-400">
                      <CreditCard size={36} className="mx-auto mb-3 opacity-20" />
                      <p className="font-medium">No payments found</p>
                      {(paySearch || payStatus || payMethod || payCity) && (
                        <button onClick={() => { setPaySearch(""); setPayStatus(""); setPayMethod(""); setPayCity(""); }}
                          className="text-sm text-primary-600 hover:underline mt-2">Clear filters</button>
                      )}
                    </div>
                  )}
                </div>
                <Pagination meta={payMeta} onPageChange={p => setPayPage(p)} />
              </>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            TAB: SUB-ADMINS
        ════════════════════════════════════════════════════════════ */}
        {activeTab === "subadmins" && (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <SearchBar value={saSearch} onChange={setSaSearch} placeholder="Search sub-admin name or email…" />
              <Link to="/admin/super/subadmins" className="btn-primary text-sm flex-shrink-0">
                <Shield size={14} /> Manage Sub-Admins
              </Link>
            </div>

            {saLoading ? <LoadingSpinner text="Loading…" /> : (
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">#</th>
                      <th className="table-header text-left">Name</th>
                      <th className="table-header text-left">Email</th>
                      <th className="table-header text-left">Phone</th>
                      <th className="table-header text-left">Assigned City</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Joined</th>
                      <th className="table-header text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {subAdmins
                      .filter(a => !saSearch || a.full_name?.toLowerCase().includes(saSearch.toLowerCase()) || a.email?.toLowerCase().includes(saSearch.toLowerCase()))
                      .map((a, i) => (
                        <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                          <td className="table-cell text-gray-400">{i+1}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                                {a.full_name?.[0]?.toUpperCase()}
                              </div>
                              <span className="font-semibold text-gray-800">{a.full_name}</span>
                            </div>
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            <div className="flex items-center gap-1"><Mail size={11} className="text-gray-400" />{a.email}</div>
                          </td>
                          <td className="table-cell text-xs text-gray-500">
                            {a.phone ? <div className="flex items-center gap-1"><Phone size={11} className="text-gray-400" />{a.phone}</div> : "—"}
                          </td>
                          <td className="table-cell">
                            <div className="flex items-center gap-1 text-xs font-semibold text-primary-700">
                              <MapPin size={11} className="text-primary-400" />{a.city_name || "—"}
                            </div>
                          </td>
                          <td className="table-cell">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                              {a.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="table-cell text-xs text-gray-400">{formatDate(a.created_at)}</td>
                          <td className="table-cell text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => toggleUser(a, loadSubAdmins)}
                                className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                                  a.is_active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-600 hover:bg-green-100"
                                }`}>
                                {a.is_active ? "Deactivate" : "Activate"}
                              </button>
                              <button onClick={() => deleteUser(a, loadSubAdmins)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {subAdmins.length === 0 && (
                  <div className="py-16 text-center text-gray-400">
                    <Shield size={36} className="mx-auto mb-3 opacity-20" />
                    <p className="font-medium">No sub-admins found</p>
                    <Link to="/admin/super/subadmins" className="btn-primary mt-4 text-sm inline-flex items-center gap-1.5"><Shield size={13}/>Add Sub-Admin</Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════
            TAB: OWNERS
        ════════════════════════════════════════════════════════════ */}
        {activeTab === "owners" && (
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap gap-3">
              <SearchBar value={owSearch} onChange={setOwSearch} placeholder="Search owner name or email…" />
              <Select value={owCity} onChange={setOwCity} className="w-44">
                <option value="">All Cities</option>
                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <button onClick={() => { setOwSearch(""); setOwCity(""); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors">
                <RefreshCw size={12} /> Reset
              </button>
            </div>

            {owLoading ? <LoadingSpinner text="Loading owners…" /> : (
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">#</th>
                      <th className="table-header text-left">Name</th>
                      <th className="table-header text-left">Email</th>
                      <th className="table-header text-left">Phone</th>
                      <th className="table-header text-left">City</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Joined</th>
                      <th className="table-header text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {owners
                      .filter(o =>
                        (!owSearch || o.full_name?.toLowerCase().includes(owSearch.toLowerCase()) || o.email?.toLowerCase().includes(owSearch.toLowerCase()))
                      )
                      .map((o, i) => (
                        <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                          <td className="table-cell text-gray-400">{i+1}</td>
                          <td className="table-cell">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold text-xs flex-shrink-0">
                                {o.full_name?.[0]?.toUpperCase()}
                              </div>
                              <span className="font-semibold text-gray-800">{o.full_name}</span>
                            </div>
                          </td>
                          <td className="table-cell text-xs text-gray-600">
                            <div className="flex items-center gap-1"><Mail size={11} className="text-gray-400" />{o.email}</div>
                          </td>
                          <td className="table-cell text-xs text-gray-500">
                            {o.phone ? <div className="flex items-center gap-1"><Phone size={11} className="text-gray-400" />{o.phone}</div> : "—"}
                          </td>
                          <td className="table-cell text-xs font-semibold text-primary-700">
                            <div className="flex items-center gap-1"><MapPin size={11} className="text-primary-400" />{o.city_name || "—"}</div>
                          </td>
                          <td className="table-cell">
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${o.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                              {o.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="table-cell text-xs text-gray-400">{formatDate(o.created_at)}</td>
                          <td className="table-cell text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => toggleUser(o, loadOwners)}
                                className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                                  o.is_active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-600 hover:bg-green-100"
                                }`}>
                                {o.is_active ? "Deactivate" : "Activate"}
                              </button>
                              <button onClick={() => deleteUser(o, loadOwners)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {owners.length === 0 && (
                  <div className="py-16 text-center text-gray-400">
                    <Users size={36} className="mx-auto mb-3 opacity-20" />
                    <p className="font-medium">No owners found</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>{/* end card */}

      {/* ═══ PAYMENT REVIEW MODAL ═══ */}
      {selPay && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[94vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-black text-gray-900 text-xl flex items-center gap-2">
                  <Shield size={18} className="text-primary-600" /> Payment Review
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{selPay.payment_code}</p>
              </div>
              <button onClick={() => setSelPay(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={20} /></button>
            </div>

            <div className="p-5 space-y-5">
              {/* Tenant + payment info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-sm">
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Tenant</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-black text-sm flex-shrink-0">
                      {selPay.user_name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{selPay.user_name}</p>
                      <p className="text-xs text-gray-500">{selPay.user_email}</p>
                    </div>
                  </div>
                  {selPay.payer_name && <div className="flex justify-between text-xs"><span className="text-gray-400">Payer</span><span className="font-semibold">{selPay.payer_name}</span></div>}
                  {selPay.payer_phone && <div className="flex justify-between text-xs"><span className="text-gray-400">Phone</span><span className="font-semibold">{selPay.payer_phone}</span></div>}
                  <div className="flex justify-between text-xs"><span className="text-gray-400">Property</span><span className="font-semibold truncate max-w-[130px]">{selPay.property_title}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-gray-400">City</span><span className="font-semibold">{selPay.city_name}</span></div>
                </div>
                <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 space-y-2.5 text-sm">
                  <p className="text-xs font-black text-primary-700 uppercase tracking-wider mb-2">Payment</p>
                  <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="font-black capitalize">{selPay.method?.replace("_"," ")}</span></div>
                  <div className="flex justify-between border-t border-primary-200 pt-2">
                    <span className="text-gray-500">Amount</span>
                    <span className="font-black text-primary-700 text-xl">{formatETB(selPay.amount)}</span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-gray-500">Transaction ID</span>
                    <span className="font-mono text-xs bg-white px-2 py-1 rounded-lg border border-primary-200 break-all max-w-[150px] text-right">{selPay.transaction_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(selPay.status)}`}>{selPay.status}</span>
                  </div>
                </div>
              </div>

              {/* Screenshot */}
              <div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">📸 Screenshot <span className="text-gray-400 font-normal normal-case">(click to zoom)</span></p>
                <div className="relative rounded-2xl overflow-hidden border-2 border-gray-200 bg-gray-50 cursor-zoom-in group"
                  onClick={() => setFullImg(buildImageUrl(selPay.screenshot_url))}>
                  <img src={buildImageUrl(selPay.screenshot_url)} alt="Payment screenshot"
                    className="w-full max-h-56 object-contain"
                    onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=selPay.screenshot_url; }}} />
                  <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                    <ZoomIn size={12} /> Zoom
                  </div>
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Remarks <span className="text-red-500 text-xs font-normal">(required for rejection)</span>
                </label>
                <textarea className="input-field resize-none" rows={3}
                  placeholder="Notes for the tenant…"
                  value={payRemarks} onChange={e => setPayRemarks(e.target.value)} />
              </div>

              {/* Action buttons */}
              {(selPay.status === "pending" || selPay.status === "under_review") ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleVerify("approved")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-green-600 text-white rounded-2xl font-black hover:bg-green-700 disabled:opacity-50 shadow-lg shadow-green-200 active:scale-[0.98] transition-all">
                      {verifying ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <CheckCircle size={20} />}
                      ✅ APPROVE
                    </button>
                    <button onClick={() => handleVerify("rejected")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-red-600 text-white rounded-2xl font-black hover:bg-red-700 disabled:opacity-50 shadow-lg shadow-red-200 active:scale-[0.98] transition-all">
                      {verifying ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <XCircle size={20} />}
                      ❌ REJECT
                    </button>
                  </div>
                  <button onClick={() => handleVerify("flagged")} disabled={verifying}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 disabled:opacity-50 transition-colors">
                    <Flag size={16} /> 🚩 Flag for Review
                  </button>
                </div>
              ) : (
                <div className={`rounded-2xl p-4 flex items-center gap-3 text-sm font-bold border-2 ${
                  selPay.status === "verified" ? "bg-green-50 text-green-700 border-green-200" :
                  selPay.status === "rejected" ? "bg-red-50 text-red-700 border-red-200" :
                  "bg-gray-50 text-gray-600 border-gray-200"
                }`}>
                  {selPay.status === "verified" ? <CheckCircle size={20} /> : <XCircle size={20} />}
                  <div>
                    <p>Payment <span className="uppercase">{selPay.status}</span></p>
                    {selPay.verifier_name && <p className="text-xs font-normal mt-0.5">By: {selPay.verifier_name}</p>}
                    {selPay.rejection_reason && <p className="text-xs font-normal mt-0.5">Reason: {selPay.rejection_reason}</p>}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
              <button onClick={() => setSelPay(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ NATIONAL ID VIEWER MODAL ═══ */}
      {viewNatID && (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  🪪 Identity Document
                  {viewNatID.backUrl && <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">Both sides</span>}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{viewNatID.tenant} · {viewNatID.code}</p>
              </div>
              <button onClick={() => setViewNatID(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0">
                  {viewNatID.tenant?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-gray-900 text-sm">{viewNatID.tenant}</p>
                  <p className="text-xs text-gray-500">{viewNatID.email}</p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-700 font-bold px-2 py-1 rounded-full border border-blue-200">
                  {ID_TYPE_LABEL[viewNatID.type] || "ID Doc"}
                </span>
              </div>

              {!viewNatID.url ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2 text-sm text-amber-700">
                  <AlertCircle size={16} className="flex-shrink-0" /> No identity document uploaded for this booking.
                </div>
              ) : (
                <>
                  {viewNatID.backUrl && (
                    <div className="flex gap-2">
                      {[{ id:"front", icon:"🪪", label:"Front" }, { id:"back", icon:"🔄", label:"Back" }].map(({ id, icon, label }) => (
                        <button key={id} type="button" onClick={() => setViewNatIDTab(id)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                            viewNatIDTab === id ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                          }`}>
                          {icon} {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {(() => {
                    const url = viewNatIDTab === "back" && viewNatID.backUrl ? viewNatID.backUrl : viewNatID.url;
                    return (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50 cursor-zoom-in group min-h-[100px]"
                        onClick={() => setFullImg(buildImageUrl(url))}>
                        <img src={buildImageUrl(url)} alt="ID"
                          className="w-full max-h-72 object-contain"
                          onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=url; }}} />
                        <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                          <ZoomIn size={12} /> Zoom
                        </div>
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          {viewNatIDTab === "back" ? "🔄 Back" : "🪪 Front"}
                        </div>
                      </div>
                    );
                  })()}
                  <p className="text-xs text-gray-400 text-center">Click to zoom · Confidential</p>
                </>
              )}
            </div>
            <div className="p-4 border-t border-gray-100">
              <button onClick={() => setViewNatID(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ FULL-SCREEN IMAGE ZOOM ═══ */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30 z-10">
            <X size={20} />
          </button>
          <div onClick={e => e.stopPropagation()}>
            <img src={fullImg} alt="Full view"
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
              onError={e => { e.target.src="https://via.placeholder.com/800x500?text=Image+not+available"; }} />
          </div>
        </div>
      )}
    </div>
  );
}
