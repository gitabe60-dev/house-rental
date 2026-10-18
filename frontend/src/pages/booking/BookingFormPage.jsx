import { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { Calendar, MapPin, ArrowRight, AlertCircle } from "lucide-react";
import { bookingsAPI } from "../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";

export default function BookingFormPage() {
  const { state }   = useLocation();
  const navigate    = useNavigate();
  const { property, checkIn, checkOut, guests, calc, roomId } = state || {};

  const [special, setSpecial] = useState("");
  const [loading, setLoading] = useState(false);
  const [priceCalc, setPriceCalc] = useState(calc || null);
  const [calcLoading, setCalcLoading] = useState(false);

  // Calculate price if not provided (room booking comes without calc)
  useEffect(() => {
    if (!calc && property && checkIn && checkOut) {
      setCalcLoading(true);
      bookingsAPI.calcPrice({ property_id: property.id, check_in: checkIn, check_out: checkOut })
        .then(({ data }) => setPriceCalc(data.data))
        .catch(() => {})
        .finally(() => setCalcLoading(false));
    }
  }, []);

  if (!property || !checkIn || !checkOut) {
    return (
      <div className="page-container py-20 text-center">
        <div className="text-5xl mb-3">📋</div>
        <p className="text-gray-500 font-medium">No booking data found.</p>
        <Link to="/" className="btn-primary mt-4 inline-flex">Browse Properties</Link>
      </div>
    );
  }

  // Validate min 1 month
  const inDate  = new Date(checkIn);
  const outDate = new Date(checkOut);
  const diffDays = (outDate - inDate) / (1000 * 60 * 60 * 24);
  const months = Math.ceil(diffDays / 30);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (diffDays < 30) {
      toast.error("Minimum rental period is 1 month (30 days)");
      return;
    }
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
      toast.success("Booking created! Proceed to payment.");
      navigate("/payment/new", { state: { booking: data.data } });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container py-10">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Confirm Your Booking</h1>
          <p className="text-gray-500 text-sm mt-1">Review details and submit to proceed to payment</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Left: Property Summary */}
          <div className="space-y-4">
            <div className="card overflow-hidden">
              <img src={buildImageUrl(property.primary_image)} alt={property.title}
                className="w-full h-44 object-cover"
                onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }} />
              <div className="p-4">
                <h3 className="font-bold text-gray-800 text-sm mb-1 line-clamp-2">{property.title}</h3>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <MapPin size={11} className="text-primary-500" /> {property.city_name || ""}
                </div>
              </div>
            </div>

            {/* Booking Details */}
            <div className="card p-4 space-y-3 text-sm">
              <h4 className="font-semibold text-gray-800">Booking Details</h4>
              <div className="flex justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar size={14} className="text-primary-500" /> Check-in
                </div>
                <span className="font-semibold text-gray-800">{checkIn}</span>
              </div>
              <div className="flex justify-between">
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar size={14} className="text-primary-500" /> Check-out
                </div>
                <span className="font-semibold text-gray-800">{checkOut}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration</span>
                <span className="font-semibold text-gray-800">{months} month{months > 1 ? "s" : ""} ({diffDays} days)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Guests</span>
                <span className="font-semibold text-gray-800">{guests || 1}</span>
              </div>
              {roomId && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Room</span>
                  <span className="font-semibold text-primary-700">Selected Room</span>
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            {calcLoading && <div className="card p-4 text-center text-sm text-gray-400">Calculating price...</div>}
            {priceCalc && !calcLoading && (
              <div className="card p-4 bg-primary-50 border border-primary-100 space-y-2 text-sm">
                <h4 className="font-semibold text-primary-900">Price Breakdown</h4>
                <div className="flex justify-between text-gray-700">
                  <span>{formatETB(priceCalc.monthly_price)} × {priceCalc.number_of_months} month(s)</span>
                  <span>{formatETB(priceCalc.subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>Service fee (2%)</span>
                  <span>{formatETB(priceCalc.service_fee)}</span>
                </div>
                {priceCalc.tax_amount > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>Tax</span>
                    <span>{formatETB(priceCalc.tax_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-primary-800 text-base border-t border-primary-200 pt-2">
                  <span>Total Amount</span>
                  <span>{formatETB(priceCalc.total_amount)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="card p-5">
              <h4 className="font-semibold text-gray-800 mb-4">Additional Information</h4>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Special Requests (optional)</label>
                <textarea className="input-field min-h-[100px] resize-none"
                  placeholder="Any special requests or notes for the landlord..."
                  value={special} onChange={e => setSpecial(e.target.value)} />
              </div>
            </div>

            {diffDays < 30 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-2 text-sm text-red-700">
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <span>Minimum rental period is <strong>1 month (30 days)</strong>. Please go back and select valid dates.</span>
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-2 text-sm text-amber-800">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>After submitting, you will be directed to the <strong>payment page</strong>. Your booking is confirmed only after payment is verified.</span>
            </div>

            <button type="submit" disabled={loading || diffDays < 30} className="btn-primary w-full py-3 disabled:opacity-40">
              {loading
                ? <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Processing...
                  </span>
                : <span className="flex items-center gap-2">
                    Proceed to Payment <ArrowRight size={16} />
                  </span>
              }
            </button>

            <Link to={`/properties/${property.id}`}
              className="btn-ghost w-full justify-center text-sm text-gray-500">
              ← Go back and change dates
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
