import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Calendar, MapPin, ArrowRight, AlertCircle,
  Upload, CheckCircle, X, Home, FileText, CreditCard
} from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../utils/helpers";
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

  // National ID state
  const [idType,     setIdType]     = useState("national_id");
  const [idFile,     setIdFile]     = useState(null);
  const [idPreview,  setIdPreview]  = useState(null);
  const [idError,    setIdError]    = useState("");
  const fileRef = useRef();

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

  const handleIdFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setIdError("File too large. Max 10MB"); return; }
    const allowedExts = ["jpg","jpeg","png","pdf","webp"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!allowedExts.includes(ext)) {
      setIdError("Allowed formats: JPG, PNG, WEBP, PDF");
      return;
    }
    setIdError("");
    setIdFile(file);
    if (file.type.startsWith("image/")) {
      setIdPreview(URL.createObjectURL(file));
    } else {
      setIdPreview("pdf");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ id: true });

    if (dateError) { toast.error(dateError); return; }
    if (!idFile)   { setIdError("Please upload your ID document (required for all bookings)"); return; }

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

      // 2. Upload national ID
      const fd = new FormData();
      fd.append("national_id", idFile);
      fd.append("id_type", idType);
      await bookingsAPI.uploadNationalID(booking.id, fd).catch(() => {});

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

                {/* ── NATIONAL ID UPLOAD ── */}
                <div className="card p-5">
                  <h4 className="font-bold text-gray-800 mb-1 flex items-center gap-2">
                    <FileText size={16} className="text-primary-600" />
                    Identity Verification <span className="text-red-500 ml-0.5">*</span>
                  </h4>
                  <p className="text-xs text-gray-500 mb-4">
                    Ethiopian law requires identity verification for all rental agreements.
                    Upload one of the following documents.
                  </p>

                  {/* ID Type Selector */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {ID_TYPES.map(({ value, label, icon }) => (
                      <button key={value} type="button"
                        onClick={() => setIdType(value)}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all text-center ${
                          idType === value
                            ? "border-primary-500 bg-primary-50 shadow-sm"
                            : "border-gray-200 hover:border-gray-300"
                        }`}>
                        <span className="text-2xl">{icon}</span>
                        <span className="text-xs font-semibold text-gray-700 leading-tight">{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* File Upload */}
                  <div
                    onClick={() => fileRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      idFile
                        ? "border-green-400 bg-green-50"
                        : touched.id && !idFile
                          ? "border-red-400 bg-red-50"
                          : "border-gray-300 hover:border-primary-400 hover:bg-primary-50"
                    }`}
                  >
                    {idFile ? (
                      <div>
                        {idPreview && idPreview !== "pdf" ? (
                          <img src={idPreview} alt="ID preview"
                            className="max-h-32 mx-auto rounded-xl mb-2 object-contain" />
                        ) : (
                          <div className="text-4xl mb-2">📄</div>
                        )}
                        <p className="text-sm font-bold text-green-700 flex items-center justify-center gap-1.5">
                          <CheckCircle size={15} /> {idFile.name}
                        </p>
                        <button type="button"
                          onClick={e => { e.stopPropagation(); setIdFile(null); setIdPreview(null); setIdError(""); }}
                          className="mt-2 text-xs text-red-500 hover:underline flex items-center gap-1 mx-auto">
                          <X size={12} /> Remove and re-upload
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center">
                          <Upload size={24} className="text-primary-600" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-800 text-sm">
                            Click to upload {ID_TYPES.find(t => t.value === idType)?.label}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WEBP, PDF — Max 10MB</p>
                        </div>
                      </div>
                    )}
                    <input ref={fileRef} type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={handleIdFile} />
                  </div>

                  {idError && (
                    <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                      <AlertCircle size={12} /> {idError}
                    </p>
                  )}
                  {!idFile && touched.id && !idError && (
                    <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                      <AlertCircle size={12} /> Identity document is required to proceed
                    </p>
                  )}

                  <div className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 flex items-start gap-2">
                    <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
                    <span>Your document is kept secure and only used for identity verification by the property owner.</span>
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
                    idFile ? "bg-green-100 text-green-700" : "bg-red-50 text-red-600 border border-red-200"
                  }`}>
                    {idFile
                      ? <><CheckCircle size={14} /> ID document uploaded ✓</>
                      : <><AlertCircle size={14} /> ID document required</>
                    }
                  </div>

                  <button type="submit"
                    disabled={loading || !!dateError || diffDays < 30 || !idFile || !priceCalc}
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
