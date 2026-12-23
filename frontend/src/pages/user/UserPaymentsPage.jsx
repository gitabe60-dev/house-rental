import { useState, useEffect } from "react";
import {
  Eye, X, ZoomIn, CreditCard, CheckCircle,
  XCircle, Clock, AlertCircle, ArrowRight, FileText
} from "lucide-react";
import { paymentsAPI } from "../../api";
import {
  formatETB, formatDate, buildImageUrl, getErrorMsg
} from "../../utils/helpers";
import DeadlineTimer from "../../components/common/DeadlineTimer";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

const STATUS_TABS = ["", "pending", "under_review", "verified", "rejected"];

// What the user should do / expect next per payment status
const NEXT_STEPS = {
  pending: {
    icon: "⏳",
    title: "Waiting for Owner Verification",
    color: "bg-amber-50 border-amber-300 text-amber-900",
    steps: [
      "The property owner has been notified to review your payment.",
      "Verification must happen within 24 hours of submission.",
      "You will receive an instant notification once verified.",
      "Do NOT send another payment while this one is under review.",
    ],
  },
  under_review: {
    icon: "🔍",
    title: "Payment Under Additional Review",
    color: "bg-blue-50 border-blue-300 text-blue-900",
    steps: [
      "The owner flagged your payment for further review.",
      "They may contact you for additional information.",
      "No action is needed from you right now — just wait.",
      "You'll be notified as soon as a decision is made.",
    ],
  },
  verified: {
    icon: "✅",
    title: "Payment Verified — Booking Confirmed!",
    color: "bg-green-50 border-green-300 text-green-900",
    steps: [
      "Your payment has been verified by the property owner.",
      "Your booking is now CONFIRMED and the property is reserved for you.",
      "Move in on your check-in date.",
      "Contact the owner if you need directions or keys.",
    ],
  },
  rejected: {
    icon: "❌",
    title: "Payment Rejected — Action Required",
    color: "bg-red-50 border-red-300 text-red-900",
    steps: [
      "Your payment was rejected — see the reason below.",
      "Check your screenshot: amount, method, and transaction ID must match.",
      "Resubmit with a new, correct payment screenshot.",
      "Your booking is still open — you can pay again.",
    ],
  },
};

const METHOD_ICONS = {
  telebirr: "📱", cbe_birr: "🏦", awash_birr: "🏦", dashen_birr: "🏦",
  bank_transfer: "🏛️", chapa: "💻", cash: "💵",
};

