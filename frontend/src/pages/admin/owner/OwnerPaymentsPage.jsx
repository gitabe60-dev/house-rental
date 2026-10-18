import { useState, useEffect } from "react";
import { paymentsAPI } from "../../../api";
import { formatETB, formatDate, statusBadge, buildImageUrl } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import { Eye, X } from "lucide-react";

export default function OwnerPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("");
  const [page, setPage]         = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    paymentsAPI.owner({ status, page, per_page: 10 })
      .then(({ data }) => { setPayments(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  }, [status, page]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-500 text-sm mt-0.5">All payments received for your properties</p>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 flex-wrap">
        {["", "pending", "under_review", "verified", "rejected"].map(s => (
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
                    <th className="table-header text-left">Method</th>
                    <th className="table-header text-left">Amount</th>
                    <th className="table-header text-left">Date</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-right">Screenshot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payments.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs flex-shrink-0">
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
                      <td className="table-cell capitalize">{p.method?.replace("_", " ")}</td>
                      <td className="table-cell font-bold text-primary-700">{formatETB(p.amount)}</td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                      <td className="table-cell"><span className={statusBadge(p.status)}>{p.status}</span></td>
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
              {payments.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <p className="font-medium">No payments found</p>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Payment Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900 text-lg">Payment Detail</h3>
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="space-y-3 bg-gray-50 rounded-xl p-4 text-sm mb-5">
              <div className="flex justify-between"><span className="text-gray-500">Code</span><span className="font-mono font-semibold">{selected.payment_code}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Tenant</span><span className="font-medium">{selected.user_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Property</span><span className="font-medium truncate max-w-[180px]">{selected.property_title}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="capitalize">{selected.method?.replace("_", " ")}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Amount</span><span className="font-bold text-primary-700 text-lg">{formatETB(selected.amount)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Transaction ID</span><span className="font-mono text-xs bg-white px-2 py-0.5 rounded border">{selected.transaction_id}</span></div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Status</span>
                <span className={statusBadge(selected.status)}>{selected.status}</span>
              </div>
              {selected.rejection_reason && (
                <div className="bg-red-50 rounded-lg p-2 text-xs text-red-700">
                  <strong>Rejection reason:</strong> {selected.rejection_reason}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Payment Screenshot</p>
              <img src={buildImageUrl(selected.screenshot_url)} alt="Payment screenshot"
                className="w-full rounded-xl border-2 border-gray-200 max-h-72 object-contain bg-gray-50"
                onError={e => { e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable"; }} />
            </div>

            <button onClick={() => setSelected(null)} className="btn-secondary w-full mt-4">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
