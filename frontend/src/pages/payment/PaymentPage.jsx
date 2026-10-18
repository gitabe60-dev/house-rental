import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Upload, CheckCircle, AlertCircle, Download, ArrowLeft, ArrowRight } from "lucide-react";
import { paymentsAPI } from "../../api";
import { formatETB, getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";

// All Ethiopian payment methods with full details
const PAYMENT_METHODS = [
  { id: "telebirr",      name: "Telebirr",       emoji: "🟣", color: "border-purple-400 bg-purple-50", badge: "bg-purple-600", desc: "Ethio Telecom mobile wallet",    account: "Telebirr: 0911 000 000" },
  { id: "cbe_birr",     name: "CBE Birr",        emoji: "🟢", color: "border-green-400 bg-green-50",   badge: "bg-green-600",   desc: "Commercial Bank of Ethiopia",    account: "CBE: 1000123456789" },
  { id: "awash_birr",   name: "Awash Birr",      emoji: "🔵", color: "border-blue-400 bg-blue-50",     badge: "bg-blue-600",    desc: "Awash Bank mobile wallet",       account: "Awash: 0912 000 000" },
  { id: "dashen_birr",  name: "Dashen Birr",     emoji: "🔴", color: "border-red-400 bg-red-50",       badge: "bg-red-600",     desc: "Dashen Bank mobile wallet",      account: "Dashen: 0913 000 000" },
  { id: "bank_transfer",name: "Bank Transfer",   emoji: "🏦", color: "border-gray-400 bg-gray-50",     badge: "bg-gray-600",    desc: "Direct bank wire transfer",      account: "Account: 1234567890" },
  { id: "chapa",        name: "Chapa",           emoji: "⚡", color: "border-yellow-400 bg-yellow-50", badge: "bg-yellow-600",  desc: "Chapa payment gateway",          account: "Pay via Chapa app" },
  { id: "cash",         name: "Cash",            emoji: "💵", color: "border-emerald-400 bg-emerald-50",badge:"bg-emerald-600", desc: "Pay directly to landlord",       account: "Contact owner to arrange" },
];

export default function PaymentPage() {
  const { state }   = useLocation();
  const navigate    = useNavigate();
  const { booking } = state || {};

  const [step, setStep]             = useState(1);
  const [selectedMethod, setSel]    = useState(null);
  const [form, setForm]             = useState({ transaction_id: "", payer_name: "", payer_phone: "", payment_date: "", notes: "" });
  const [screenshot, setScreenshot] = useState(null);
  const [preview, setPreview]       = useState(null);
  const [loading, setLoading]       = useState(false);

  if (!booking) return (
    <div className="page-container py-20 text-center">
      <div className="text-5xl mb-3">💳</div>
      <p className="text-gray-500 font-medium">No booking data found.</p>
      <Link to="/" className="btn-primary mt-4 inline-flex">Go Home</Link>
    </div>
  );

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file (PNG, JPG, WEBP)"); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("File too large. Maximum 10MB"); return; }
    setScreenshot(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!screenshot) { toast.error("Payment screenshot is required"); return; }
    if (!form.transaction_id.trim()) { toast.error("Transaction ID / Reference number is required"); return; }

    const fd = new FormData();
    fd.append("booking_id",     booking.id);
    fd.append("method",         selectedMethod.id);
    fd.append("transaction_id", form.transaction_id);
    fd.append("payer_name",     form.payer_name);
    fd.append("payer_phone",    form.payer_phone);
    fd.append("payment_date",   form.payment_date);
    fd.append("notes",          form.notes);
    fd.append("screenshot",     screenshot);

    setLoading(true);
    try {
      const { data } = await paymentsAPI.submit(fd);
      toast.success("Payment submitted! Awaiting admin verification.");
      navigate("/payment/success", { state: { payment: data.data, booking } });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setLoading(false);
    }
  };

  // Progress Steps
  const steps = ["Select Method", "Pay & Upload", "Done"];

  return (
    <div className="page-container py-10">
      <div className="max-w-xl mx-auto">

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i + 1 < step ? "bg-green-500 text-white" :
                  i + 1 === step ? "bg-primary-600 text-white ring-4 ring-primary-100" :
                  "bg-gray-200 text-gray-400"}`}>
                  {i + 1 < step ? "✓" : i + 1}
                </div>
                <span className={`text-xs mt-1 font-medium hidden sm:block ${i + 1 === step ? "text-primary-700" : "text-gray-400"}`}>{label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`w-12 h-0.5 mb-4 ${i + 1 < step ? "bg-green-400" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>

        {/* Booking Summary */}
        <div className="card p-4 mb-6 flex items-center justify-between bg-gray-50 border border-gray-200">
          <div>
            <p className="text-xs text-gray-500 font-medium">BOOKING</p>
            <p className="font-bold text-gray-800">{booking.booking_code}</p>
            <p className="text-xs text-gray-500 truncate max-w-[200px]">{booking.property_title}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 font-medium">TOTAL DUE</p>
            <p className="text-2xl font-black text-primary-700">{formatETB(booking.total_amount)}</p>
            <p className="text-xs text-gray-400">{booking.currency || "ETB"}</p>
          </div>
        </div>

        {/* ─── STEP 1: Select Method ─── */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Choose Payment Method</h2>
              <p className="text-gray-500 text-sm mt-1">Select your preferred Ethiopian payment method</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_METHODS.map(m => (
                <button key={m.id} type="button"
                  onClick={() => setSel(m)}
                  className={`p-4 rounded-2xl border-2 text-left transition-all hover:shadow-md ${
                    selectedMethod?.id === m.id
                      ? m.color + " shadow-md scale-[1.02]"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{m.emoji}</span>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{m.name}</p>
                      <p className="text-xs text-gray-500">{m.desc}</p>
                    </div>
                    {selectedMethod?.id === m.id && (
                      <span className="ml-auto w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-[10px] font-bold">✓</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 bg-white/60 px-2 py-1 rounded-lg">{m.account}</p>
                </button>
              ))}
            </div>

            <button disabled={!selectedMethod} onClick={() => setStep(2)}
              className="btn-primary w-full py-3 mt-2 disabled:opacity-40">
              Continue with {selectedMethod?.name || "..."} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* ─── STEP 2: Payment Form ─── */}
        {step === 2 && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setStep(1)}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
                <ArrowLeft size={16} /> Change method
              </button>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{selectedMethod.emoji}</span>
                <span className="font-bold text-gray-800">{selectedMethod.name}</span>
              </div>
            </div>

            {/* Payment Instructions */}
            <div className="bg-primary-50 border border-primary-200 rounded-2xl p-4">
              <h3 className="font-bold text-primary-900 text-sm mb-2">📱 Payment Instructions</h3>
              <ol className="text-sm text-primary-800 space-y-1.5 list-decimal list-inside">
                <li>Transfer <strong>{formatETB(booking.total_amount)}</strong> to: <strong>{selectedMethod.account}</strong></li>
                <li>Take a clear screenshot of your transaction confirmation</li>
                <li>Copy the Transaction ID / Reference number</li>
                <li>Fill in the form below and upload the screenshot</li>
              </ol>
            </div>

            {/* Transaction ID */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Transaction ID / Reference Number <span className="text-red-500">*</span>
              </label>
              <input className="input-field font-mono" placeholder="e.g. TXN123456789"
                value={form.transaction_id}
                onChange={e => setForm({ ...form, transaction_id: e.target.value })}
                required />
              <p className="text-xs text-gray-400 mt-1">Found in your payment confirmation SMS or app</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Sender Full Name</label>
                <input className="input-field" placeholder="Name as shown in transfer"
                  value={form.payer_name}
                  onChange={e => setForm({ ...form, payer_name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Sender Phone</label>
                <input className="input-field" placeholder="+251 9XX XXX XXX"
                  value={form.payer_phone}
                  onChange={e => setForm({ ...form, payer_phone: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Payment Date</label>
              <input type="date" className="input-field"
                max={new Date().toISOString().split("T")[0]}
                value={form.payment_date}
                onChange={e => setForm({ ...form, payment_date: e.target.value })} />
            </div>

            {/* Screenshot Upload */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Payment Screenshot <span className="text-red-500">*</span>
              </label>
              <div
                onClick={() => document.getElementById("screenshot-upload").click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  preview
                    ? "border-green-400 bg-green-50"
                    : "border-gray-300 hover:border-primary-400 hover:bg-primary-50"
                }`}>
                {preview ? (
                  <div>
                    <img src={preview} alt="Screenshot" className="max-h-48 mx-auto rounded-xl mb-3 object-contain" />
                    <p className="text-sm text-green-700 font-semibold flex items-center justify-center gap-1.5">
                      <CheckCircle size={16} /> Screenshot ready — click to change
                    </p>
                    <p className="text-xs text-green-600 mt-0.5">{screenshot?.name}</p>
                  </div>
                ) : (
                  <div className="text-gray-400">
                    <Upload size={32} className="mx-auto mb-2 text-gray-300" />
                    <p className="font-semibold text-sm">Click to upload payment screenshot</p>
                    <p className="text-xs mt-1">PNG, JPG, WEBP — Max 10MB</p>
                  </div>
                )}
                <input id="screenshot-upload" type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Additional Notes (optional)</label>
              <textarea className="input-field resize-none" rows={2}
                placeholder="Any extra info for the admin..."
                value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>

            {/* Security Notice */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-800">
              <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
              <span>
                <strong>Security Notice:</strong> Payment screenshots are manually reviewed by our admin team.
                Submitting fake or edited screenshots will result in permanent account suspension.
              </span>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading
                ? <span className="flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Submitting Payment...
                  </span>
                : <span className="flex items-center gap-2">
                    <CheckCircle size={18} /> Submit Payment
                  </span>
              }
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
