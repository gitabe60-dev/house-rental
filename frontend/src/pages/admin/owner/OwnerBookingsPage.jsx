import { useState, useEffect } from "react";
import { bookingsAPI } from "../../../api";
import { formatETB, formatDate, statusBadge } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled"];

export default function OwnerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);

  useEffect(() => {
    setLoading(true);
    bookingsAPI.owner({ status, page, per_page: 10 })
      .then(({ data }) => { setBookings(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Bookings</h1>
        <p className="text-gray-500 text-sm mt-0.5">All tenant bookings for your properties</p>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors ${status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"}`}>
            {s === "" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">Code</th>
                    <th className="table-header text-left">Tenant</th>
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left">Check-In</th>
                    <th className="table-header text-left">Check-Out</th>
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
                        <p className="font-medium truncate max-w-[130px]">{b.property_title}</p>
                        <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                      </td>
                      <td className="table-cell text-gray-600">{formatDate(b.check_in_date)}</td>
                      <td className="table-cell text-gray-600">{formatDate(b.check_out_date)}</td>
                      <td className="table-cell text-center text-gray-700 font-medium">{b.number_of_months}</td>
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
              {bookings.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <p className="font-medium">No bookings found</p>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
