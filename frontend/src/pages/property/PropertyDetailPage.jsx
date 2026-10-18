import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  MapPin, Bed, Bath, Maximize, Star, Calendar,
  Wifi, Car, Zap, Droplet, ChevronLeft, ChevronRight,
  Heart, CheckCircle, Phone, BedDouble, Users, Building2
} from "lucide-react";
import { propertiesAPI, reviewsAPI, bookingsAPI, roomsAPI } from "../../api";
import { formatETB, buildImageUrl, propertyTypeLabel, formatDate, statusBadge } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const ROOM_TYPE_LABELS = {
  studio: "Studio", one_bedroom: "1 Bedroom", two_bedroom: "2 Bedroom",
  three_bedroom: "3 Bedroom", four_bedroom: "4 Bedroom",
  shared: "Shared Room", other: "Other",
};

export default function PropertyDetailPage() {
  const { id }     = useParams();
  const { user }   = useAuth();
  const navigate   = useNavigate();

  const [property, setProperty]   = useState(null);
  const [reviews, setReviews]     = useState([]);
  const [rooms, setRooms]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [imgIdx, setImgIdx]       = useState(0);
  const [favorited, setFavorited] = useState(false);

  // Booking state (for house/office)
  const [checkIn,  setCheckIn]    = useState("");
  const [checkOut, setCheckOut]   = useState("");
  const [guests,   setGuests]     = useState(1);
  const [calc,     setCalc]       = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [dateError, setDateError] = useState("");

  // Selected room for apartment booking
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomCheckIn,  setRoomCheckIn]  = useState("");
  const [roomCheckOut, setRoomCheckOut] = useState("");
  const [roomDateError, setRoomDateError] = useState("");

  useEffect(() => {
    Promise.all([
      propertiesAPI.getOne(id),
      reviewsAPI.listByProperty(id),
    ]).then(([p, r]) => {
      const prop = p.data.data;
      setProperty(prop);
      setReviews(r.data.data || []);
      // Load rooms if apartment
      if (prop?.property_type === "apartment") {
        roomsAPI.listByProperty(id)
          .then(({ data }) => setRooms(data.data || []));
      }
    }).finally(() => setLoading(false));
  }, [id]);

  // Price calc for house/office (min 1 month enforced)
  useEffect(() => {
    if (!checkIn || !checkOut || !id) return;
    const inDate  = new Date(checkIn);
    const outDate = new Date(checkOut);
    const diffDays = (outDate - inDate) / (1000 * 60 * 60 * 24);

    if (diffDays < 30) {
      setDateError("Minimum rental period is 1 month (30 days)");
      setCalc(null); return;
    }
    setDateError("");

    const timeout = setTimeout(() => {
      setCalcLoading(true);
      bookingsAPI.calcPrice({ property_id: id, check_in: checkIn, check_out: checkOut })
        .then(({ data }) => setCalc(data.data))
        .catch(() => setCalc(null))
        .finally(() => setCalcLoading(false));
    }, 600);
    return () => clearTimeout(timeout);
  }, [checkIn, checkOut, id]);

  // Validate room dates
  useEffect(() => {
    if (!roomCheckIn || !roomCheckOut) { setRoomDateError(""); return; }
    const inDate  = new Date(roomCheckIn);
    const outDate = new Date(roomCheckOut);
    const diffDays = (outDate - inDate) / (1000 * 60 * 60 * 24);
    if (diffDays < 30) {
      setRoomDateError("Minimum rental period is 1 month (30 days)");
    } else {
      setRoomDateError("");
    }
  }, [roomCheckIn, roomCheckOut]);

  const minDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  };

  const minCheckOut = (cin) => {
    if (!cin) return minDate();
    const d = new Date(cin);
    d.setDate(d.getDate() + 30); // min 1 month
    return d.toISOString().split("T")[0];
  };

  const handleBookNow = () => {
    if (!user) { navigate("/login", { state: { from: `/properties/${id}` } }); return; }
    if (!checkIn || !checkOut) { toast.error("Select check-in and check-out dates"); return; }
    if (dateError) { toast.error(dateError); return; }
    navigate("/booking/new", { state: { property, checkIn, checkOut, guests, calc } });
  };

  const handleRoomBook = (room) => {
    if (!user) { navigate("/login", { state: { from: `/properties/${id}` } }); return; }
    if (!roomCheckIn || !roomCheckOut) { toast.error("Select dates for room " + room.room_number); return; }
    if (roomDateError) { toast.error(roomDateError); return; }
    navigate("/booking/new", {
      state: {
        property: { ...property, monthly_price: room.monthly_price, title: `${property.title} — Room ${room.room_number}` },
        checkIn: roomCheckIn, checkOut: roomCheckOut, guests: 1,
        roomId: room.id, calc: null,
      }
    });
  };

  const handleFavorite = async () => {
    if (!user) { toast.error("Sign in to save favorites"); return; }
    const { data } = await reviewsAPI.toggleFavorite(id);
    setFavorited(data.data?.favorited);
    toast.success(data.message);
  };

  if (loading) return <div className="page-container py-20"><LoadingSpinner text="Loading property..." /></div>;
  if (!property) return <div className="page-container py-20 text-center text-gray-500">Property not found</div>;

  const images = property.images || [];
  const currentImage = images[imgIdx]?.image_url || property.primary_image;
  const isApartment = property.property_type === "apartment";
  const availableRooms = rooms.filter(r => r.status === "available");

  return (
    <div className="page-container py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-primary-600">Home</Link>
        <span>/</span>
        <Link to="/properties" className="hover:text-primary-600">Properties</Link>
        <span>/</span>
        <Link to={`/properties?type=${property.property_type}`} className="hover:text-primary-600 capitalize">{property.property_type}s</Link>
        <span>/</span>
        <span className="text-gray-800 font-medium truncate max-w-xs">{property.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left: Details */}
        <div className="lg:col-span-2 space-y-6">

          {/* Gallery */}
          <div className="card overflow-hidden">
            <div className="relative h-72 md:h-[420px] bg-gray-100">
              <img src={buildImageUrl(currentImage)} alt={property.title}
                className="w-full h-full object-cover"
                onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80"; }} />

              {images.length > 1 && (
                <>
                  <button onClick={() => setImgIdx(i => (i - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors">
                    <ChevronLeft size={20} />
                  </button>
                  <button onClick={() => setImgIdx(i => (i + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors">
                    <ChevronRight size={20} />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, i) => (
                      <button key={i} onClick={() => setImgIdx(i)}
                        className={`w-2 h-2 rounded-full transition-colors ${i === imgIdx ? "bg-white" : "bg-white/50"}`} />
                    ))}
                  </div>
                </>
              )}

              <div className="absolute top-4 left-4 flex gap-2">
                <span className="bg-primary-600 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                  {propertyTypeLabel(property.property_type)}
                </span>
                {property.is_verified && (
                  <span className="bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
                    <CheckCircle size={12} /> Verified
                  </span>
                )}
              </div>

              <button onClick={handleFavorite}
                className="absolute top-4 right-4 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-white transition-colors">
                <Heart size={16} className={favorited ? "text-red-500 fill-red-500" : "text-gray-600"} />
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto bg-gray-50">
                {images.map((img, i) => (
                  <button key={img.id} onClick={() => setImgIdx(i)}
                    className={`flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${i === imgIdx ? "border-primary-500 scale-105" : "border-transparent"}`}>
                    <img src={buildImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Property Info */}
          <div className="card p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{property.title}</h1>
            <div className="flex items-center gap-1.5 text-gray-500 mb-4">
              <MapPin size={15} className="text-primary-500" />
              <span className="text-sm">{property.address}{property.sub_city ? `, ${property.sub_city}` : ""}, {property.city_name}</span>
            </div>

            {/* Key Stats */}
            <div className="flex flex-wrap gap-3 mb-5">
              {property.bedrooms != null && (
                <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm text-gray-700">
                  <Bed size={15} className="text-primary-500" />{property.bedrooms} Bedrooms
                </div>
              )}
              {property.bathrooms != null && (
                <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm text-gray-700">
                  <Bath size={15} className="text-primary-500" />{property.bathrooms} Bathrooms
                </div>
              )}
              {property.area_sqm != null && (
                <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm text-gray-700">
                  <Maximize size={15} className="text-primary-500" />{property.area_sqm} m²
                </div>
              )}
              {isApartment && (
                <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-xl text-sm text-blue-700 font-semibold">
                  <BedDouble size={15} />{availableRooms.length} / {rooms.length} Rooms Available
                </div>
              )}
            </div>

            {property.avg_rating > 0 && (
              <div className="flex items-center gap-1.5 mb-4">
                {[1,2,3,4,5].map(s => (
                  <Star key={s} size={16} className={s <= Math.round(property.avg_rating) ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"} />
                ))}
                <span className="text-sm font-semibold text-gray-700 ml-1">{Number(property.avg_rating).toFixed(1)}</span>
                <span className="text-sm text-gray-400">({property.review_count} reviews)</span>
              </div>
            )}

            {property.description && (
              <div>
                <h3 className="font-semibold text-gray-800 mb-2">About this property</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{property.description}</p>
              </div>
            )}
          </div>

          {/* ── APARTMENT: Rooms List ──────────────────────────── */}
          {isApartment && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <BedDouble size={20} className="text-primary-600" />
                  <h2 className="font-bold text-gray-900 text-lg">Available Rooms</h2>
                </div>
                <span className="badge badge-blue">{availableRooms.length} available</span>
              </div>

              {rooms.length === 0 ? (
                <div className="py-8 text-center text-gray-400">
                  <BedDouble size={32} className="mx-auto mb-2 opacity-20" />
                  <p>No rooms listed yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Date pickers for rooms */}
                  <div className="bg-primary-50 rounded-xl p-4">
                    <p className="text-sm font-semibold text-primary-800 mb-3">📅 Select your rental dates (min 1 month)</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Check-in Date</label>
                        <input type="date" className="input-field text-sm"
                          value={roomCheckIn}
                          min={minDate()}
                          onChange={e => setRoomCheckIn(e.target.value)} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Check-out Date</label>
                        <input type="date" className="input-field text-sm"
                          value={roomCheckOut}
                          min={minCheckOut(roomCheckIn)}
                          onChange={e => setRoomCheckOut(e.target.value)} />
                      </div>
                    </div>
                    {roomDateError && <p className="text-xs text-red-500 mt-2 font-medium">⚠️ {roomDateError}</p>}
                  </div>

                  {/* Room Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {rooms.map(room => (
                      <div key={room.id}
                        className={`border-2 rounded-2xl p-4 transition-all ${room.status === "available" ? "border-gray-200 hover:border-primary-400 hover:shadow-md" : "border-gray-100 bg-gray-50 opacity-60"}`}>
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-bold text-gray-900">Room {room.room_number}</p>
                            <p className="text-xs text-gray-500">
                              {ROOM_TYPE_LABELS[room.room_type] || room.room_type}
                              {room.floor_number != null && ` · Floor ${room.floor_number}`}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-primary-700">{formatETB(room.monthly_price)}</p>
                            <p className="text-xs text-gray-400">/month</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
                          {room.area_sqm && <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-full"><Maximize size={10} />{room.area_sqm}m²</span>}
                          <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-full"><Users size={10} />Max {room.max_occupants}</span>
                          {room.is_furnished && <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🛋️ Furnished</span>}
                          {room.has_private_bathroom && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">🚿 Private Bath</span>}
                          {room.has_balcony && <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">🌿 Balcony</span>}
                        </div>

                        {room.description && <p className="text-xs text-gray-500 mb-3 line-clamp-2">{room.description}</p>}

                        {room.status === "available" ? (
                          <button
                            onClick={() => handleRoomBook(room)}
                            disabled={!roomCheckIn || !roomCheckOut || !!roomDateError}
                            className="btn-primary w-full py-2 text-sm disabled:opacity-40">
                            Book Room {room.room_number}
                          </button>
                        ) : (
                          <div className={`text-center py-2 rounded-xl text-xs font-semibold
                            ${room.status === "booked" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-500"}`}>
                            {room.status === "booked" ? "⛔ Currently Booked" : `🔧 ${room.status}`}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Amenities */}
          {property.amenities?.length > 0 && (
            <div className="card p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Amenities</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {property.amenities.map(a => (
                  <div key={a.id} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm text-gray-700">
                    <CheckCircle size={14} className="text-green-500 flex-shrink-0" /> {a.name}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Utilities */}
          <div className="card p-6">
            <h3 className="font-semibold text-gray-800 mb-4">Utilities & Features</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Water",       icon: Droplet, ok: property.has_water },
                { label: "Electricity", icon: Zap,     ok: property.has_electricity },
                { label: "Internet",    icon: Wifi,    ok: property.has_internet },
                { label: "Parking",     icon: Car,     ok: property.has_parking },
              ].map(({ label, icon: Icon, ok }) => (
                <div key={label} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm ${ok ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-400"}`}>
                  <Icon size={14} className="flex-shrink-0" />
                  <span>{label}</span>
                  {ok && <CheckCircle size={12} className="ml-auto" />}
                </div>
              ))}
            </div>
          </div>

          {/* Reviews */}
          <div className="card p-6">
            <h3 className="font-semibold text-gray-800 mb-4">Reviews ({reviews.length})</h3>
            {reviews.length === 0 ? (
              <p className="text-gray-400 text-sm">No reviews yet</p>
            ) : (
              <div className="space-y-4">
                {reviews.map(r => (
                  <div key={r.id} className="border-b border-gray-50 pb-4 last:border-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 text-xs font-bold">
                          {r.user_name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{r.user_name}</p>
                          <p className="text-xs text-gray-400">{formatDate(r.created_at)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={12} className={s <= r.rating ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"} />
                        ))}
                      </div>
                    </div>
                    {r.title && <p className="text-sm font-medium text-gray-700 mb-1">{r.title}</p>}
                    {r.comment && <p className="text-sm text-gray-600">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Sidebar */}
        <div className="space-y-4">

          {/* Price + Booking (House/Office only) */}
          {!isApartment && (
            <div className="card p-6 sticky top-20">
              <div className="mb-5">
                <p className="text-3xl font-bold text-primary-700">{formatETB(property.monthly_price)}</p>
                <p className="text-gray-400 text-sm">per month · {property.currency}</p>
              </div>

              {!property.is_available && (
                <div className="bg-red-50 text-red-700 text-sm font-medium px-4 py-3 rounded-xl mb-4 border border-red-200">
                  ⚠️ This property is currently not available
                </div>
              )}

              <div className="space-y-3 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Check-in Date</label>
                  <input type="date" className="input-field"
                    min={minDate()}
                    value={checkIn}
                    onChange={e => setCheckIn(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Check-out Date <span className="text-gray-400 font-normal">(min 1 month)</span>
                  </label>
                  <input type="date" className="input-field"
                    min={minCheckOut(checkIn)}
                    value={checkOut}
                    onChange={e => setCheckOut(e.target.value)} />
                </div>
                {dateError && (
                  <p className="text-xs text-red-500 font-medium bg-red-50 px-3 py-2 rounded-lg">⚠️ {dateError}</p>
                )}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Guests</label>
                  <select className="input-field" value={guests} onChange={e => setGuests(Number(e.target.value))}>
                    {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>)}
                  </select>
                </div>
              </div>

              {calcLoading && <div className="text-center py-3 text-sm text-gray-400">Calculating price...</div>}
              {calc && !calcLoading && (
                <div className="bg-primary-50 rounded-xl p-4 mb-4 space-y-2 text-sm border border-primary-100">
                  <div className="flex justify-between text-gray-600">
                    <span>{formatETB(calc.monthly_price)} × {calc.number_of_months} month(s)</span>
                    <span>{formatETB(calc.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Service fee (2%)</span>
                    <span>{formatETB(calc.service_fee)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-primary-700 text-base border-t border-primary-200 pt-2">
                    <span>Total</span>
                    <span>{formatETB(calc.total_amount)}</span>
                  </div>
                </div>
              )}

              <button onClick={handleBookNow}
                disabled={!property.is_available || !!dateError}
                className="btn-primary w-full py-3 text-base disabled:opacity-40">
                📅 Book Now
              </button>
              <p className="text-xs text-gray-400 text-center mt-2">You won't be charged yet</p>
            </div>
          )}

          {/* Apartment hint */}
          {isApartment && (
            <div className="card p-5 bg-blue-50 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <Building2 size={18} className="text-blue-600" />
                <h4 className="font-semibold text-blue-900">Apartment Complex</h4>
              </div>
              <p className="text-sm text-blue-700">
                This is an apartment complex with <strong>{rooms.length} rooms</strong>.
                Browse available rooms on the left, select your dates, then click "Book Room".
              </p>
              {availableRooms.length > 0 && (
                <p className="text-sm text-green-700 font-semibold mt-2">
                  ✅ {availableRooms.length} room(s) available right now
                </p>
              )}
            </div>
          )}

          {/* Owner Info */}
          {property.owner_name && (
            <div className="card p-5">
              <h4 className="font-semibold text-gray-800 mb-3">Property Owner</h4>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-bold">
                  {property.owner_name[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-800 text-sm">{property.owner_name}</p>
                  <p className="text-xs text-gray-400">Property Owner</p>
                </div>
              </div>
              {property.owner_phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={14} className="text-primary-500" />{property.owner_phone}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
