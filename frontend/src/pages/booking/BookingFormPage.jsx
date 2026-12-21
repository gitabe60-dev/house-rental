import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Calendar, MapPin, ArrowRight, AlertCircle,
  CheckCircle, Home, FileText, CreditCard, Camera, Info
} from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../utils/helpers";
import CameraCapture from "../../components/common/CameraCapture";
import toast from "react-hot-toast";

const ID_TYPES = [
  { value: "national_id",     label: "National ID Card", icon: "🪪" },
  { value: "passport",        label: "Passport",          icon: "📘" },
  { value: "driving_license", label: "Driving License",   icon: "🚗" },
];

const ROOM_LABELS = {
  studio:"Studio", one_bedroom:"1 Bedroom", two_bedroom:"2 Bedroom",
  three_bedroom:"3 Bedroom", four_bedroom:"4 Bedroom",
  shared:"Shared Room", other:"Other",
};

export default function BookingFormPage() {
  const { state }  = useLocation();
  const navigate   = useNavigate();
  const [searchParams] = useSearchParams();

  // Restore from sessionStorage if redirected back after login
  const restored = (() => {
    if (searchParams.get("restore") === "1") {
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

  const [special,    setSpecial]    = useState("");
  const [loading,    setLoading]    = useState(false);
  const [priceCalc,  setPriceCalc]  = useState(initialCalc || null);
  const [calcLoading,setCalcLoading]= useState(false);

  // ── National ID state (front required, back optional) ──────────────────────
  const [idType,       setIdType]       = useState("national_id");
  const [idFrontFile,  setIdFrontFile]  = useState(null);
  const [idFrontPrev,  setIdFrontPrev]  = useState(null);
  const [idBackFile,   setIdBackFile]   = useState(null);
  const [idBackPrev,   setIdBackPrev]   = useState(null);
  const [idError,      setIdError]      = useState("");

  // Passport needs only 1 side; national_id & driving_license need both
  const needsBack = idType !== "passport";

  // Validation state
  const [touched,    setTouched]    = useState({});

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

  if (!property || !checkIn || !checkOut) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Booking Data</h2>
          <p className="text-gray-500 mb-5">Please select a property and dates first.</p>
          <Link to="/" className="btn-primary"><Home size={16} /> Browse Properties</Link>
        </div>
      </div>
    );
  }

  const diffDays = Math.floor((new Date(checkOut) - new Date(checkIn)) / 86400000);
  const months   = Math.ceil(diffDays / 30);
  const dateError = diffDays < 30 ? `Minimum rental is 1 month. Selected: ${diffDays} days` : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ id: true });
    setIdError("");

    if (dateError) { toast.error(dateError); return; }
    if (!idFrontFile) {
      setIdError("Front side of your ID document is required");
      return;
    }
    if (needsBack && !idBackFile) {
      setIdError(`Back side is required for ${ID_TYPES.find(t=>t.value===idType)?.label}`);
      return;
    }

    setLoading(true);
    try {
      // 1. Create booking
      const { data } = await bookingsAPI.create({
        property_id:      property.id,
        check_in_date:    checkIn,
        check_out_date:   checkOut,
        number_of_guests: guests || 1,
        special_requests: special,
        room_id:          roomId || undefined,
      });
      const booking = data.data;

      // 2. Upload national ID (front + back)
      const fd = new FormData();
      fd.append("national_id",      idFrontFile);
      fd.append("national_id_back", idBackFile || new Blob([], { type: "image/jpeg" }), idBackFile ? idBackFile.name : "");
      fd.append("id_type", idType);
      // Only send back if we actually have it
      const fd2 = new FormData();
      fd2.append("national_id", idFrontFile);
      if (idBackFile) fd2.append("national_id_back", idBackFile);
      fd2.append("id_type", idType);
      await bookingsAPI.uploadNationalID(booking.id, fd2).catch(() => {});

      toast.success("✅ Booking created! Proceed to payment.");
      navigate("/payment/new", {
        state: { booking: { ...booking, national_id_type: idType }, property, room, priceCalc },
      });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-10">
      <div className="page-container">
        <div className="max-w-3xl mx-auto">

          {/* Steps */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {["Review & ID", "Payment", "Confirmed"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  i === 0 ? "bg-primary-600 text-white ring-4 ring-primary-100" : "bg-gray-200 text-gray-400"
                }`}>{i + 1}</div>
                <span className={`text-sm font-semibold hidden sm:block ${i === 0 ? "text-primary-700" : "text-gray-400"}`}>{s}</span>
                {i < 2 && <div className="w-10 h-0.5 bg-gray-200 mx-1" />}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

              {/* LEFT: Summary */}
              <div className="lg:col-span-3 space-y-4">

                {/* Property */}
                <div className="card overflow-hidden">
                  <div className="flex gap-4 p-4">
                    <img src={buildImageUrl(property.primary_image)} alt={property.title}
                      className="w-28 h-24 object-cover rounded-xl flex-shrink-0"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200&q=70"; }} />
                    <div className="min-w-0">
                      <span className="text-xs font-bold bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full capitalize">
                        {property.property_type}
                      </span>
                      <h3 className="font-bold text-gray-900 mt-1 line-clamp-2 text-sm">{property.title}</h3>
                      <div className="flex items-center gap-1 text-gray-400 text-xs mt-1">
                        <MapPin size={11} className="text-primary-500" /> {property.city_name}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Room (if apartment) */}
                {room && (
                  <div className="card p-4 border-2 border-primary-200 bg-primary-50">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center text-white text-xl">🛏️</div>
                      <div>
                        <p className="font-bold text-primary-900">Room {room.room_number}</p>
                        <p className="text-sm text-primary-600">{ROOM_LABELS[room.room_type] || room.room_type}</p>
                      </div>
                      <div className="ml-auto text-right">
                        <p className="font-black text-primary-700">{formatETB(room.monthly_price)}</p>
                        <p className="text-xs text-primary-400">/month</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Dates */}
                <div className="card p-5">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <Calendar size={16} className="text-primary-600" /> Rental Period
                  </h4>
                  <div className="grid grid-cols-2 gap-3 mb-3">
                    {[["Check-in", checkIn], ["Check-out", checkOut]].map(([label, date]) => (
                      <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                        <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                        <p className="font-bold text-gray-800 text-sm">
                          {new Date(date).toLocaleDateString("en-ET", { day:"numeric", month:"short", year:"numeric" })}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Duration</span>
                    <span className="font-semibold">{months} month{months > 1 ? "s" : ""} ({diffDays} days)</span>
                  </div>
                  {dateError && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
                      <AlertCircle size={15} /> {dateError}
                    </div>
                  )}
                </div>

                {/* Price Breakdown */}
                <div className="card p-5">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <CreditCard size={16} className="text-primary-600" /> Price Breakdown
                  </h4>
                  {calcLoading ? (
                    <div className="flex items-center gap-2 text-gray-400 text-sm py-2">
                      <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
                      Calculating...
                    </div>
                  ) : priceCalc ? (
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-gray-600">
                        <span>{formatETB(priceCalc.monthly_price)} × {priceCalc.number_of_months} month(s)</span>
                        <span>{formatETB(priceCalc.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>Service fee (2%)</span>
                        <span>{formatETB(priceCalc.service_fee)}</span>
                      </div>
                      <div className="flex justify-between font-black text-primary-700 text-lg border-t border-gray-200 pt-2">
                        <span>Total</span>
                        <span>{formatETB(priceCalc.total_amount)}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-400 text-sm">Select valid dates to see price breakdown</p>
                  )}
                </div>

                {/* ── NATIONAL ID CAPTURE ── */}
                <div className="card p-5 space-y-5">
                  <div>
                    <h4 className="font-bold text-gray-800 mb-1 flex items-center gap-2">
                      <Camera size={16} className="text-primary-600" />
                      Identity Verification <span className="text-red-500 ml-0.5">*</span>
                    </h4>
                    <p className="text-xs text-gray-500">
                      Ethiopian law requires identity verification for all rental agreements.
                      Use your camera to capture both sides or upload from your device.
                    </p>
                  </div>

                  {/* ID Type Selector */}
                  <div>
                    <p className="text-sm font-bold text-gray-700 mb-2">Document Type <span className="text-red-500">*</span></p>
                    <div className="grid grid-cols-3 gap-2">
                      {ID_TYPES.map(({ value, label, icon }) => (
                        <button key={value} type="button"
                          onClick={() => { setIdType(value); setIdError(""); }}
                          className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center ${
                            idType === value
                              ? "border-primary-500 bg-primary-50 shadow-sm"
                              : "border-gray-200 hover:border-gray-300 bg-white"
                          }`}>
                          <span className="text-2xl">{icon}</span>
                          <span className="text-xs font-semibold text-gray-700 leading-tight">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Info banner about what sides are needed */}
                  <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800">
                    <Info size={13} className="flex-shrink-0 mt-0.5 text-blue-500" />
                    <span>
                      {idType === "passport"
                        ? "Passport: capture the photo page (front side only)."
                        : `${ID_TYPES.find(t=>t.value===idType)?.label}: capture BOTH front and back sides clearly.`}
                      {" "}Place your document on a flat, well-lit surface.
                    </span>
                  </div>

                  {/* ── FRONT SIDE ── */}
                  <CameraCapture
                    label="Front Side"
                    hint={idType === "passport" ? "Photo page" : "Side with your photo & name"}
                    required
                    value={idFrontFile}
                    preview={idFrontPrev}
                    onChange={(file, prev) => { setIdFrontFile(file); setIdFrontPrev(prev); setIdError(""); }}
                    onClear={() => { setIdFrontFile(null); setIdFrontPrev(null); }}
                  />

                  {/* ── BACK SIDE (not for passport) ── */}
                  {needsBack && (
                    <CameraCapture
                      label="Back Side"
                      hint="Side with barcode / address"
                      required
                      value={idBackFile}
                      preview={idBackPrev}
                      onChange={(file, prev) => { setIdBackFile(file); setIdBackPrev(prev); setIdError(""); }}
                      onClear={() => { setIdBackFile(null); setIdBackPrev(null); }}
                    />
                  )}

                  {/* Validation error */}
                  {idError && (
                    <p className="text-xs text-red-600 flex items-center gap-1.5">
                      <AlertCircle size={12} className="flex-shrink-0" /> {idError}
                    </p>
                  )}

                  {/* Security note */}
                  <div className="flex items-start gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-600">
                    <FileText size={12} className="flex-shrink-0 mt-0.5 text-gray-400" />
                    <span>Your document is encrypted and only shown to the property owner for identity verification. It is never shared publicly.</span>
                  </div>
                </div>
              </div>

              {/* RIGHT: Confirm */}
              <div className="lg:col-span-2">
                <div className="card p-5 sticky top-6 space-y-4">
                  <h4 className="font-bold text-gray-800">Confirm Booking</h4>

                  {/* Special requests */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Special Requests <span className="text-gray-400 font-normal text-xs">(optional)</span>
                    </label>
                    <textarea className="input-field resize-none text-sm" rows={3}
                      placeholder="Any special requirements for the landlord..."
                      value={special} onChange={e => setSpecial(e.target.value)} />
                  </div>

                  {/* Info box */}
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-start gap-2">
                    <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                    <span>After confirming, you'll be taken to the payment page. Booking is confirmed after payment verification.</span>
                  </div>

                  {/* Total */}
                  {priceCalc && (
                    <div className="bg-primary-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-primary-600 font-semibold">Total Amount</p>
                      <p className="text-2xl font-black text-primary-700">{formatETB(priceCalc.total_amount)}</p>
                    </div>
                  )}

                  {/* ID status indicator */}
                  <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    idFrontFile && (!needsBack || idBackFile)
                      ? "bg-green-100 text-green-700"
                      : "bg-red-50 text-red-600 border border-red-200"
                  }`}>
                    {idFrontFile && (!needsBack || idBackFile)
                      ? <><CheckCircle size={14} />
                          ID document{needsBack ? "s" : ""} captured ✓
                          {idBackFile && <span className="ml-1 text-green-600">(front + back)</span>}
                        </>
                      : <><AlertCircle size={14} />
                          {!idFrontFile
                            ? "Front side required"
                            : "Back side required"}
                        </>
                    }
                  </div>

                  <button type="submit"
                    disabled={loading || !!dateError || diffDays < 30 || !idFrontFile || (needsBack && !idBackFile) || !priceCalc}
                    className="btn-primary w-full py-3 text-base disabled:opacity-40">
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        Processing...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        Proceed to Payment <ArrowRight size={18} />
                      </span>
                    )}
                  </button>

                  <Link to={`/properties/${property.id}`}
                    className="block text-center text-sm text-gray-400 hover:text-gray-600">
                    ← Change dates or property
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
