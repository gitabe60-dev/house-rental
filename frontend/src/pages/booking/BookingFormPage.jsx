import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Calendar, MapPin, ArrowRight, AlertCircle,
  CheckCircle, Home, FileText, CreditCard,
  Camera, Info, Bed, Building2, User
} from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../utils/helpers";
import CameraCapture from "../../components/common/CameraCapture";
import toast from "react-hot-toast";

const ID_TYPES = [
  { value: "national_id",     label: "National ID Card", icon: "🪪", sides: 2, hint: "Both front and back required" },
  { value: "passport",        label: "Passport",          icon: "📘", sides: 1, hint: "Photo page (front only)" },
  { value: "driving_license", label: "Driving License",   icon: "🚗", sides: 2, hint: "Both front and back required" },
];

const ROOM_LABELS = {
  studio:"Studio", one_bedroom:"1 Bedroom", two_bedroom:"2 Bedroom",
  three_bedroom:"3 Bedroom", four_bedroom:"4 Bedroom",
  shared:"Shared Room", other:"Other",
};

export default function BookingFormPage() {
  const { state }        = useLocation();
  const navigate         = useNavigate();
  const [searchParams]   = useSearchParams();
  const isRestored       = searchParams.get("restore") === "1";

  // ── Restore from sessionStorage if redirected back after login/register ────
  const restored = (() => {
    if (isRestored) {
      try {
        const saved = sessionStorage.getItem("pending_booking");
        if (saved) {
          sessionStorage.removeItem("pending_booking");
          return JSON.parse(saved);
        }
      } catch {}
    }
    return null;
  })();

  const src = restored || state || {};
  const { property, checkIn, checkOut, guests, calc: initialCalc, roomId, room } = src;

  const [special,     setSpecial]    = useState("");
  const [loading,     setLoading]    = useState(false);
  const [priceCalc,   setPriceCalc]  = useState(initialCalc || null);
  const [calcLoading, setCalcLoading]= useState(false);

  // ID capture state
  const [idType,      setIdType]     = useState("national_id");
  const [idFrontFile, setIdFrontFile]= useState(null);
  const [idFrontPrev, setIdFrontPrev]= useState(null);
  const [idBackFile,  setIdBackFile] = useState(null);
  const [idBackPrev,  setIdBackPrev] = useState(null);
  const [idError,     setIdError]    = useState("");

  const selectedIDType = ID_TYPES.find(t => t.value === idType) || ID_TYPES[0];
  const needsBack      = selectedIDType.sides === 2;
  const idComplete     = idFrontFile && (!needsBack || idBackFile);

  // Price calculation
  useEffect(() => {
    if (!checkIn || !checkOut || !property) return;
    const diff = (new Date(checkOut) - new Date(checkIn)) / 86400000;
    if (diff < 30) return;
    if (initialCalc) return;
    setCalcLoading(true);
    bookingsAPI.calcPrice({ property_id: property.id, check_in: checkIn, check_out: checkOut })
      .then(({ data }) => {
        let c = data.data;
        if (room?.monthly_price) {
          const months   = c.number_of_months;
          const subtotal = room.monthly_price * months;
          const fee      = subtotal * 0.02;
          c = { ...c, monthly_price: room.monthly_price, subtotal, service_fee: fee, tax_amount: 0, total_amount: subtotal + fee };
        }
        setPriceCalc(c);
      }).catch(() => {}).finally(() => setCalcLoading(false));
  }, [checkIn, checkOut, property?.id]);

  // ── No data guard ─────────────────────────────────────────────────────────
  if (!property || !checkIn || !checkOut) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 max-w-sm">
          <div className="w-20 h-20 bg-primary-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
            <Building2 size={36} className="text-primary-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No Property Selected</h2>
          <p className="text-gray-500 text-sm mb-6">
            Please browse properties, select one, choose your dates, then click Book Now.
          </p>
          <Link to="/" className="btn-primary inline-flex items-center gap-2">
            <Home size={16} /> Browse Properties
          </Link>
        </div>
      </div>
    );
  }

  const diffDays  = Math.floor((new Date(checkOut) - new Date(checkIn)) / 86400000);
  const months    = Math.ceil(diffDays / 30);
  const dateError = diffDays < 30 ? `Minimum 1 month. You selected ${diffDays} days.` : "";

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIdError("");

    if (dateError) { toast.error(dateError); return; }

    if (!idFrontFile) {
      setIdError(`Please capture or upload the front of your ${selectedIDType.label}`);
      document.getElementById("id-capture-section")?.scrollIntoView({ behavior:"smooth", block:"center" });
      return;
    }
    if (needsBack && !idBackFile) {
      setIdError(`Please also capture the back side of your ${selectedIDType.label}`);
      document.getElementById("id-capture-section")?.scrollIntoView({ behavior:"smooth", block:"center" });
      return;
    }
    if (!priceCalc) {
      toast.error("Price not calculated yet. Please wait a moment.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await bookingsAPI.create({
        property_id:      property.id,
        check_in_date:    checkIn,
        check_out_date:   checkOut,
        number_of_guests: guests || 1,
        special_requests: special,
        room_id:          roomId || undefined,
      });
      const booking = data.data;

      // Upload national ID
      const fd = new FormData();
      fd.append("national_id", idFrontFile);
      if (idBackFile) fd.append("national_id_back", idBackFile);
      fd.append("id_type", idType);
      await bookingsAPI.uploadNationalID(booking.id, fd).catch(() => {});

      toast.success("✅ Booking created! Now choose your payment method.");
      navigate("/payment/new", {
        state: { booking: { ...booking, national_id_type: idType }, property, room, priceCalc },
      });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="page-container py-8">
        <div className="max-w-4xl mx-auto">

          {/* ── Welcome back banner (shown after registration) ── */}
          {isRestored && (
            <div className="mb-6 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl p-5 text-white flex items-center gap-4 shadow-lg">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center flex-shrink-0 text-2xl">🎉</div>
              <div>
                <p className="font-black text-lg">Account created! Welcome to RentEt.</p>
                <p className="text-green-100 text-sm mt-0.5">
                  Your selected property is ready. Just upload your ID below and you're set.
                </p>
              </div>
            </div>
          )}

          {/* ── Progress Steps ── */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center gap-0">
              {[
                { n:1, label:"Property & Dates", done:true  },
                { n:2, label:"Identity & Confirm", done:false, active:true },
                { n:3, label:"Payment",           done:false },
                { n:4, label:"Confirmed 🎉",       done:false },
              ].map(({ n, label, done, active }, i) => (
                <div key={n} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black transition-all ${
                      done   ? "bg-green-500 text-white ring-4 ring-green-100" :
                      active ? "bg-primary-600 text-white ring-4 ring-primary-100 scale-110" :
                               "bg-gray-200 text-gray-400"
                    }`}>
                      {done ? <CheckCircle size={18} /> : n}
                    </div>
                    <span className={`text-xs font-semibold mt-1.5 hidden sm:block text-center w-24 leading-tight ${
                      active ? "text-primary-700" : done ? "text-green-600" : "text-gray-400"
                    }`}>{label}</span>
                  </div>
                  {i < 3 && <div className={`w-12 sm:w-20 h-0.5 mx-1 sm:mx-2 mb-4 ${done ? "bg-green-400" : "bg-gray-200"}`} />}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

              {/* ════ LEFT COLUMN ════ */}
              <div className="lg:col-span-3 space-y-5">

                {/* Property Summary Card */}
                <div className="card overflow-hidden">
                  <div className="bg-gradient-to-r from-primary-700 to-primary-600 px-5 py-3">
                    <p className="text-white/80 text-xs font-bold uppercase tracking-wider">Your Selected Property</p>
                  </div>
                  <div className="flex gap-4 p-4">
                    <div className="relative flex-shrink-0">
                      <img
                        src={buildImageUrl(property.primary_image)}
                        alt={property.title}
                        className="w-28 h-24 object-cover rounded-xl"
                        onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200&q=70"; }}
                      />
                      {room && (
                        <div className="absolute -top-2 -right-2 w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center text-white text-xs">
                          <Bed size={13} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full capitalize">
                          {property.property_type}
                        </span>
                        {property.is_verified && (
                          <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle size={9} /> Verified
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-gray-900 text-sm leading-tight line-clamp-2">{property.title}</h3>
                      <div className="flex items-center gap-1 text-gray-400 text-xs mt-1">
                        <MapPin size={11} className="text-primary-500 flex-shrink-0" />
                        {property.city_name}
                        {property.address && ` · ${property.address}`}
                      </div>
                      {room && (
                        <div className="mt-1.5 flex items-center gap-1.5 bg-primary-50 rounded-lg px-2 py-1 w-fit">
                          <Bed size={11} className="text-primary-600" />
                          <span className="text-xs font-semibold text-primary-700">
                            Room {room.room_number} — {ROOM_LABELS[room.room_type] || room.room_type}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Rental Period */}
                <div className="card p-5">
                  <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Calendar size={16} className="text-primary-600" /> Rental Period
                  </h4>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[["📅 Check-in", checkIn], ["📅 Check-out", checkOut]].map(([label, date]) => (
                      <div key={label} className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center">
                        <p className="text-xs text-gray-400 mb-1">{label}</p>
                        <p className="font-bold text-gray-900 text-sm">
                          {new Date(date + "T00:00:00").toLocaleDateString("en-ET", { day:"numeric", month:"short", year:"numeric" })}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between bg-primary-50 rounded-xl px-4 py-2.5 text-sm">
                    <span className="text-gray-600">Duration</span>
                    <span className="font-bold text-primary-700">{months} month{months > 1 ? "s" : ""} · {diffDays} days</span>
                  </div>
                  {dateError && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
                      <AlertCircle size={14} className="flex-shrink-0" /> {dateError}
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="card p-5">
                  <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <CreditCard size={16} className="text-primary-600" /> Price Breakdown
                  </h4>
                  {calcLoading ? (
                    <div className="flex items-center gap-2 text-gray-400 text-sm py-3 justify-center">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
                      Calculating price…
                    </div>
                  ) : priceCalc ? (
                    <div className="space-y-2.5">
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>{formatETB(priceCalc.monthly_price)} × {priceCalc.number_of_months} month{priceCalc.number_of_months > 1 ? "s" : ""}</span>
                        <span>{formatETB(priceCalc.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-sm text-gray-600">
                        <span>Service fee (2%)</span>
                        <span>{formatETB(priceCalc.service_fee)}</span>
                      </div>
                      {priceCalc.tax_amount > 0 && (
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Tax</span>
                          <span>{formatETB(priceCalc.tax_amount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-black text-primary-700 text-xl border-t border-gray-200 pt-3 mt-1">
                        <span>Total</span>
                        <span>{formatETB(priceCalc.total_amount)}</span>
                      </div>
                      <p className="text-xs text-gray-400 text-center">You won't be charged until payment is verified</p>
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm text-center py-3">Price will appear here</p>
                  )}
                </div>

                {/* ══════════════════════════════════════════════════════
                    IDENTITY VERIFICATION SECTION
                ══════════════════════════════════════════════════════ */}
                <div id="id-capture-section" className="card overflow-hidden">
                  {/* Section header */}
                  <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-5 py-4 text-white">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                        <Camera size={20} className="text-white" />
                      </div>
                      <div>
                        <h4 className="font-black text-lg">Identity Verification</h4>
                        <p className="text-blue-100 text-xs mt-0.5">Required by Ethiopian rental law for all bookings</p>
                      </div>
                      <span className="ml-auto bg-red-500 text-white text-xs font-black px-2.5 py-1 rounded-full flex-shrink-0">Required</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-5">

                    {/* How to guide */}
                    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                      <p className="text-sm font-black text-blue-900 mb-3 flex items-center gap-2">
                        <Info size={15} className="text-blue-600" /> How to capture your ID
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {[
                          { step:"1", icon:"🌞", title:"Good Lighting", desc:"Place ID on a flat, well-lit surface. Avoid shadows." },
                          { step:"2", icon:"📐", title:"Fill the Frame",  desc:"Align the ID inside the white guide rectangle." },
                          { step:"3", icon:"✅", title:"Check Clarity",  desc:"Make sure text and photo are clearly readable." },
                        ].map(({ step, icon, title, desc }) => (
                          <div key={step} className="bg-white rounded-xl p-3 border border-blue-100 text-center">
                            <div className="text-2xl mb-1">{icon}</div>
                            <p className="text-xs font-bold text-blue-900">{title}</p>
                            <p className="text-xs text-blue-600 mt-0.5 leading-relaxed">{desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Document type selector */}
                    <div>
                      <p className="text-sm font-bold text-gray-800 mb-3">
                        Step 1: Choose your document type
                      </p>
                      <div className="grid grid-cols-3 gap-2.5">
                        {ID_TYPES.map(({ value, label, icon, hint }) => (
                          <button key={value} type="button"
                            onClick={() => { setIdType(value); setIdError(""); }}
                            className={`flex flex-col items-center gap-2 p-3.5 rounded-2xl border-2 transition-all text-center ${
                              idType === value
                                ? "border-blue-500 bg-blue-50 shadow-md shadow-blue-100"
                                : "border-gray-200 hover:border-blue-300 bg-white hover:bg-blue-50"
                            }`}>
                            <span className="text-3xl">{icon}</span>
                            <div>
                              <p className={`text-xs font-bold leading-tight ${idType === value ? "text-blue-800" : "text-gray-700"}`}>{label}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">{hint}</p>
                            </div>
                            {idType === value && (
                              <CheckCircle size={14} className="text-blue-600" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Sides needed banner */}
                    <div className={`flex items-center gap-3 rounded-xl p-3.5 text-sm font-semibold ${
                      needsBack
                        ? "bg-amber-50 border border-amber-200 text-amber-800"
                        : "bg-green-50 border border-green-200 text-green-800"
                    }`}>
                      <span className="text-xl flex-shrink-0">{needsBack ? "🔄" : "📄"}</span>
                      <div>
                        <p className="font-bold">{selectedIDType.label}: {needsBack ? "2 sides required" : "1 side required"}</p>
                        <p className="text-xs font-normal mt-0.5">{selectedIDType.hint}</p>
                      </div>
                    </div>

                    {/* Front side capture */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-black flex items-center justify-center flex-shrink-0">2</div>
                        <p className="text-sm font-bold text-gray-800">
                          {needsBack ? "Capture FRONT side" : "Capture your document"}
                          <span className="text-red-500 ml-1">*</span>
                        </p>
                        {idFrontFile && <CheckCircle size={16} className="text-green-500 ml-auto" />}
                      </div>
                      <CameraCapture
                        label={needsBack ? "Front Side — photo & name" : "Document — photo page"}
                        hint={idType === "passport" ? "Open to the photo page" : "Side showing your photo and name"}
                        required
                        value={idFrontFile}
                        preview={idFrontPrev}
                        onChange={(file, prev) => { setIdFrontFile(file); setIdFrontPrev(prev); setIdError(""); }}
                        onClear={() => { setIdFrontFile(null); setIdFrontPrev(null); }}
                      />
                    </div>

                    {/* Back side capture (not for passport) */}
                    {needsBack && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <div className={`w-7 h-7 rounded-full text-sm font-black flex items-center justify-center flex-shrink-0 ${
                            idFrontFile ? "bg-primary-600 text-white" : "bg-gray-200 text-gray-400"
                          }`}>3</div>
                          <p className="text-sm font-bold text-gray-800">
                            Capture BACK side
                            <span className="text-red-500 ml-1">*</span>
                          </p>
                          {idBackFile && <CheckCircle size={16} className="text-green-500 ml-auto" />}
                        </div>
                        {!idFrontFile ? (
                          <div className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center bg-gray-50">
                            <p className="text-sm text-gray-400">📷 Capture the front side first</p>
                          </div>
                        ) : (
                          <CameraCapture
                            label="Back Side — barcode & address"
                            hint="Flip the card over"
                            required
                            value={idBackFile}
                            preview={idBackPrev}
                            onChange={(file, prev) => { setIdBackFile(file); setIdBackPrev(prev); setIdError(""); }}
                            onClear={() => { setIdBackFile(null); setIdBackPrev(null); }}
                          />
                        )}
                      </div>
                    )}

                    {/* Validation error */}
                    {idError && (
                      <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                        <AlertCircle size={14} className="flex-shrink-0 text-red-500" />
                        {idError}
                      </div>
                    )}

                    {/* ID complete confirmation */}
                    {idComplete && (
                      <div className="flex items-center gap-3 bg-green-50 border-2 border-green-300 rounded-xl p-3.5 text-sm text-green-800 font-semibold">
                        <CheckCircle size={20} className="text-green-600 flex-shrink-0" />
                        <div>
                          <p className="font-bold">Identity document{needsBack ? "s" : ""} captured ✓</p>
                          <p className="text-xs font-normal text-green-600 mt-0.5">
                            {needsBack ? "Front and back sides captured." : "Document captured."} You can proceed.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Privacy note */}
                    <div className="flex items-start gap-2.5 bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-xs text-gray-600">
                      <FileText size={13} className="flex-shrink-0 mt-0.5 text-gray-400" />
                      <span>
                        Your document is <strong>encrypted</strong> and shown only to the property owner for identity verification.
                        It is never shared publicly or stored beyond the booking period.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Special requests */}
                <div className="card p-5">
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Special Requests <span className="text-gray-400 font-normal text-xs">(optional)</span>
                  </label>
                  <textarea className="input-field resize-none" rows={3}
                    placeholder="Any special requirements? e.g. parking, furniture, move-in date flexibility…"
                    value={special} onChange={e => setSpecial(e.target.value)} />
                </div>
              </div>

              {/* ════ RIGHT COLUMN — Sticky summary + submit ════ */}
              <div className="lg:col-span-2">
                <div className="card p-5 sticky top-6 space-y-4">

                  <h4 className="font-bold text-gray-900 text-lg">Booking Summary</h4>

                  {/* Property mini */}
                  <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                    <img
                      src={buildImageUrl(property.primary_image)}
                      alt={property.title}
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-xs truncate">{property.title}</p>
                      <p className="text-xs text-gray-500 truncate">{property.city_name}</p>
                      {room && <p className="text-xs text-primary-600 font-semibold">Room {room.room_number}</p>}
                    </div>
                  </div>

                  {/* Key facts */}
                  <div className="space-y-2 text-sm">
                    {[
                      ["📅 Check-in",   new Date(checkIn  + "T00:00:00").toLocaleDateString("en-ET", { day:"numeric", month:"short", year:"numeric" })],
                      ["📅 Check-out",  new Date(checkOut + "T00:00:00").toLocaleDateString("en-ET", { day:"numeric", month:"short", year:"numeric" })],
                      ["⏱️ Duration",   `${months} month${months > 1 ? "s" : ""}`],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between text-xs">
                        <span className="text-gray-500">{k}</span>
                        <span className="font-semibold text-gray-800">{v}</span>
                      </div>
                    ))}
                  </div>

                  {/* Total */}
                  {priceCalc && (
                    <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 text-center">
                      <p className="text-xs text-primary-600 font-semibold mb-0.5">Total Amount</p>
                      <p className="text-2xl font-black text-primary-700">{formatETB(priceCalc.total_amount)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Charged after payment verification</p>
                    </div>
                  )}

                  {/* Checklist */}
                  <div className="space-y-2">
                    {[
                      { label:"Dates selected",         ok: !dateError && diffDays >= 30 },
                      { label:"Front ID captured",       ok: !!idFrontFile },
                      { label:needsBack ? "Back ID captured" : "Document captured", ok: !needsBack || !!idBackFile },
                      { label:"Price calculated",        ok: !!priceCalc },
                    ].map(({ label, ok }) => (
                      <div key={label} className={`flex items-center gap-2 text-xs rounded-lg px-3 py-2 ${
                        ok ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-400"
                      }`}>
                        {ok
                          ? <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
                          : <div className="w-3 h-3 rounded-full border-2 border-gray-300 flex-shrink-0" />}
                        {label}
                      </div>
                    ))}
                  </div>

                  {/* Warning if not ready */}
                  {!idComplete && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-800">
                      <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                      <span>Scroll down to capture your ID document before proceeding.</span>
                    </div>
                  )}

                  {/* Submit */}
                  <button type="submit"
                    disabled={loading || !!dateError || diffDays < 30 || !idComplete || !priceCalc}
                    className="btn-primary w-full py-4 text-base font-black disabled:opacity-40 disabled:cursor-not-allowed">
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        Creating booking…
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Continue to Payment <ArrowRight size={18} />
                      </span>
                    )}
                  </button>

                  <Link to={`/properties/${property.id}`}
                    className="block text-center text-xs text-gray-400 hover:text-primary-600 transition-colors">
                    ← Change property or dates
                  </Link>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
