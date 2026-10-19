import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarCheck, Eye, X, MapPin, Clock, CheckCircle } from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import toast from "react-hot-toast";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled"];

export default function BookingsListPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);
  const [detail, setDetail]     = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = () => {
    setLoading(true);
    bookingsAPI.my({ status, page, per_page: 10 })
      .then(({ data }) => { setBookings(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, page]);

  const handleCancel = async (bookingId) => {
    const reason = prompt("Reason for cancellation:");
    if (!reason) return;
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
        <p className="text-gray-500 text-sm mt-0.5">All your rental bookings</p>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold capitalize transition-colors ${
              status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            {s === "" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {bookings.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <CalendarCheck size={48} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold text-lg">No bookings found</p>
              <Link to="/properties" className="btn-primary mt-5 inline-flex">Browse Properties</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map(b => (
                <div key={b.id} className="card p-4 flex gap-4 items-start hover:shadow-card-hover transition-all">
                  {/* Image */}
                  <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                    <img src={buildImageUrl(b.property_image)} alt=""
                      className="w-full h-full object-cover"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-gray-900 truncate">{b.property_title}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                          <MapPin size={10} /> {b.city_name}
                          <span className="mx-1">·</span>
                          <span className="font-mono">{b.booking_code}</span>
                        </p>
                      </div>
                      <span className={statusBadge(b.status)}>{b.status?.replace("_", " ")}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-xs">
                      <div className="bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-400">Check-in</p>
                        <p className="font-semibold text-gray-700">{formatDate(b.check_in_date)}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-400">Check-out</p>
                        <p className="font-semibold text-gray-700">{formatDate(b.check_out_date)}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-400">Duration</p>
                        <p className="font-semibold text-gray-700">{b.number_of_months} month{b.number_of_months > 1 ? "s" : ""}</p>
                      </div>
                      <div className="bg-primary-50 rounded-lg p-2">
                        <p className="text-primary-500">Total</p>
                        <p className="font-bold text-primary-700">{formatETB(b.total_amount)}</p>
                      </div>
                    </div>

                    {/* Payment status + actions */}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        {b.has_payment ? (
                          <span className={`flex items-center gap-1 text-xs font-semibold ${statusBadge(b.payment_status)}`}>
                            {b.payment_status === "verified" ? <CheckCircle size={11} /> : <Clock size={11} />}
                            Payment: {b.payment_status}
                          </span>
                        ) : (
                          b.status === "pending" && (
                            <Link to="/payment/new" state={{ booking: b }}
                              className="text-xs bg-amber-500 text-white font-semibold px-3 py-1 rounded-full hover:bg-amber-600 transition-colors">
                              💳 Pay Now
                            </Link>
                          )
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setDetail(b)}
                          className="flex items-center gap-1 text-xs text-primary-600 font-semibold hover:underline">
                          <Eye size={12} /> Details
                        </button>
                        {(b.status === "pending" || b.status === "confirmed") && (
                          <button onClick={() => handleCancel(b.id)} disabled={cancelling}
                            className="flex items-center gap-1 text-xs text-red-500 font-semibold hover:underline">
                            <X size={12} /> Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Detail Modal */}
      {detail && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Booking Details</h3>
              <button onClick={() => setDetail(null)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <img src={buildImageUrl(detail.property_image)} alt=""
                className="w-full h-40 object-cover rounded-xl"
                onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=70"; }} />

              <div className="space-y-2.5 text-sm">
                {[
                  ["Booking Code",  detail.booking_code, "font-mono font-bold text-primary-700"],
                  ["Property",      detail.property_title, "font-semibold"],
                  ["Type",          detail.property_type, "capitalize"],
                  ["City",          detail.city_name, ""],
                  ["Check-in",      formatDate(detail.check_in_date), ""],
                  ["Check-out",     formatDate(detail.check_out_date), ""],
                  ["Duration",      `${detail.number_of_months} month${detail.number_of_months > 1 ? "s" : ""}`, "font-semibold"],
                  ["Monthly Price", formatETB(detail.monthly_price), ""],
                  ["Total Amount",  formatETB(detail.total_amount), "font-black text-primary-700 text-lg"],
                  ["Status",        detail.status?.replace("_", " "), `capitalize font-semibold ${statusBadge(detail.status)}`],
                ].map(([label, value, cls]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <span className="text-gray-500 flex-shrink-0">{label}</span>
                    <span className={`text-right ${cls}`}>{value}</span>
                  </div>
                ))}
              </div>

              {detail.special_requests && (
                <div className="bg-gray-50 rounded-xl p-3 text-sm">
                  <p className="text-xs text-gray-400 font-semibold mb-1">Special Requests</p>
                  <p className="text-gray-700">{detail.special_requests}</p>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setDetail(null)} className="btn-secondary flex-1">Close</button>
                {!detail.has_payment && detail.status === "pending" && (
                  <Link to="/payment/new" state={{ booking: detail }}
                    className="btn-primary flex-1 justify-center">
                    💳 Pay Now
                  </Link>
                )}
                {(detail.status === "pending" || detail.status === "confirmed") && (
                  <button onClick={() => handleCancel(detail.id)} disabled={cancelling}
                    className="btn-danger flex-shrink-0">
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
