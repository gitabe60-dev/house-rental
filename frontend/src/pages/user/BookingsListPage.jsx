import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { bookingsAPI } from "../../api";
import { formatETB, formatDate, statusBadge } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled"];

export default function BookingsListPage() {
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);

  useEffect(() => {
    setLoading(true);
    bookingsAPI.my({ status, page, per_page: 10 })
      .then(({ data }) => { setBookings(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors capitalize ${
              status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            {s === "" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {bookings.length === 0 ? (
            <div className="card p-12 text-center text-gray-400">
              <div className="text-4xl mb-3">📋</div>
              <p className="font-medium">No bookings found</p>
              <Link to="/properties" className="btn-primary mt-4 inline-flex">Browse Properties</Link>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-50">
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left hidden md:table-cell">Dates</th>
                    <th className="table-header text-left hidden md:table-cell">Amount</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Payment</th>
                    <th className="table-header" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell">
                        <p className="font-medium text-gray-800 truncate max-w-[160px]">{b.property_title}</p>
                        <p className="text-xs text-gray-400">{b.booking_code}</p>
                      </td>
                      <td className="table-cell hidden md:table-cell text-gray-500">
                        {formatDate(b.check_in_date)} → {formatDate(b.check_out_date)}
                      </td>
                      <td className="table-cell hidden md:table-cell font-semibold text-primary-700">
                        {formatETB(b.total_amount)}
                      </td>
                      <td className="table-cell">
                        <span className={statusBadge(b.status)}>{b.status?.replace("_", " ")}</span>
                      </td>
                      <td className="table-cell">
                        {b.has_payment
                          ? <span className={statusBadge(b.payment_status)}>{b.payment_status}</span>
                          : b.status === "pending"
                            ? <Link to="/payment/new" state={{ booking: b }} className="text-primary-600 text-xs font-semibold hover:underline">Pay Now</Link>
                            : <span className="text-gray-400 text-xs">—</span>
                        }
                      </td>
                      <td className="table-cell">
                        <Link to={`/bookings/${b.id}`} className="text-primary-600 text-xs hover:underline">View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