export default function UserPaymentsPage() {
  const [payments,  setPayments]  = useState([]);
  const [meta,      setMeta]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [status,    setStatus]    = useState("");
  const [page,      setPage]      = useState(1);
  const [selected,  setSelected]  = useState(null);
  const [fullImg,   setFullImg]   = useState(null);

  useEffect(() => {
    setLoading(true);
    paymentsAPI.my({ status, page, per_page: 10 })
      .then(({ data }) => { setPayments(data.data || []); setMeta(data.meta); })
      .catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Payments</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          All your payment submissions and their verification status
        </p>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUS_TABS.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold capitalize transition-all ${
              status === s
                ? "bg-primary-600 text-white shadow-sm"
                : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300 hover:text-primary-700"
            }`}>
            {s === "" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner text="Loading payments…" /> : (
        <>
          {payments.length === 0 ? (
            <div className="card py-16 text-center space-y-4">
              <div className="text-6xl mx-auto">💳</div>
              <div>
                <p className="font-semibold text-gray-600 text-lg">No payments yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Book a property and submit your payment to see it here
                </p>
              </div>
              <Link to="/dashboard/bookings"
                className="btn-primary inline-flex items-center gap-2 mx-auto">
                View My Bookings <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map(p => {
                const ns      = NEXT_STEPS[p.status];
                const isPending = p.status === "pending" || p.status === "under_review";
                const isVerified = p.status === "verified";
                const isRejected = p.status === "rejected";

                return (
                  <div key={p.id} className={`card overflow-hidden transition-shadow hover:shadow-md ${
                    isPending  ? "border-l-4 border-amber-400" :
                    isVerified ? "border-l-4 border-green-400" :
                    isRejected ? "border-l-4 border-red-400"   : ""
                  }`}>

                    {/* ── Main info row ── */}
                    <div className="p-4 flex gap-4">
                      {/* Method icon circle */}
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 ${
                        isVerified ? "bg-green-100" :
                        isRejected ? "bg-red-100"   :
                        isPending  ? "bg-amber-100" : "bg-gray-100"
                      }`}>
                        {METHOD_ICONS[p.method] || "💳"}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 text-sm truncate">{p.property_title}</p>
                            <p className="text-xs text-gray-400 mt-0.5 font-mono">{p.payment_code}</p>
                          </div>
                          {/* Status badge */}
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 flex items-center gap-1 ${
                            isVerified ? "bg-green-100 text-green-700" :
                            isRejected ? "bg-red-100   text-red-700"   :
                            isPending  ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"
                          }`}>
                            {ns?.icon} {p.status.replace("_", " ")}
                          </span>
                        </div>

                        {/* Key details */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs mt-2">
                          {[
                            ["Method",    p.method?.replace("_", " ")],
                            ["Amount",    formatETB(p.amount)],
                            ["Txn ID",    p.transaction_id?.slice(0, 16) + (p.transaction_id?.length > 16 ? "…" : "")],
                            ["Submitted", formatDate(p.created_at)],
                          ].map(([k, v]) => (
                            <div key={k} className="bg-gray-50 rounded-lg px-2 py-1.5">
                              <p className="text-gray-400 leading-none">{k}</p>
                              <p className="font-semibold text-gray-800 mt-0.5 capitalize">{v}</p>
                            </div>
                          ))}
                        </div>

                        {/* Rejection reason */}
                        {isRejected && p.rejection_reason && (
                          <div className="mt-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2 flex items-start gap-2 text-xs text-red-700">
                            <XCircle size={12} className="flex-shrink-0 mt-0.5 text-red-500" />
                            <div>
                              <span className="font-bold">Rejection reason: </span>
                              {p.rejection_reason}
                            </div>
                          </div>
                        )}

                        {/* Verifier info */}
                        {isVerified && p.verifier_name && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-green-700 bg-green-50 rounded-lg px-2.5 py-1.5">
                            <CheckCircle size={11} className="text-green-500 flex-shrink-0" />
                            Verified by <span className="font-semibold">{p.verifier_name}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ── Deadline timer (pending payments only) ── */}
                    {isPending && p.payment_deadline && (
                      <div className="px-4 pb-3">
                        <DeadlineTimer deadline={p.payment_deadline} />
                      </div>
                    )}

                    {/* ── Next steps guide ── */}
                    {ns && (
                      <div className={`mx-4 mb-3 rounded-2xl border p-3.5 ${ns.color}`}>
                        <p className="text-xs font-black uppercase tracking-wide mb-2 flex items-center gap-1.5">
                          {ns.icon} {ns.title}
                        </p>
                        <ul className="space-y-1">
                          {ns.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2 text-xs">
                              <span className="w-4 h-4 rounded-full bg-current/20 flex items-center justify-center font-bold flex-shrink-0 mt-0.5 text-[9px]">
                                {i + 1}
                              </span>
                              {step}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* ── Action bar ── */}
                    <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-t border-gray-100">
                      <div className="text-xs text-gray-400">
                        Booking: <span className="font-mono font-semibold text-primary-600">{p.booking_code}</span>
                      </div>
                      <div className="flex gap-2">
                        {isRejected && (
                          <Link to="/dashboard/bookings"
                            className="flex items-center gap-1.5 text-xs font-bold bg-primary-600 text-white px-3 py-1.5 rounded-xl hover:bg-primary-700 transition-colors">
                            <CreditCard size={12} /> Resubmit Payment
                          </Link>
                        )}
                        <button onClick={() => setSelected(p)}
                          className="flex items-center gap-1 text-xs text-primary-600 font-semibold hover:bg-primary-50 px-2.5 py-1.5 rounded-xl transition-colors">
                          <Eye size={13} /> View Screenshot
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* ═══ Screenshot viewer modal ═══ */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  📸 Payment Screenshot
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{selected.payment_code}</p>
              </div>
              <button onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Summary */}
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2 text-sm">
                {[
                  ["Payment Code",   selected.payment_code,  "font-mono font-semibold text-primary-600"],
                  ["Property",       selected.property_title, "font-semibold"],
                  ["Method",         selected.method?.replace("_", " "), "capitalize"],
                  ["Amount",         formatETB(selected.amount), "font-black text-primary-700 text-lg"],
                  ["Transaction ID", selected.transaction_id,   "font-mono text-xs break-all"],
                  ["Submitted",      formatDate(selected.created_at), ""],
                ].map(([label, value, cls]) => (
                  <div key={label} className="flex justify-between items-start gap-4">
                    <span className="text-gray-400 flex-shrink-0">{label}</span>
                    <span className={`text-right ${cls}`}>{value}</span>
                  </div>
                ))}
                <div className="flex justify-between items-center border-t border-gray-200 pt-2">
                  <span className="text-gray-400">Status</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    selected.status === "verified" ? "bg-green-100 text-green-700" :
                    selected.status === "rejected" ? "bg-red-100   text-red-700"   :
                    "bg-amber-100 text-amber-700"
                  }`}>
                    {selected.status?.replace("_", " ")}
                  </span>
                </div>
                {selected.rejection_reason && (
                  <div className="bg-red-50 rounded-xl px-3 py-2.5 text-xs text-red-700 border border-red-100">
                    <strong>Rejection reason:</strong> {selected.rejection_reason}
                  </div>
                )}
              </div>

              {/* Deadline */}
              {(selected.status === "pending" || selected.status === "under_review") && selected.payment_deadline && (
                <DeadlineTimer deadline={selected.payment_deadline} />
              )}

              {/* Screenshot image */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Payment Screenshot
                  <span className="text-gray-400 font-normal normal-case ml-1">(click to zoom)</span>
                </p>
                <div
                  className="relative rounded-2xl overflow-hidden border-2 border-gray-200 bg-gray-50 cursor-zoom-in group"
                  onClick={() => setFullImg(buildImageUrl(selected.screenshot_url))}>
                  <img
                    src={buildImageUrl(selected.screenshot_url)}
                    alt="Payment screenshot"
                    className="w-full max-h-72 object-contain"
                    onError={e => {
                      if (!e.target.dataset.tried) {
                        e.target.dataset.tried = "1";
                        e.target.src = selected.screenshot_url;
                      } else {
                        e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable";
                      }
                    }} />
                  <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                    <ZoomIn size={12} /> Zoom
                  </div>
                </div>
                <div className="flex justify-end mt-2 gap-3">
                  <a href={buildImageUrl(selected.screenshot_url)} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary-600 font-semibold hover:underline">
                    Open full size ↗
                  </a>
                  <a href={buildImageUrl(selected.screenshot_url)} download
                    className="text-xs text-primary-600 font-semibold hover:underline">
                    Download ⬇
                  </a>
                </div>
              </div>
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
            <img src={fullImg} alt="Full screenshot"
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
              onError={e => { e.target.src = "https://via.placeholder.com/800x500?text=Image+unavailable"; }} />
            <p className="text-white/50 text-xs text-center mt-3">Click outside to close</p>
          </div>
        </div>
      )}
    </div>
  );
}
