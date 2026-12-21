import { useState, useEffect, useRef } from "react";
import {
  CreditCard, Search, RefreshCw, ChevronDown, X,
  Eye, CheckCircle, XCircle, Flag, FileText, ZoomIn,
  AlertCircle, Users, Shield
} from "lucide-react";
import { paymentsAPI, bookingsAPI } from "../../../api";
import {
  formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg,
} from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination     from "../../../components/common/Pagination";
import toast          from "react-hot-toast";

const PAYMENT_STATUSES = ["", "pending", "under_review", "verified", "rejected"];
const PAYMENT_METHODS  = ["", "telebirr", "cbe_birr", "awash_birr", "dashen_birr", "bank_transfer", "chapa", "cash"];
const ID_TYPE_LABEL    = {
  national_id:     "🪪 National ID Card",
  passport:        "📘 Passport",
  driving_license: "🚗 Driving License",
};

export default function SubPaymentsPage() {
  // ── List state ─────────────────────────────────────────────────────────────
  const [payments,  setPayments]  = useState([]);
  const [meta,      setMeta]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [status,    setStatus]    = useState("pending");
  const [method,    setMethod]    = useState("");
  const [search,    setSearch]    = useState("");
  const [page,      setPage]      = useState(1);

  // ── Review modal state ─────────────────────────────────────────────────────
  const [selected,  setSelected]  = useState(null);   // payment being reviewed
  const [remarks,   setRemarks]   = useState("");
  const [verifying, setVerifying] = useState(false);

  // ── National ID tab inside review modal ────────────────────────────────────
  const [idTab,     setIdTab]     = useState("front"); // "front" | "back"

  // ── Full-screen image zoom ─────────────────────────────────────────────────
  const [fullImg,   setFullImg]   = useState(null);

  // ── Load list ──────────────────────────────────────────────────────────────
  const load = (pg = page) => {
    setLoading(true);
    paymentsAPI.adminList({ status, method, search, page: pg, per_page: 15 })
      .then(({ data }) => { setPayments(data.data || []); setMeta(data.meta); })
      .catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(1); setPage(1); }, [status, method]);
  useEffect(() => {
    const t = setTimeout(() => { load(1); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { load(page); }, [page]);

  // ── Open review modal — also load national ID ──────────────────────────────
  const openReview = async (pay) => {
    setSelected({ ...pay, _natID: null, _idTab: "front" });
    setRemarks("");
    setIdTab("front");

    // Try to load national ID for the booking
    try {
      const { data } = await bookingsAPI.getNationalID(pay.booking_id);
      setSelected(p => ({ ...p, _natID: data.data }));
    } catch {}
  };

  // ── Verify / reject / flag ─────────────────────────────────────────────────
  const handleVerify = async (action) => {
    if (action === "rejected" && !remarks.trim()) {
      toast.error("Add a rejection reason so the tenant knows what to fix");
      return;
    }
    setVerifying(true);
    try {
      await paymentsAPI.verify(selected.id, { action, remarks });
      toast.success(
        action === "approved" ? "✅ Payment approved — booking confirmed, tenant notified!" :
        action === "rejected" ? "❌ Payment rejected — tenant notified with reason" :
        "🚩 Payment flagged for further review"
      );
      setSelected(null);
      setRemarks("");
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  const reset = () => { setSearch(""); setStatus("pending"); setMethod(""); setPage(1); };

  // ── Pending count for banner ───────────────────────────────────────────────
  const pendingCount = status === "pending" ? (meta?.total || 0) : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Verify payment screenshots for bookings in your city
          </p>
        </div>
        {pendingCount > 0 && (
          <div className="flex-shrink-0 bg-amber-100 border border-amber-300 text-amber-800 text-xs font-black px-3 py-1.5 rounded-full animate-pulse">
            ⏳ {pendingCount} pending
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
            placeholder="Search tenant, transaction ID, property…"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && (
            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => setSearch("")}><X size={13} /></button>
          )}
        </div>

        {/* Status */}
        <div className="relative">
          <select
            className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-40"
            value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            {PAYMENT_STATUSES.map(s => (
              <option key={s} value={s}>{s ? s.replace("_", " ") : "All Statuses"}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        {/* Method */}
        <div className="relative">
          <select
            className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-40"
            value={method} onChange={e => { setMethod(e.target.value); setPage(1); }}>
            {PAYMENT_METHODS.map(m => (
              <option key={m} value={m}>{m ? m.replace("_", " ") : "All Methods"}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <button onClick={reset}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <RefreshCw size={13} /> Reset
        </button>
      </div>

      {/* Status pills */}
      <div className="flex gap-2 flex-wrap">
        {PAYMENT_STATUSES.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors ${
              status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            {s ? s.replace("_"," ") : "All"}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading payments…" /> : (
        <>
          {payments.length === 0 ? (
            <div className="card py-16 text-center text-gray-400">
              <CreditCard size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold">No payments found</p>
              {(search || method || status) && (
                <button onClick={reset} className="text-sm text-primary-600 hover:underline mt-2">Clear filters</button>
              )}
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">Code</th>
                      <th className="table-header text-left">Tenant</th>
                      <th className="table-header text-left">Property</th>
                      <th className="table-header text-left">Method</th>
                      <th className="table-header text-left">Amount</th>
                      <th className="table-header text-left">Transaction ID</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Date</th>
                      <th className="table-header text-right">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {payments.map(p => (
                      <tr key={p.id} className={`hover:bg-gray-50 transition-colors ${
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
                        <td className="table-cell text-xs font-semibold capitalize text-gray-700">
                          {p.method?.replace("_"," ")}
                        </td>
                        <td className="table-cell font-bold text-primary-700 text-xs">{formatETB(p.amount)}</td>
                        <td className="table-cell font-mono text-xs text-gray-500 max-w-[110px] truncate">
                          {p.transaction_id}
                        </td>
                        <td className="table-cell">
                          <div>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(p.status)}`}>
                              {p.status?.replace("_"," ")}
                            </span>
                            {(p.status === "pending" || p.status === "under_review") && (
                              <p className="text-[10px] text-amber-600 font-bold mt-0.5 animate-pulse">⏳ Needs review</p>
                            )}
                          </div>
                        </td>
                        <td className="table-cell text-xs text-gray-400">{formatDate(p.created_at)}</td>
                        <td className="table-cell text-right">
                          <button onClick={() => openReview(p)}
                            className="flex items-center gap-1 text-xs text-primary-600 font-semibold bg-primary-50 hover:bg-primary-100 px-2.5 py-1.5 rounded-lg transition-colors ml-auto">
                            <Eye size={12} /> Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination meta={meta} onPageChange={p => setPage(p)} />
        </>
      )}

      {/* ═══════════════════════════════════════════════════════════
          FULL PAYMENT REVIEW MODAL
      ═══════════════════════════════════════════════════════════ */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl max-h-[94vh] overflow-y-auto">

            {/* Modal header */}
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-black text-gray-900 text-xl flex items-center gap-2">
                  <Shield size={18} className="text-primary-600" /> Payment Review
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{selected.payment_code}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">

              {/* ── Tenant + Payment Details ── */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
                  <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Users size={11} /> Tenant Details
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
                  {[
                    ["Booking", selected.booking_code, "font-mono text-primary-600"],
                    ["Property", selected.property_title, "font-semibold truncate max-w-[140px]"],
                    ["City", selected.city_name, ""],
                    ...(selected.payer_name  ? [["Payer Name",  selected.payer_name, "font-semibold"]]  : []),
                    ...(selected.payer_phone ? [["Payer Phone", selected.payer_phone, "font-semibold"]] : []),
                  ].map(([label, val, cls]) => (
                    <div key={label} className="flex justify-between text-xs gap-2">
                      <span className="text-gray-400 flex-shrink-0">{label}</span>
                      <span className={`text-right ${cls}`}>{val}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 space-y-2.5">
                  <p className="text-xs font-black text-primary-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <CreditCard size={11} /> Payment Details
                  </p>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Method</span>
                    <span className="font-black capitalize">{selected.method?.replace("_"," ")}</span>
                  </div>
                  <div className="flex justify-between items-center border-t border-primary-200 pt-2">
                    <span className="text-gray-500 text-sm">Amount</span>
                    <span className="font-black text-primary-700 text-2xl">{formatETB(selected.amount)}</span>
                  </div>
                  <div className="flex justify-between items-start text-sm">
                    <span className="text-gray-500 flex-shrink-0">Transaction ID</span>
                    <span className="font-mono text-xs bg-white px-2 py-1 rounded-lg border border-primary-200 break-all text-right max-w-[150px]">
                      {selected.transaction_id}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Status</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(selected.status)}`}>
                      {selected.status?.replace("_"," ")}
                    </span>
                  </div>
                </div>
              </div>

              {/* ── Payment Screenshot ── */}
              <div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  📸 Payment Screenshot
                  <span className="text-gray-400 font-normal normal-case">(click to zoom)</span>
                </p>
                <div
                  className="relative rounded-2xl overflow-hidden border-2 border-gray-200 bg-gray-50 cursor-zoom-in group"
                  onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}>
                  <img
                    src={buildImageUrl(selected.screenshot_url)}
                    alt="Payment screenshot"
                    className="w-full max-h-56 object-contain"
                    onError={e => {
                      if (!e.target.dataset.tried) { e.target.dataset.tried = "1"; e.target.src = selected.screenshot_url; }
                      else e.target.src = "https://via.placeholder.com/600x280?text=Screenshot+unavailable";
                    }} />
                  <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                    <ZoomIn size={12} /> Zoom
                  </div>
                </div>
                <div className="flex justify-end mt-1.5 gap-3">
                  <a href={buildImageUrl(selected.screenshot_url)} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary-600 font-semibold hover:underline">Open in new tab ↗</a>
                </div>
              </div>

              {/* ── National ID Document ── */}
              <div>
                <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileText size={11} /> Tenant Identity Document
                </p>

                {!selected._natID || !selected._natID.url ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2 text-sm text-amber-700">
                    <AlertCircle size={15} className="flex-shrink-0" />
                    <span>No identity document uploaded for this booking.</span>
                  </div>
                ) : (() => {
                  const nid     = selected._natID;
                  const hasBack = !!nid.back_url;
                  const activeUrl = idTab === "back" && hasBack ? nid.back_url : nid.url;
                  return (
                    <div className="space-y-2">
                      {/* Type badge */}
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

                      {/* Front / Back tabs */}
                      {hasBack && (
                        <div className="flex gap-2">
                          {[{ id:"front", icon:"🪪", label:"Front Side" }, { id:"back", icon:"🔄", label:"Back Side" }].map(({ id, icon, label }) => (
                            <button key={id} type="button"
                              onClick={() => setIdTab(id)}
                              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                                idTab === id ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                              }`}>
                              {icon} {label}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* ID image */}
                      <div
                        className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50 cursor-zoom-in group min-h-[100px]"
                        onClick={() => setFullImg(buildImageUrl(activeUrl))}>
                        <img src={buildImageUrl(activeUrl)} alt="Identity document"
                          className="w-full max-h-52 object-contain"
                          onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried = "1"; e.target.src = activeUrl; }}} />
                        <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                          <ZoomIn size={12} /> Zoom
                        </div>
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          {idTab === "back" ? "🔄 Back Side" : "🪪 Front Side"}
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 text-center">Click to enlarge · Used for verification only</p>
                    </div>
                  );
                })()}
              </div>

              {/* ── Verification checklist ── */}
              {(selected.status === "pending" || selected.status === "under_review") && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-sm font-black text-blue-900 mb-2.5 flex items-center gap-2">🔍 Verification Checklist</p>
                  <ul className="space-y-1.5 text-xs text-blue-800">
                    {[
                      `Method shown matches "${selected.method?.replace("_"," ")}"`,
                      `Amount equals ${formatETB(selected.amount)}`,
                      `Transaction ID matches: ${selected.transaction_id}`,
                      "Screenshot looks genuine — not edited or blurred",
                      "Tenant identity document is clear and readable",
                    ].map((item, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-5 h-5 bg-blue-200 rounded-full flex items-center justify-center text-blue-700 font-bold flex-shrink-0 text-[10px]">{i+1}</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ── Remarks ── */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Remarks
                  {(selected.status === "pending" || selected.status === "under_review") && (
                    <span className="text-red-500 font-normal text-xs ml-1">(required for rejection)</span>
                  )}
                </label>
                <textarea className="input-field resize-none" rows={3}
                  placeholder="Notes for the tenant — required when rejecting…"
                  value={remarks} onChange={e => setRemarks(e.target.value)} />
              </div>

              {/* ── Action buttons ── */}
              {(selected.status === "pending" || selected.status === "under_review") ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleVerify("approved")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-green-600 text-white rounded-2xl font-black text-base hover:bg-green-700 disabled:opacity-50 shadow-lg shadow-green-200 active:scale-[0.98] transition-all">
                      {verifying
                        ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        : <CheckCircle size={20} />}
                      ✅ APPROVE
                    </button>
                    <button onClick={() => handleVerify("rejected")} disabled={verifying}
                      className="flex items-center justify-center gap-2 py-4 bg-red-600 text-white rounded-2xl font-black text-base hover:bg-red-700 disabled:opacity-50 shadow-lg shadow-red-200 active:scale-[0.98] transition-all">
                      {verifying
                        ? <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        : <XCircle size={20} />}
                      ❌ REJECT
                    </button>
                  </div>
                  <button onClick={() => handleVerify("flagged")} disabled={verifying}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 text-white rounded-xl font-bold hover:bg-amber-600 disabled:opacity-50 transition-colors">
                    <Flag size={16} /> 🚩 Flag for Further Review
                  </button>
                  <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-start gap-2 text-xs text-green-800">
                    <span className="text-sm">🔔</span>
                    <div>
                      <p className="font-bold">Automatic tenant notification:</p>
                      <p><strong>Approve</strong> → "✅ Booking Confirmed!" · property marked Reserved</p>
                      <p className="mt-0.5"><strong>Reject</strong> → "❌ Payment Rejected" with your reason</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className={`rounded-2xl p-4 flex items-center gap-3 text-sm font-bold border-2 ${
                  selected.status === "verified" ? "bg-green-50 text-green-700 border-green-200" :
                  selected.status === "rejected" ? "bg-red-50   text-red-700   border-red-200"   :
                  "bg-gray-50 text-gray-600 border-gray-200"
                }`}>
                  {selected.status === "verified" ? <CheckCircle size={20} /> : <XCircle size={20} />}
                  <div>
                    <p>Payment has been <span className="uppercase">{selected.status?.replace("_"," ")}</span></p>
                    {selected.verifier_name && (
                      <p className="text-xs font-normal mt-0.5">Verified by: {selected.verifier_name}</p>
                    )}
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

      {/* Full-screen zoom overlay */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30 z-10">
            <X size={20} />
          </button>
          <div onClick={e => e.stopPropagation()}>
            <img src={fullImg} alt="Full view"
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
              onError={e => { e.target.src = "https://via.placeholder.com/800x500?text=Image+not+available"; }} />
            <p className="text-white/60 text-xs text-center mt-3">Click outside to close</p>
          </div>
        </div>
      )}
    </div>
  );
}
