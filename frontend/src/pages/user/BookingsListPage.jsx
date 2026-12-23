import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarCheck, Eye, X, MapPin, Clock,
  CheckCircle, XCircle, CreditCard, ArrowRight,
  Home, AlertCircle, Bed
} from "lucide-react";
import { bookingsAPI, paymentsAPI } from "../../api";
import {
  formatETB, formatDate, buildImageUrl, getErrorMsg
} from "../../utils/helpers";
import DeadlineTimer from "../../components/common/DeadlineTimer";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import toast from "react-hot-toast";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled"];

// Booking status → what it means for the user
const STATUS_INFO = {
  pending:     { icon:"⏳", color:"bg-amber-100 text-amber-800 border-amber-300",   label:"Pending",     desc:"Waiting for payment verification"       },
  confirmed:   { icon:"✅", color:"bg-green-100 text-green-800 border-green-300",   label:"Confirmed",   desc:"Payment verified — room reserved for you" },
  checked_in:  { icon:"🏠", color:"bg-blue-100  text-blue-800  border-blue-300",    label:"Checked In",  desc:"You are currently staying here"           },
  checked_out: { icon:"🚪", color:"bg-gray-100  text-gray-700  border-gray-300",    label:"Checked Out", desc:"Your stay is complete"                    },
  cancelled:   { icon:"❌", color:"bg-red-100   text-red-800   border-red-300",     label:"Cancelled",   desc:"This booking was cancelled"               },
  rejected:    { icon:"🚫", color:"bg-red-100   text-red-800   border-red-300",     label:"Rejected",    desc:"Booking was rejected"                     },
};

const PAY_INFO = {
  pending:      { icon:"⏳", color:"text-amber-700 bg-amber-50",  label:"Awaiting verification"            },
  under_review: { icon:"🔍", color:"text-blue-700 bg-blue-50",    label:"Under review"                     },
  verified:     { icon:"✅", color:"text-green-700 bg-green-50",  label:"Payment verified"                  },
  rejected:     { icon:"❌", color:"text-red-700 bg-red-50",      label:"Payment rejected — resubmit"       },
};

// Steps shown in the booking timeline
const TIMELINE_STEPS = [
  { key:"booked",   icon:"📋", label:"Booking Created"      },
  { key:"paid",     icon:"💳", label:"Payment Submitted"    },
  { key:"verified", icon:"✅", label:"Payment Verified"     },
  { key:"confirm",  icon:"🏠", label:"Booking Confirmed"    },
];

function getTimelineStep(booking) {
  if (booking.status === "confirmed" || booking.status === "checked_in" || booking.status === "checked_out") return 3;
  if (booking.payment_status === "verified") return 2;
  if (booking.has_payment) return 1;
  return 0;
}

