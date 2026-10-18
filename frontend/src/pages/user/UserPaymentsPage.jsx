import { useState, useEffect } from "react";
import { Eye, X } from "lucide-react";
import { paymentsAPI } from "../../api";
import { formatETB, formatDate, statusBadge, buildImageUrl } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";

export default function UserPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    paymentsAPI.my({ status, page, per_page: 10 })
      .then(({ data }) => { setPayments(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Payments</h1>
        <p className="text-gray-500 text-sm mt-0.5">All your payment submissions and their verification status</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {["", "pending", "under_review", "verified", "rejected"].map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors
              ${status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"}`}>
            {s === "" ? "All" : s.replace("_", " ")}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {payments.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <div className="text-5xl mb-3">💳</div>
              <p className="font-semibold text-lg">No payments yet</p>
              <p className="text-sm mt-1">Make a booking and submit payment to see it here</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">Code</th>
                      <th className="table-header text-left">Property</th>
                      <th className="table-header text-left">Method</th>
                      <th className="table-header text-left">Amount</th>
                      <th className="table-header text-left">Date</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {payments.map(p => (
                      <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                        <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                        <td className="table-cell">
                          <p className="font-medium text-gray-800 truncate max-w-[150px]">{p.property_title}</p>
                          <p className="text-xs text-gray-400">{p.booking_code}</p>
                        </td>
                        <td className="table-cell capitalize">{p.method?.replace("_", " ")}</td>
                        <td className="table-cell font-bold text-primary-700">{formatETB(p.amount)}</td>
                        <td className="table-cell text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                        <td className="table-cell">
                          <div>
                            <span className={statusBadge(p.status)}>{p.status}</span>
                            {p.status === "pending" && (
                              <p className="text-xs text-amber-600 mt-0.5">⏳ Awaiting admin review</p>
                            )}
                            {p.status === "verified" && (
                              <p className="text-xs text-green-600 mt-0.5">✅ Booking confirmed</p>
                            )}
                            {p.status === "rejected" && (
                              <p className="text-xs text-red-600 mt-0.5">❌ Check details</p>
                            )}
                          </div>
                        </td>
                        <td className="table-cell text-right">
                          <button onClick={() => setSelected(p)}
                            className="flex items-center gap-1 text-primary-600 text-xs font-semibold hover:underline ml-auto">
                            <Eye size={13} /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900 text-lg">Payment Detail</h3>
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="space-y-3 bg-gray-50 rounded-xl p-4 text-sm mb-5">
              {[
                ["Payment Code",   selected.payment_code, "font-mono font-semibold"],
                ["Property",       selected.property_title, "font-medium"],
                ["Booking Code",   selected.booking_code, "font-mono text-xs"],
                ["Method",         selected.method?.replace("_", " "), "capitalize"],
                ["Amount",         formatETB(selected.amount), "font-bold text-primary-700 text-lg"],
                ["Transaction ID", selected.transaction_id, "font-mono text-xs break-all"],
                ["Submitted",      formatDate(selected.created_at), ""],
              ].map(([label, value, cls]) => (
                <div key={label} className="flex justify-between items-start gap-4">
                  <span className="text-gray-500 flex-shrink-0">{label}</span>
                  <span className={`text-right ${cls}`}>{value}</span>
                </div>
              ))}
              <div className="flex justify-between items-center pt-1 border-t border-gray-200">
                <span className="text-gray-500">Status</span>
                <span className={statusBadge(selected.status)}>{selected.status}</span>
              </div>
              {selected.rejection_reason && (
                <div className="bg-red-50 rounded-lg p-3 text-xs text-red-700 border border-red-100">
                  <strong>Rejection reason:</strong> {selected.rejection_reason}
                </div>
              )}
            </div>

            {/* Screenshot */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Payment Screenshot</p>
              <img src={buildImageUrl(selected.screenshot_url)} alt="Payment screenshot"
                className="w-full rounded-xl border-2 border-gray-200 max-h-72 object-contain bg-gray-50"
                onError={e => { e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable"; }} />
              <a href={buildImageUrl(selected.screenshot_url)} download
                className="mt-3 btn-secondary w-full justify-center text-sm">
                ⬇️ Download Screenshot
              </a>
            </div>

            <button onClick={() => setSelected(null)} className="btn-ghost w-full mt-3 text-sm">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
