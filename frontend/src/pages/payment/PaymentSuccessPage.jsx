import { useLocation, Link } from "react-router-dom";
import { CheckCircle, CalendarCheck, Home, Download, Clock } from "lucide-react";
import { formatETB, formatDate } from "../../utils/helpers";

export default function PaymentSuccessPage() {
  const { state } = useLocation();
  const { payment, booking, property, room } = state || {};

  const handlePrint = () => window.print();

  if (!payment || !booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No payment data found.</p>
          <Link to="/" className="btn-primary"><Home size={16} /> Go Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-10 p-4">
      <div className="max-w-md w-full space-y-4">

        {/* Success Card */}
        <div className="card p-8 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={42} className="text-green-500" />
          </div>
          <h1 className="text-2xl font-black text-gray-900 mb-2">Payment Submitted!</h1>
          <p className="text-gray-500 text-sm">
            Your payment is under review. We'll notify you once it's verified — usually within 24 hours.
          </p>
        </div>

        {/* Receipt */}
        <div className="card p-5" id="receipt">
          <h2 className="font-bold text-gray-800 mb-4 text-center">Payment Receipt</h2>
          <div className="space-y-3 text-sm">
            {[
              ["Payment Code",   payment.payment_code, "font-mono font-bold text-primary-700"],
              ["Booking Code",   booking.booking_code, "font-mono"],
              ["Property",       booking.property_title, "font-medium"],
              room && ["Room",   `Room ${room.room_number} (${room.room_type?.replace("_", " ")})`, ""],
              ["Method",         payment.method?.replace("_", " "), "capitalize"],
              ["Amount",         formatETB(payment.amount), "font-black text-primary-700 text-lg"],
              ["Transaction ID", payment.transaction_id, "font-mono text-xs break-all"],
              ["Submitted",      formatDate(payment.created_at), ""],
            ].filter(Boolean).map(([label, value, cls]) => (
              <div key={label} className="flex items-start justify-between gap-4">
                <span className="text-gray-500 flex-shrink-0">{label}</span>
                <span className={`text-right ${cls}`}>{value}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-gray-500">Status</span>
              <span className="flex items-center gap-1.5 bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1 rounded-full">
                <Clock size={11} /> Pending Verification
              </span>
            </div>
          </div>
        </div>

        {/* What happens next */}
        <div className="card p-5 bg-blue-50 border border-blue-200">
          <p className="font-bold text-blue-900 text-sm mb-3">⏳ What Happens Next?</p>
          <ol className="text-sm text-blue-800 space-y-2">
            <li className="flex items-start gap-2"><span className="font-bold text-blue-600 flex-shrink-0">1.</span> Admin reviews your payment screenshot</li>
            <li className="flex items-start gap-2"><span className="font-bold text-blue-600 flex-shrink-0">2.</span> You'll receive a notification on approval (within 24h)</li>
            <li className="flex items-start gap-2"><span className="font-bold text-blue-600 flex-shrink-0">3.</span> Your booking is confirmed automatically</li>
          </ol>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button onClick={handlePrint}
            className="btn-secondary w-full justify-center">
            <Download size={16} /> Download Receipt
          </button>
          <Link to="/dashboard/bookings" className="btn-primary w-full justify-center">
            <CalendarCheck size={16} /> View My Bookings
          </Link>
          <Link to="/" className="btn-ghost w-full justify-center text-gray-500">
            <Home size={14} /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