export default function BookingsListPage() {
  const navigate = useNavigate();
  const [bookings,   setBookings]   = useState([]);
  const [payments,   setPayments]   = useState({});   // bookingId → payment
  const [meta,       setMeta]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [status,     setStatus]     = useState("");
  const [page,       setPage]       = useState(1);
  const [detail,     setDetail]     = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    setLoading(true);
    bookingsAPI.my({ status, page, per_page: 10 })
      .then(async ({ data }) => {
        const bks = data.data || [];
        setBookings(bks);
        setMeta(data.meta);
        // Load payment deadline for pending-payment bookings
        const payMap = {};
        await Promise.all(
          bks
            .filter(b => b.has_payment && (b.payment_status === "pending" || b.payment_status === "under_review"))
            .map(b =>
              paymentsAPI.my({ per_page: 1 })
                .then(r => {
                  const pay = (r.data.data || []).find(p => p.booking_id === b.id || p.booking_code === b.booking_code);
                  if (pay) payMap[b.id] = pay;
                })
                .catch(() => {})
            )
        );
        setPayments(payMap);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, page]);

  const handleCancel = async (bookingId) => {
    const reason = prompt("Why are you cancelling? (required)");
    if (!reason?.trim()) return;
    setCancelling(true);
    try {
      await bookingsAPI.cancel(bookingId, { reason });
      toast.success("Booking cancelled");
      load();
      setDetail(null);
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setCancelling(false); }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track all your rental bookings in one place</p>
        </div>
        <Link to="/properties" className="btn-primary text-sm flex items-center gap-1.5">
          <Home size={15} /> Browse More
        </Link>
      </div>

      {/* Status filter pills */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map(s => (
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

      {/* Meta count */}
      {meta && (
        <p className="text-xs text-gray-400">
          {meta.total} booking{meta.total !== 1 ? "s" : ""}
          {status ? ` with status "${status.replace("_"," ")}"` : " total"}
        </p>
      )}

      {loading ? <LoadingSpinner text="Loading bookings…" /> : (
        <>
          {bookings.length === 0 ? (
            <div className="card py-16 text-center space-y-4">
              <CalendarCheck size={48} className="mx-auto text-gray-200" />
              <div>
                <p className="font-semibold text-gray-600 text-lg">No bookings found</p>
                <p className="text-gray-400 text-sm mt-1">
                  {status ? "Try a different filter" : "Find your perfect property and book it"}
                </p>
              </div>
              <Link to="/properties" className="btn-primary inline-flex items-center gap-2 mx-auto">
                <Home size={16} /> Browse Properties
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map(b => {
                const si       = STATUS_INFO[b.status] || STATUS_INFO.pending;
                const pi       = b.payment_status ? PAY_INFO[b.payment_status] : null;
                const step     = getTimelineStep(b);
                const pay      = payments[b.id];
                const noPayYet = !b.has_payment && b.status === "pending";
                const payRejected = b.payment_status === "rejected";

                return (
                  <div key={b.id} className={`card overflow-hidden transition-shadow hover:shadow-md ${
                    noPayYet ? "border-l-4 border-amber-400" :
                    payRejected ? "border-l-4 border-red-400" :
                    b.status === "confirmed" ? "border-l-4 border-green-400" : ""
                  }`}>
                    {/* Top row: image + main info */}
                    <div className="flex gap-4 p-4">
                      <div className="relative flex-shrink-0">
                        <img src={buildImageUrl(b.property_image)} alt=""
                          className="w-20 h-20 rounded-xl object-cover bg-gray-100"
                          onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                        <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full border-2 border-white text-sm flex items-center justify-center">
                          {si.icon}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-bold text-gray-900 text-sm leading-tight truncate">{b.property_title}</h3>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${si.color}`}>
                            {si.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                          <MapPin size={10} className="text-primary-400 flex-shrink-0" />
                          {b.city_name}
                          <span className="mx-1">·</span>
                          <span className="font-mono text-primary-600">{b.booking_code}</span>
                          <span className="mx-1">·</span>
                          <span className="capitalize text-gray-400">{b.property_type}</span>
                        </div>

                        {/* Date + price row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs mb-2">
                          {[
                            ["📅 Check-in",  formatDate(b.check_in_date)],
                            ["📅 Check-out", formatDate(b.check_out_date)],
                            ["⏱️ Duration",  `${b.number_of_months} mo`],
                            ["💰 Total",     formatETB(b.total_amount)],
                          ].map(([k, v]) => (
                            <div key={k} className="bg-gray-50 rounded-lg px-2 py-1.5">
                              <p className="text-gray-400 leading-none">{k}</p>
                              <p className="font-semibold text-gray-800 mt-0.5">{v}</p>
                            </div>
                          ))}
                        </div>

                        {/* Payment status chip */}
                        {pi && (
                          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${pi.color}`}>
                            <span>{pi.icon}</span> {pi.label}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Timeline progress bar */}
                    {b.status !== "cancelled" && b.status !== "rejected" && (
                      <div className="px-4 pb-3">
                        <div className="flex items-center gap-0">
                          {TIMELINE_STEPS.map(({ key, icon, label }, i) => {
                            const done   = i <= step;
                            const active = i === step + 1 || (step === TIMELINE_STEPS.length - 1 && i === step);
                            return (
                              <div key={key} className="flex items-center flex-1 min-w-0">
                                <div className="flex flex-col items-center flex-shrink-0">
                                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs transition-all ${
                                    done ? "bg-green-500 text-white ring-2 ring-green-200" :
                                    active ? "bg-primary-500 text-white ring-2 ring-primary-200 animate-pulse" :
                                    "bg-gray-200 text-gray-400"
                                  }`}>
                                    {done ? "✓" : icon}
                                  </div>
                                  <span className={`text-[9px] font-semibold mt-1 text-center leading-tight w-14 ${
                                    done ? "text-green-600" : active ? "text-primary-600" : "text-gray-400"
                                  }`}>{label}</span>
                                </div>
                                {i < TIMELINE_STEPS.length - 1 && (
                                  <div className={`flex-1 h-0.5 mx-0.5 mb-4 ${i < step ? "bg-green-400" : "bg-gray-200"}`} />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Action bar */}
                    <div className={`flex items-center justify-between gap-3 px-4 py-3 border-t ${
                      noPayYet ? "bg-amber-50 border-amber-100" :
                      payRejected ? "bg-red-50 border-red-100" :
                      "bg-gray-50 border-gray-100"
                    }`}>
                      <div className="flex-1 min-w-0">
                        {/* No payment yet */}
                        {noPayYet && (
                          <div className="flex items-center gap-2">
                            <AlertCircle size={14} className="text-amber-500 flex-shrink-0" />
                            <p className="text-xs font-semibold text-amber-700">
                              Submit your payment to continue the booking process.
                            </p>
                          </div>
                        )}
                        {/* Payment rejected */}
                        {payRejected && (
                          <div className="flex items-center gap-2">
                            <XCircle size={14} className="text-red-500 flex-shrink-0" />
                            <p className="text-xs font-semibold text-red-700">
                              Payment rejected. Check notifications for the reason, then resubmit.
                            </p>
                          </div>
                        )}
                        {/* Payment pending with deadline */}
                        {pay?.payment_deadline && (b.payment_status === "pending" || b.payment_status === "under_review") && (
                          <DeadlineTimer deadline={pay.payment_deadline} compact />
                        )}
                        {/* Confirmed */}
                        {b.status === "confirmed" && (
                          <div className="flex items-center gap-2">
                            <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                            <p className="text-xs font-semibold text-green-700">
                              Booking confirmed! Move in on {formatDate(b.check_in_date)}.
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {/* Pay Now button */}
                        {(noPayYet || payRejected) && (
                          <Link to="/payment/new" state={{ booking: b }}
                            className="flex items-center gap-1.5 text-xs font-bold bg-primary-600 text-white px-3 py-2 rounded-xl hover:bg-primary-700 transition-colors shadow-sm">
                            <CreditCard size={12} /> Pay Now
                          </Link>
                        )}

                        {/* Details */}
                        <button onClick={() => setDetail(b)}
                          className="flex items-center gap-1 text-xs text-primary-600 font-semibold hover:bg-primary-50 px-2.5 py-2 rounded-xl transition-colors">
                          <Eye size={13} /> Details
                        </button>

                        {/* Cancel */}
                        {(b.status === "pending" || b.status === "confirmed") && (
                          <button onClick={() => handleCancel(b.id)} disabled={cancelling}
                            className="flex items-center gap-1 text-xs text-red-500 font-semibold hover:bg-red-50 px-2.5 py-2 rounded-xl transition-colors">
                            <X size={13} /> Cancel
                          </button>
                        )}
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

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Booking Details</h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{detail.booking_code}</p>
              </div>
              <button onClick={() => setDetail(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <img src={buildImageUrl(detail.property_image)} alt=""
                className="w-full h-40 object-cover rounded-xl bg-gray-100"
                onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=70"; }} />

              {/* Status banner */}
              {(() => {
                const si = STATUS_INFO[detail.status] || STATUS_INFO.pending;
                return (
                  <div className={`flex items-center gap-3 rounded-xl px-4 py-3 border ${si.color}`}>
                    <span className="text-2xl">{si.icon}</span>
                    <div>
                      <p className="font-bold text-sm">{si.label}</p>
                      <p className="text-xs opacity-80 mt-0.5">{si.desc}</p>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2.5 text-sm">
                {[
                  ["Property",      detail.property_title, "font-semibold text-gray-900"],
                  ["Type",          detail.property_type,  "capitalize text-gray-600"],
                  ["City",          detail.city_name,      "text-gray-600"],
                  ["Check-in",      formatDate(detail.check_in_date), "font-semibold"],
                  ["Check-out",     formatDate(detail.check_out_date), "font-semibold"],
                  ["Duration",      `${detail.number_of_months} month${detail.number_of_months > 1 ? "s" : ""}`, "font-semibold"],
                  ["Monthly Price", formatETB(detail.monthly_price), "text-gray-700"],
                  ["Total Amount",  formatETB(detail.total_amount), "font-black text-primary-700 text-lg"],
                ].map(([label, value, cls]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <span className="text-gray-400 flex-shrink-0">{label}</span>
                    <span className={`text-right ${cls}`}>{value}</span>
                  </div>
                ))}

                {detail.payment_status && (
                  <div className="flex justify-between items-center border-t border-gray-100 pt-2">
                    <span className="text-gray-400">Payment</span>
                    {(() => {
                      const pi = PAY_INFO[detail.payment_status];
                      return (
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pi?.color || ""}`}>
                          {pi?.icon} {pi?.label || detail.payment_status}
                        </span>
                      );
                    })()}
                  </div>
                )}
              </div>

              {detail.special_requests && (
                <div className="bg-gray-50 rounded-xl p-3 text-sm">
                  <p className="text-xs text-gray-400 font-semibold mb-1">Special Requests</p>
                  <p className="text-gray-700">{detail.special_requests}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setDetail(null)} className="btn-secondary flex-1">Close</button>
                {(!detail.has_payment || detail.payment_status === "rejected") && detail.status === "pending" && (
                  <Link to="/payment/new" state={{ booking: detail }}
                    className="btn-primary flex-1 justify-center flex items-center gap-1.5">
                    <CreditCard size={15} /> Pay Now
                  </Link>
                )}
                {(detail.status === "pending" || detail.status === "confirmed") && (
                  <button onClick={() => handleCancel(detail.id)} disabled={cancelling}
                    className="text-xs text-red-600 font-bold border border-red-200 hover:bg-red-50 px-3 rounded-xl transition-colors flex-shrink-0">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
