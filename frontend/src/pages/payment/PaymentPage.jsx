import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  CheckCircle, AlertCircle, Upload, ArrowLeft,
  Home, ArrowRight, X
} from "lucide-react";
import { formatETB, getErrorMsg } from "../../utils/helpers";
import { validateTransactionId, validateEthiopianPhone } from "../../utils/validators";
import toast from "react-hot-toast";

// All Ethiopian payment methods
const PAYMENT_METHODS = [
  {
    id: "telebirr",
    name: "Telebirr",
    emoji: "🟣",
    color: "border-purple-400 bg-purple-50 hover:bg-purple-100",
    selected: "border-purple-500 bg-purple-100 ring-2 ring-purple-400",
    desc: "Ethio Telecom mobile wallet",
    number: "*127*0#",
    hint: "Send to: 0911 000 000 — Account: RentEt",
  },
  {
    id: "cbe_birr",
    name: "CBE Birr",
    emoji: "🟢",
    color: "border-green-400 bg-green-50 hover:bg-green-100",
    selected: "border-green-500 bg-green-100 ring-2 ring-green-400",
    desc: "Commercial Bank of Ethiopia",
    number: "CBE Mobile",
    hint: "Account: 1000-XXXX-XXX — Name: RentEt",
  },
  {
    id: "awash_birr",
    name: "Awash Birr",
    emoji: "🔵",
    color: "border-blue-400 bg-blue-50 hover:bg-blue-100",
    selected: "border-blue-500 bg-blue-100 ring-2 ring-blue-400",
    desc: "Awash Bank mobile wallet",
    number: "*918*0#",
    hint: "Account: 01234567890 — Name: RentEt",
  },
  {
    id: "dashen_birr",
    name: "Dashen Birr",
    emoji: "🔴",
    color: "border-red-400 bg-red-50 hover:bg-red-100",
    selected: "border-red-500 bg-red-100 ring-2 ring-red-400",
    desc: "Dashen Bank mobile wallet",
    number: "*980*0#",
    hint: "Account: 0123456789 — Name: RentEt",
  },
  {
    id: "bank_transfer",
    name: "Bank Transfer",
    emoji: "🏦",
    color: "border-gray-400 bg-gray-50 hover:bg-gray-100",
    selected: "border-gray-500 bg-gray-100 ring-2 ring-gray-400",
    desc: "Direct bank wire transfer",
    number: "CBE: 1000123456789",
    hint: "Bank: Commercial Bank of Ethiopia — Account: 1000123456789 — RentEt",
  },
  {
    id: "chapa",
    name: "Chapa",
    emoji: "⚡",
    color: "border-yellow-400 bg-yellow-50 hover:bg-yellow-100",
    selected: "border-yellow-500 bg-yellow-100 ring-2 ring-yellow-400",
    desc: "Chapa payment gateway",
    number: "Chapa App",
    hint: "Pay via Chapa app using the booking code",
  },
  {
    id: "cash",
    name: "Cash",
    emoji: "💵",
    color: "border-emerald-400 bg-emerald-50 hover:bg-emerald-100",
    selected: "border-emerald-500 bg-emerald-100 ring-2 ring-emerald-400",
    desc: "Pay directly to landlord",
    number: "Hand delivery",
    hint: "Contact the landlord to arrange cash payment",
  },
];

