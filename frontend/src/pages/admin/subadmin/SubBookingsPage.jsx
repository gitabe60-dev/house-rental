import { useState, useEffect } from "react";
import { bookingsAPI } from "../../../api";
import { formatETB, formatDate, statusBadge, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import toast from "react-hot-toast";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled", "rejected"];

export default function SubBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);

  const load = () => {
    setLoading(true);
    bookingsAPI.adminList({ status, page, per_page: 10 })
      .then(({ data }) => { setBookings(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, page]);

  const handleStatus = async (id, newStatus) => {
    try {
      await bookingsAPI.updateStatus(id, { status: newStatus });
      toast.success(`Booking ${newStatus}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
      <p className="text-gray-500 text-sm">All bookings for properties in your city</p>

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
                    <th className="table-header text-left">Booking Code</th>
                    <th className="table-header text-left">Tenant</th>
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left">Dates</th>
                    <th className="table-header text-left">Amount</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Payment</th>
                    <th className="table-header text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map(b => (
                    <tr key={b.id} className="hover:bg-gray-50">
                      <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                      <td className="table-cell">
                        <p className="font-medium text-gray-800">{b.user_name}</p>
                        <p className="text-xs text-gray-400">{b.user_email}</p>
                      </td>
                      <td className="table-cell">
                        <p className="truncate max-w-[120px] font-medium">{b.property_title}</p>
                        <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                      </td>
                      <td className="table-cell text-gray-500 text-xs">
                        <p>{formatDate(b.check_in_date)}</p>
                        <p className="text-gray-400">→ {formatDate(b.check_out_date)}</p>
                      </td>
                      <td className="table-cell font-semibold text-primary-700">{formatETB(b.total_amount)}</td>
                      <td className="table-cell"><span className={statusBadge(b.status)}>{b.status?.replace("_", " ")}</span></td>
                      <td className="table-cell">
                        {b.payment_status
                          ? <span className={statusBadge(b.payment_status)}>{b.payment_status}</span>
                          : <span className="text-gray-300 text-xs">No payment</span>}
                      </td>
                      <td className="table-cell text-right">
                        {b.status === "pending" && (
                          <div className="flex gap-1 justify-end">
                            <button onClick={() => handleStatus(b.id, "confirmed")}
                              className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-200">Confirm</button>
                            <button onClick={() => handleStatus(b.id, "rejected")}
                              className="px-2 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-semibold hover:bg-red-200">Reject</button>
                          </div>
                        )}
                        {b.status === "confirmed" && (
                          <button onClick={() => handleStatus(b.id, "checked_in")}
                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold hover:bg-blue-200">Check In</button>
                        )}
                        {b.status === "checked_in" && (
                          <button onClick={() => handleStatus(b.id, "checked_out")}
                            className="px-2 py-1 bg-gray-100 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-200">Check Out</button>
                        )}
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
