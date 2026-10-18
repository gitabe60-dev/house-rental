import { useState, useEffect } from "react";
import { CheckCircle, XCircle, Flag, Eye, X } from "lucide-react";
import { paymentsAPI } from "../../../api";
import { formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import toast from "react-hot-toast";

export default function SubPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [meta, setMeta]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [status, setStatus]     = useState("pending");
  const [page, setPage]         = useState(1);
  const [selected, setSelected] = useState(null);
  const [remarks, setRemarks]   = useState("");
  const [verifying, setVerifying] = useState(false);

  const load = () => {
    setLoading(true);
    paymentsAPI.adminList({ status, page, per_page: 10 })
      .then(({ data }) => { setPayments(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, page]);

  const verify = async (action) => {
    setVerifying(true);
    try {
      await paymentsAPI.verify(selected.id, { action, remarks });
      toast.success(`Payment ${action}`);
      setSelected(null); setRemarks(""); load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setVerifying(false); }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
      <p className="text-gray-500 text-sm">Verify payment screenshots for bookings in your city</p>

      <div className="flex gap-2 flex-wrap">
        {["pending", "under_review", "verified", "rejected"].map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors ${status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"}`}>
            {s.replace("_", " ")}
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
                    <th className="table-header text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payments.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="table-cell font-mono text-xs text-primary-600">{p.payment_code}</td>
                      <td className="table-cell">
                        <p className="font-medium text-gray-800">{p.user_name}</p>
                        <p className="text-xs text-gray-400">{p.user_email}</p>
                      </td>
                      <td className="table-cell">
                        <p className="truncate max-w-[120px]">{p.property_title}</p>
                      </td>
                      <td className="table-cell capitalize">{p.method?.replace("_", " ")}</td>
                      <td className="table-cell font-semibold text-primary-700">{formatETB(p.amount)}</td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                      <td className="table-cell"><span className={statusBadge(p.status)}>{p.status}</span></td>
                      <td className="table-cell text-right">
                        <button onClick={() => { setSelected(p); setRemarks(""); }}
                          className="flex items-center gap-1 text-primary-600 text-xs font-semibold hover:underline ml-auto">
                          <Eye size={13} /> Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {payments.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <p className="font-medium">No payments with status "{status}"</p>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Review Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900 text-lg">Review Payment</h3>
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>

            <div className="space-y-3 mb-5 bg-gray-50 rounded-xl p-4 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Payment Code</span><span className="font-mono font-semibold">{selected.payment_code}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Tenant</span><span className="font-medium">{selected.user_name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Property</span><span className="font-medium truncate max-w-[200px]">{selected.property_title}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="capitalize">{selected.method?.replace("_", " ")}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Amount</span><span className="font-bold text-primary-700 text-base">{formatETB(selected.amount)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Transaction ID</span><span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{selected.transaction_id}</span></div>
            </div>

            <div className="mb-5">
              <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Payment Screenshot</p>
              <img src={buildImageUrl(selected.screenshot_url)} alt="Payment screenshot"
                className="w-full rounded-xl border-2 border-gray-200 max-h-64 object-contain bg-gray-50"
                onError={e => { e.target.src = "https://via.placeholder.com/400x200?text=Screenshot+unavailable"; }} />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Remarks</label>
              <textarea className="input-field resize-none" rows={2}
                placeholder="Add notes (required for rejection)..."
                value={remarks} onChange={e => setRemarks(e.target.value)} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => verify("approved")} disabled={verifying}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-green-600 text-white rounded-xl font-semibold text-sm hover:bg-green-700 disabled:opacity-50">
                <CheckCircle size={15} /> Approve
              </button>
              <button onClick={() => verify("flagged")} disabled={verifying}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-amber-500 text-white rounded-xl font-semibold text-sm hover:bg-amber-600 disabled:opacity-50">
                <Flag size={15} /> Flag
              </button>
              <button onClick={() => verify("rejected")} disabled={verifying}
                className="flex items-center justify-center gap-1.5 py-2.5 bg-red-600 text-white rounded-xl font-semibold text-sm hover:bg-red-700 disabled:opacity-50">
                <XCircle size={15} /> Reject
              </button>
            </div>
            <button onClick={() => setSelected(null)} className="btn-ghost w-full mt-2 text-sm">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
