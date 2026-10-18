import { useLocation, Link } from "react-router-dom";
import { CheckCircle, Download, Home, CalendarCheck } from "lucide-react";
import { formatETB, formatDate } from "../../utils/helpers";

export default function PaymentSuccessPage() {
  const { state } = useLocation();
  const { payment, booking } = state || {};

  const handlePrint = () => window.print();

  return (
    <div className="page-container py-16">
      <div className="max-w-md mx-auto">

        {/* Success Card */}
        <div className="card p-8 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={40} className="text-green-600" />
          </div>

          <h1 className="text-2xl font-black text-gray-900 mb-2">Payment Submitted!</h1>
          <p className="text-gray-500 text-sm mb-6">
            Your payment is under review. You will be notified once it's verified by our admin team.
          </p>

          {/* Summary */}
          <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-3 text-sm mb-6" id="payment-receipt">
            <h3 className="font-bold text-gray-800 text-center mb-3">Payment Receipt</h3>
            {payment && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-500">Payment Code</span>
                  <span className="font-mono font-semibold text-primary-700">{payment.payment_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Method</span>
                  <span className="capitalize font-medium">{payment.method?.replace("_", " ")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-bold text-primary-700 text-lg">{formatETB(payment.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Transaction ID</span>
                  <span className="font-mono text-xs break-all text-right max-w-[160px]">{payment.transaction_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className="badge badge-yellow">⏳ Pending Review</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Submitted</span>
                  <span>{formatDate(payment.created_at)}</span>
                </div>
              </>
            )}
            {booking && (
              <>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Booking Code</span>
                    <span className="font-mono font-semibold">{booking.booking_code}</span>
                  </div>
                  <div className="flex justify-between mt-2">
                    <span className="text-gray-500">Property</span>
                    <span className="font-medium truncate max-w-[180px] text-right">{booking.property_title}</span>
                  </div>
                  <div className="flex justify-between mt-2">
                    <span className="text-gray-500">Dates</span>
                    <span>{booking.check_in_date} → {booking.check_out_date}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* What's Next */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-700 text-left mb-6">
            <p className="font-semibold mb-1">What happens next?</p>
            <ol className="space-y-1 list-decimal list-inside">
              <li>Admin reviews your payment screenshot</li>
              <li>You receive a notification once verified (usually within 24h)</li>
              <li>Your booking is confirmed automatically</li>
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
            <Link to="/" className="btn-ghost w-full justify-center text-sm text-gray-500">
              <Home size={14} /> Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
