import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  Calendar, MapPin, ArrowRight, AlertCircle,
  BedDouble, Users, Maximize, CheckCircle, Home
} from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../utils/helpers";
import { validateCheckInDate, validateCheckOutDate } from "../../utils/validators";
import toast from "react-hot-toast";

const ROOM_TYPE_LABELS = {
  studio:        "Studio",
  one_bedroom:   "1 Bedroom",
  two_bedroom:   "2 Bedroom",
  three_bedroom: "3 Bedroom",
  four_bedroom:  "4 Bedroom",
  shared:        "Shared Room",
  other:         "Other",
};

export default function BookingFormPage() {
  const { state }  = useLocation();
  const navigate   = useNavigate();
  const { property, checkIn, checkOut, guests, calc: initialCalc, roomId, room } = state || {};

  const [special, setSpecial] = useState("");
  const [loading, setLoading] = useState(false);
  const [priceCalc, setPriceCalc] = useState(initialCalc || null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [dateError, setDateError] = useState("");

  // Validate min 1 month
  useEffect(() => {
    if (!checkIn || !checkOut) return;
    const diff = (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24);
    if (diff < 30) {
      setDateError("Minimum rental period is 1 month (30 days)");
      setPriceCalc(null);
      return;
    }
    setDateError("");

    // Calculate price
    if (!initialCalc) {
      setCalcLoading(true);
      bookingsAPI.calcPrice({
        property_id: property?.id,
        check_in:    checkIn,
        check_out:   checkOut,
      }).then(({ data }) => {
        let c = data.data;
        // If room booking, override price with room price
        if (room && room.monthly_price) {
          const months    = c.number_of_months;
          const subtotal  = room.monthly_price * months;
          const svcFee    = subtotal * 0.02;
          c = {
            ...c,
            monthly_price:   room.monthly_price,
            subtotal:        subtotal,
            service_fee:     svcFee,
            tax_amount:      0,
            total_amount:    subtotal + svcFee,
          };
        }
        setPriceCalc(c);
      }).catch(() => {}).finally(() => setCalcLoading(false));
    }
  }, [checkIn, checkOut]);

  if (!property || !checkIn || !checkOut) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-6xl mb-4">📋</div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Booking Data</h2>
          <p className="text-gray-500 mb-5">Please select a property and dates first.</p>
          <Link to="/" className="btn-primary">
            <Home size={16} /> Browse Properties
          </Link>
        </div>
      </div>
    );
  }

  const diffDays = Math.floor((new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24));
  const months   = Math.ceil(diffDays / 30);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (dateError) { toast.error(dateError); return; }
    if (diffDays < 30) { toast.error("Minimum rental is 1 month (30 days)"); return; }

    setLoading(true);
    try {
      const payload = {
        property_id:      property.id,
        check_in_date:    checkIn,
        check_out_date:   checkOut,
        number_of_guests: guests || 1,
        special_requests: special,
      };
      if (roomId) payload.room_id = roomId;

      const { data } = await bookingsAPI.create(payload);
      const booking  = data.data;

      toast.success("✅ Booking created! Now complete your payment.");

      navigate("/payment/new", {
        state: {
          booking,
          property,
          room: room || null,
          priceCalc,
        }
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

          {/* Steps indicator */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {["1. Review", "2. Pay", "3. Confirmed"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  i === 0 ? "bg-primary-600 text-white" : "bg-gray-200 text-gray-400"
                }`}>{i + 1}</div>
                <span className={`text-sm font-medium hidden sm:block ${i === 0 ? "text-primary-700" : "text-gray-400"}`}>{s.slice(3)}</span>
                {i < 2 && <div className="w-10 h-0.5 bg-gray-200 mx-1" />}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

            {/* LEFT: Summary (3 cols) */}
            <div className="lg:col-span-3 space-y-4">

              {/* Property card */}
              <div className="card overflow-hidden">
                <div className="flex gap-4 p-4">
                  <img
                    src={buildImageUrl(property.primary_image)}
                    alt={property.title}
                    className="w-28 h-24 object-cover rounded-xl flex-shrink-0"
                    onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=200&q=70"; }}
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full capitalize">
                      {property.property_type}
                    </span>
                    <h3 className="font-bold text-gray-900 mt-1 line-clamp-2">{property.title}</h3>
                    <div className="flex items-center gap-1 text-gray-500 text-xs mt-1">
                      <MapPin size={11} className="text-primary-500" />
                      {property.city_name}
                      {property.address && ` · ${property.address}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Room card (if apartment room booking) */}
              {room && (
                <div className="card p-4 border-2 border-primary-200 bg-primary-50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center text-white text-xl flex-shrink-0">
                      🛏️
                    </div>
                    <div>
                      <p className="font-bold text-primary-900">Room {room.room_number}</p>
                      <p className="text-sm text-primary-700">{ROOM_TYPE_LABELS[room.room_type] || room.room_type}</p>
                      <div className="flex gap-3 mt-1 text-xs text-primary-600">
                        {room.area_sqm && <span className="flex items-center gap-1"><Maximize size={10} />{room.area_sqm}m²</span>}
                        <span className="flex items-center gap-1"><Users size={10} />Max {room.max_occupants}</span>
                        {room.is_furnished && <span className="flex items-center gap-1"><CheckCircle size={10} />Furnished</span>}
                        {room.has_private_bathroom && <span>🚿 Private Bath</span>}
                      </div>
                    </div>
                    <div className="ml-auto text-right flex-shrink-0">
                      <p className="font-black text-primary-700 text-lg">{formatETB(room.monthly_price)}</p>
                      <p className="text-xs text-primary-500">/month</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Dates */}
              <div className="card p-5">
                <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Calendar size={16} className="text-primary-600" /> Rental Period
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["Check-in",  checkIn],
                    ["Check-out", checkOut],
                  ].map(([label, date]) => (
                    <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-gray-500 mb-1">{label}</p>
                      <p className="font-bold text-gray-800">{new Date(date).toLocaleDateString("en-ET", { day: "numeric", month: "short", year: "numeric" })}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-gray-500">Duration</span>
                  <span className="font-semibold text-gray-800">
                    {months} month{months > 1 ? "s" : ""} ({diffDays} days)
                  </span>
                </div>
                {guests > 1 && (
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-gray-500">Guests</span>
                    <span className="font-semibold text-gray-800">{guests} persons</span>
                  </div>
                )}
                {dateError && (
                  <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 flex items-center gap-2 text-sm text-red-700">
                    <AlertCircle size={15} />
                    <span>{dateError}</span>
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="card p-5">
                <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  💰 Price Breakdown
                </h4>
                {calcLoading ? (
                  <div className="flex items-center gap-2 text-gray-400 text-sm py-2">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
                    Calculating price...
                  </div>
                ) : priceCalc ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        {formatETB(priceCalc.monthly_price)} × {priceCalc.number_of_months} month{priceCalc.number_of_months > 1 ? "s" : ""}
                      </span>
                      <span className="font-medium">{formatETB(priceCalc.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Service fee (2%)</span>
                      <span className="font-medium">{formatETB(priceCalc.service_fee)}</span>
                    </div>
                    {priceCalc.tax_amount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Tax</span>
                        <span className="font-medium">{formatETB(priceCalc.tax_amount)}</span>
                      </div>
                    )}
                    <div className="border-t border-gray-200 pt-3 mt-2 flex justify-between">
                      <span className="font-bold text-gray-900 text-lg">Total</span>
                      <span className="font-black text-primary-700 text-xl">{formatETB(priceCalc.total_amount)}</span>
                    </div>
                    <p className="text-xs text-gray-400 text-right">Prices in Ethiopian Birr (ETB)</p>
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm">Select valid dates to see price</p>
                )}
              </div>
            </div>

            {/* RIGHT: Special requests + Submit (2 cols) */}
            <div className="lg:col-span-2">
              <form onSubmit={handleSubmit} className="card p-5 sticky top-6">
                <h4 className="font-bold text-gray-800 mb-4">Confirm Booking</h4>

                {/* Special Requests */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Special Requests <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    className="input-field resize-none text-sm"
                    rows={4}
                    placeholder="Any special requirements or notes for the landlord..."
                    value={special}
                    onChange={e => setSpecial(e.target.value)}
                  />
                </div>

                {/* Info */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                  <span>After submitting, you'll be taken to the <strong>payment page</strong>. Your booking is confirmed after payment verification.</span>
                </div>

                {/* Total summary */}
                {priceCalc && (
                  <div className="bg-primary-50 rounded-xl p-3 mb-4 text-center">
                    <p className="text-xs text-primary-600 font-medium">Total Amount</p>
                    <p className="text-2xl font-black text-primary-700">{formatETB(priceCalc.total_amount)}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !!dateError || diffDays < 30 || !priceCalc}
                  className="btn-primary w-full py-3 text-base disabled:opacity-40"
                >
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

                <Link
                  to={`/properties/${property.id}`}
                  className="block text-center text-sm text-gray-400 hover:text-gray-600 mt-3"
                >
                  ← Go back and change details
                </Link>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