export default function PaymentPage() {
  const { state }   = useLocation();
  const navigate    = useNavigate();
  const { booking, property, room, priceCalc } = state || {};

  const [step, setStep]           = useState(1); // 1=select method  2=fill details
  const [method, setMethod]       = useState(null);
  const [form, setForm]           = useState({
    transaction_id: "",
    payer_name:     "",
    payer_phone:    "",
    payment_date:   new Date().toISOString().split("T")[0],
    notes:          "",
  });
  const [screenshot, setScreenshot] = useState(null);
  const [preview, setPreview]       = useState(null);
  const [loading, setLoading]       = useState(false);

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-6xl mb-4">💳</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Booking Found</h2>
          <p className="text-gray-500 mb-5">Please create a booking first.</p>
          <Link to="/" className="btn-primary"><Home size={16} /> Go Home</Link>
        </div>
      </div>
    );
  }

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image file"); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("File too large. Max 10MB"); return; }
    setScreenshot(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    handleFile({ target: { files: e.dataTransfer.files } });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!screenshot)              { toast.error("Payment screenshot is required"); return; }
    if (!form.transaction_id.trim()) {
      toast.error("Transaction ID / Reference number is required");
      return;
    }
    const txnErr = validateTransactionId(form.transaction_id);
    if (txnErr) { toast.error(txnErr); return; }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("booking_id",     booking.id);
      fd.append("method",         method.id);
      fd.append("transaction_id", form.transaction_id.trim());
      fd.append("payer_name",     form.payer_name);
      fd.append("payer_phone",    form.payer_phone);
      fd.append("payment_date",   form.payment_date);
      fd.append("notes",          form.notes);
      fd.append("screenshot",     screenshot);

      // Use raw fetch so axios interceptor doesn't interfere with multipart
      const token = localStorage.getItem("access_token");
      const res   = await fetch("/api/v1/payments", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Payment submission failed");
      }

      toast.success("✅ Payment submitted! Awaiting verification.");
      navigate("/payment/success", {
        state: { payment: data.data, booking, property, room },
        replace: true,
      });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = priceCalc?.total_amount || booking?.total_amount || 0;

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="page-container">
        <div className="max-w-2xl mx-auto">

          {/* Steps */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {["Review", "Pay", "Confirmed"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i + 1 < step ? "bg-green-500 text-white" :
                  i + 1 === step ? "bg-primary-600 text-white ring-4 ring-primary-100" :
                  "bg-gray-200 text-gray-400"
                }`}>
                  {i + 1 < step ? "✓" : i + 1}
                </div>
                <span className={`text-sm font-medium hidden sm:block ${i + 1 === step ? "text-primary-700" : "text-gray-400"}`}>{s}</span>
                {i < 2 && <div className={`w-10 h-0.5 mx-1 ${i + 1 < step ? "bg-green-400" : "bg-gray-200"}`} />}
              </div>
            ))}
          </div>

          {/* Booking summary */}
          <div className="card p-4 mb-6 flex items-center justify-between gap-4 bg-gradient-to-r from-primary-50 to-white border border-primary-100">
            <div>
              <p className="text-xs text-gray-500 font-semibold uppercase">Booking</p>
              <p className="font-bold text-gray-900">{booking.booking_code}</p>
              <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[200px]">
                {booking.property_title}
                {room && ` · Room ${room.room_number}`}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-gray-500 font-semibold uppercase">Total Due</p>
              <p className="text-2xl font-black text-primary-700">{formatETB(totalAmount)}</p>
              <p className="text-xs text-gray-400">ETB</p>
            </div>
          </div>

          {/* ── STEP 1: Select Payment Method ── */}
          {step === 1 && (
            <div className="card p-6">
              <h2 className="font-bold text-gray-900 text-xl mb-1">Select Payment Method</h2>
              <p className="text-gray-500 text-sm mb-6">Choose your preferred Ethiopian payment method</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_METHODS.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      method?.id === m.id ? m.selected : m.color
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{m.emoji}</span>
                        <div>
                          <p className="font-bold text-gray-900">{m.name}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{m.desc}</p>
                        </div>
                      </div>
                      {method?.id === m.id && (
                        <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <CheckCircle size={14} className="text-white" />
                        </div>
                      )}
                    </div>
                    <div className="mt-2 text-xs text-gray-500 bg-white/60 px-2 py-1 rounded-lg">
                      {m.number}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => setStep(2)}
                disabled={!method}
                className="btn-primary w-full py-3 mt-6 text-base disabled:opacity-40"
              >
                Continue with {method?.name || "..."} <ArrowRight size={18} />
              </button>
            </div>
          )}

          {/* ── STEP 2: Payment Details ── */}
          {step === 2 && method && (
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Method header */}
              <div className={`card p-4 flex items-center gap-3 border-2 ${method.selected}`}>
                <span className="text-3xl">{method.emoji}</span>
                <div className="flex-1">
                  <p className="font-bold text-gray-900">{method.name}</p>
                  <p className="text-xs text-gray-600">{method.desc}</p>
                </div>
                <button type="button" onClick={() => setStep(1)}
                  className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                  <ArrowLeft size={12} /> Change
                </button>
              </div>

              {/* Payment instructions */}
              <div className="card p-5 bg-blue-50 border border-blue-200">
                <p className="font-bold text-blue-900 text-sm mb-2">📱 How to Pay</p>
                <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                  <li>Transfer <strong>{formatETB(totalAmount)}</strong> using <strong>{method.name}</strong></li>
                  <li className="text-blue-700">{method.hint}</li>
                  <li>Take a clear screenshot of the confirmation</li>
                  <li>Enter the Transaction ID / Reference number below</li>
                </ol>
              </div>

              {/* Transaction ID */}
              <div className="card p-5 space-y-4">
                <h3 className="font-bold text-gray-800">Payment Details</h3>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Transaction ID / Reference <span className="text-red-500">*</span>
                  </label>
                  <input
                    className="input-field font-mono text-sm"
                    placeholder="e.g. TXN-1234567890"
                    value={form.transaction_id}
                    onChange={e => setForm(f => ({ ...f, transaction_id: e.target.value }))}
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1">Found in your SMS confirmation or payment app</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Sender Name</label>
                    <input className="input-field" placeholder="Your full name"
                      value={form.payer_name}
                      onChange={e => setForm(f => ({ ...f, payer_name: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Sender Phone</label>
                    <input className="input-field" placeholder="+251 9XX XXX XXX"
                      value={form.payer_phone}
                      onChange={e => setForm(f => ({ ...f, payer_phone: e.target.value }))} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Payment Date</label>
                  <input type="date" className="input-field"
                    max={new Date().toISOString().split("T")[0]}
                    value={form.payment_date}
                    onChange={e => setForm(f => ({ ...f, payment_date: e.target.value }))} />
                </div>
              </div>

              {/* Screenshot Upload */}
              <div className="card p-5">
                <h3 className="font-bold text-gray-800 mb-3">
                  Upload Screenshot <span className="text-red-500">*</span>
                </h3>

                <div
                  onDrop={handleDrop}
                  onDragOver={e => e.preventDefault()}
                  onClick={() => !preview && document.getElementById("ss-input").click()}
                  className={`border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                    preview
                      ? "border-green-400 bg-green-50 p-3"
                      : "border-gray-300 hover:border-primary-400 hover:bg-primary-50 p-8 text-center"
                  }`}
                >
                  {preview ? (
                    <div className="relative">
                      <img src={preview} alt="Screenshot"
                        className="w-full max-h-56 object-contain rounded-xl" />
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); setScreenshot(null); setPreview(null); }}
                        className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                      >
                        <X size={14} />
                      </button>
                      <p className="text-xs text-green-700 font-semibold mt-2 flex items-center justify-center gap-1">
                        <CheckCircle size={13} /> Screenshot attached — {screenshot?.name}
                      </p>
                    </div>
                  ) : (
                    <>
                      <Upload size={32} className="mx-auto mb-2 text-gray-300" />
                      <p className="font-semibold text-gray-700">Click or drag screenshot here</p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP — max 10MB</p>
                    </>
                  )}
                  <input id="ss-input" type="file" accept="image/*" className="hidden"
                    onChange={handleFile} />
                </div>
              </div>

              {/* Notes */}
              <div className="card p-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes (optional)</label>
                <textarea className="input-field resize-none text-sm" rows={2}
                  placeholder="Any extra info for the admin..."
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>

              {/* Security notice */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-2 text-xs text-amber-800">
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Important:</strong> Payment screenshots are verified manually by our admin team.
                  Submitting fake or edited screenshots will result in account suspension and legal action.
                </span>
              </div>

              {/* Submit */}
              <button type="submit" disabled={loading || !screenshot || !form.transaction_id.trim()}
                className="btn-primary w-full py-4 text-base disabled:opacity-40">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Submitting Payment...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <CheckCircle size={18} /> Submit Payment
                  </span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
