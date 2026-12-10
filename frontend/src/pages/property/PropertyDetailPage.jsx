import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  MapPin, Bed, Bath, Maximize, Star, Calendar,
  Wifi, Car, Zap, Droplet, ChevronLeft, ChevronRight,
  Heart, CheckCircle, Phone, BedDouble, Users,
  Building2, ArrowRight, Home, AlertCircle
} from "lucide-react";
import { propertiesAPI, reviewsAPI, bookingsAPI, roomsAPI } from "../../api";
import {
  formatETB, buildImageUrl, propertyTypeLabel, formatDate
} from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";
import LoadingSpinner from "../../components/common/LoadingSpinner";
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

const ROOM_TYPE_ICON = {
  studio:        "🛏️",
  one_bedroom:   "🛏️",
  two_bedroom:   "🛏️🛏️",
  three_bedroom: "🛏️🛏️🛏️",
  four_bedroom:  "🏠",
  shared:        "👥",
  other:         "📦",
};

const today   = () => new Date().toISOString().split("T")[0];
const minOut  = (cin) => {
  if (!cin) return today();
  const d = new Date(cin);
  d.setDate(d.getDate() + 30);
  return d.toISOString().split("T")[0];
};

export default function PropertyDetailPage() {
  const { id }     = useParams();
  const { user }   = useAuth();
  const navigate   = useNavigate();

  const [property,   setProperty]   = useState(null);
  const [reviews,    setReviews]     = useState([]);
  const [rooms,      setRooms]       = useState([]);
  const [loading,    setLoading]     = useState(true);
  const [imgIdx,     setImgIdx]      = useState(0);
  const [favorited,  setFavorited]   = useState(false);
  const [favLoading, setFavLoading]  = useState(false);

  // Booking state
  const [checkIn,  setCheckIn]   = useState("");
  const [checkOut, setCheckOut]  = useState("");
  const [guests,   setGuests]    = useState(1);
  const [calc,     setCalc]      = useState(null);
  const [calcLoading, setCalcLoading] = useState(false);
  const [dateError,   setDateError]   = useState("");

  // Room selection (for apartments)
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomCheckIn,  setRoomCheckIn]  = useState("");
  const [roomCheckOut, setRoomCheckOut] = useState("");
  const [roomDateErr,  setRoomDateErr]  = useState("");
  const [roomCalc,     setRoomCalc]     = useState(null);

  // Load property data
  useEffect(() => {
    setLoading(true);
    Promise.all([
      propertiesAPI.getOne(id),
      reviewsAPI.listByProperty(id),
    ]).then(([p, r]) => {
      const prop = p.data.data;
      setProperty(prop);
      setReviews(r.data.data || []);
      // Load rooms for apartments
      if (prop?.property_type === "apartment") {
        roomsAPI.listByProperty(id)
          .then(({ data }) => setRooms(data.data || []));
      }
    }).finally(() => setLoading(false));
  }, [id]);

  // Price calc for house/office
  useEffect(() => {
    if (!checkIn || !checkOut) { setCalc(null); return; }
    const diff = (new Date(checkOut) - new Date(checkIn)) / 86400000;
    if (diff < 30) { setDateError("Minimum 1 month (30 days)"); setCalc(null); return; }
    setDateError("");
    const t = setTimeout(() => {
      setCalcLoading(true);
      bookingsAPI.calcPrice({ property_id: id, check_in: checkIn, check_out: checkOut })
        .then(({ data }) => setCalc(data.data))
        .catch(() => setCalc(null))
        .finally(() => setCalcLoading(false));
    }, 600);
    return () => clearTimeout(t);
  }, [checkIn, checkOut, id]);

  // Room date validation + price calc
  useEffect(() => {
    if (!roomCheckIn || !roomCheckOut || !selectedRoom) { setRoomDateErr(""); setRoomCalc(null); return; }
    const diff = (new Date(roomCheckOut) - new Date(roomCheckIn)) / 86400000;
    if (diff < 30) { setRoomDateErr("Minimum 1 month (30 days)"); setRoomCalc(null); return; }
    setRoomDateErr("");
    const months  = Math.ceil(diff / 30);
    const sub     = selectedRoom.monthly_price * months;
    const fee     = sub * 0.02;
    setRoomCalc({
      monthly_price:   selectedRoom.monthly_price,
      number_of_months: months,
      subtotal:        sub,
      service_fee:     fee,
      tax_amount:      0,
      total_amount:    sub + fee,
      currency:        "ETB",
    });
  }, [roomCheckIn, roomCheckOut, selectedRoom]);

  // Book Now (house/office)
  const handleBookNow = () => {
    if (!user) {
      // Save booking intent so user can continue after login/register
      sessionStorage.setItem("pending_booking", JSON.stringify({
        property, checkIn, checkOut, guests, calc,
        returnTo: `/properties/${id}`,
      }));
      navigate("/login");
      return;
    }
    if (!checkIn || !checkOut) { toast.error("Select check-in and check-out dates"); return; }
    if (dateError) { toast.error(dateError); return; }
    navigate("/booking/new", { state: { property, checkIn, checkOut, guests, calc } });
  };

  // Book room (apartment)
  const handleBookRoom = () => {
    if (!user) {
      // Save room booking intent so user can continue after login/register
      sessionStorage.setItem("pending_booking", JSON.stringify({
        property: { ...property, monthly_price: selectedRoom.monthly_price,
          title: `${property.title} — Room ${selectedRoom.room_number}` },
        checkIn: roomCheckIn, checkOut: roomCheckOut, guests: 1,
        roomId: selectedRoom.id, room: selectedRoom,
        calc: roomCalc,
        returnTo: `/properties/${id}`,
      }));
      navigate("/login");
      return;
    }
    if (!selectedRoom) { toast.error("Select a room first"); return; }
    if (!roomCheckIn || !roomCheckOut) { toast.error("Select check-in and check-out dates"); return; }
    if (roomDateErr) { toast.error(roomDateErr); return; }
    navigate("/booking/new", {
      state: {
        property: { ...property, monthly_price: selectedRoom.monthly_price,
          title: `${property.title} — Room ${selectedRoom.room_number}` },
        checkIn:    roomCheckIn,
        checkOut:   roomCheckOut,
        guests:     1,
        calc:       roomCalc,
        roomId:     selectedRoom.id,
        room:       selectedRoom,
      }
    });
  };

  const handleFavorite = async () => {
    if (!user) { toast.error("Sign in to save favorites"); return; }
    setFavLoading(true);
    const { data } = await reviewsAPI.toggleFavorite(id);
    setFavorited(data.data?.favorited);
    toast.success(data.message);
    setFavLoading(false);
  };

  if (loading) return (
    <div className="page-container py-20"><LoadingSpinner text="Loading property..." /></div>
  );
  if (!property) return (
    <div className="page-container py-20 text-center">
      <p className="text-gray-500">Property not found.</p>
      <Link to="/" className="btn-primary mt-4 inline-flex">Go Home</Link>
    </div>
  );

  const images        = property.images || [];
  const currentImage  = images[imgIdx]?.image_url || property.primary_image;
  const isApartment   = property.property_type === "apartment";
  const availRooms    = rooms.filter(r => r.status === "available");

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="page-container py-8">

        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link to="/" className="hover:text-primary-600 flex items-center gap-1"><Home size={14} /> Home</Link>
          <span>/</span>
          <Link to="/properties" className="hover:text-primary-600">Properties</Link>
          <span>/</span>
          <Link to={`/properties?type=${property.property_type}`} className="hover:text-primary-600 capitalize">
            {property.property_type}s
          </Link>
          <span>/</span>
          <span className="text-gray-800 font-medium truncate max-w-xs">{property.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── LEFT: Property Details ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Image Gallery */}
            <div className="card overflow-hidden">
              <div className="relative h-72 md:h-[420px] bg-gray-200">
                <img src={buildImageUrl(currentImage)} alt={property.title}
                  className="w-full h-full object-cover"
                  onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80"; }} />

                {/* Navigation */}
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

                {/* Badges */}
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="bg-primary-600 text-white text-xs font-bold px-3 py-1.5 rounded-full capitalize">
                    {propertyTypeLabel(property.property_type)}
                  </span>
                  {property.is_verified && (
                    <span className="bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
                      <CheckCircle size={11} /> Verified
                    </span>
                  )}
                  {isApartment && availRooms.length > 0 && (
                    <span className="bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                      {availRooms.length} Rooms Available
                    </span>
                  )}
                </div>

                {/* Favorite */}
                <button onClick={handleFavorite} disabled={favLoading}
                  className="absolute top-4 right-4 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-white transition-colors">
                  <Heart size={16} className={favorited ? "text-red-500 fill-red-500" : "text-gray-600"} />
                </button>
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-2 p-3 overflow-x-auto bg-gray-50">
                  {images.map((img, i) => (
                    <button key={img.id} onClick={() => setImgIdx(i)}
                      className={`flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                        i === imgIdx ? "border-primary-500 scale-105" : "border-transparent opacity-70 hover:opacity-100"
                      }`}>
                      <img src={buildImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Property Info */}
            <div className="card p-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{property.title}</h1>
              <div className="flex items-center gap-1.5 text-gray-500 text-sm mb-4">
                <MapPin size={15} className="text-primary-500" />
                {property.address && `${property.address}, `}{property.city_name}
                {property.sub_city && ` · ${property.sub_city}`}
              </div>

              {/* Key stats */}
              <div className="flex flex-wrap gap-3 mb-5">
                {property.bedrooms != null && (
                  <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm">
                    <Bed size={15} className="text-primary-500" />{property.bedrooms} Bedrooms
                  </div>
                )}
                {property.bathrooms != null && (
                  <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm">
                    <Bath size={15} className="text-primary-500" />{property.bathrooms} Bathrooms
                  </div>
                )}
                {property.area_sqm != null && (
                  <div className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm">
                    <Maximize size={15} className="text-primary-500" />{property.area_sqm} m²
                  </div>
                )}
                {isApartment && (
                  <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-xl text-sm text-blue-700 font-semibold">
                    <BedDouble size={15} />{availRooms.length} / {rooms.length} Rooms Available
                  </div>
                )}
              </div>

              {/* Rating */}
              {property.avg_rating > 0 && (
                <div className="flex items-center gap-1.5 mb-4">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={16} className={s <= Math.round(property.avg_rating)
                      ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"} />
                  ))}
                  <span className="text-sm font-semibold text-gray-700 ml-1">
                    {Number(property.avg_rating).toFixed(1)}
                  </span>
                  <span className="text-sm text-gray-400">({property.review_count} reviews)</span>
                </div>
              )}

              {property.description && (
                <>
                  <h3 className="font-semibold text-gray-800 mb-2">About This Property</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{property.description}</p>
                </>
              )}
            </div>

            {/* ── APARTMENT: Available Rooms ── */}
            {isApartment && (
              <div className="card p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                    <BedDouble size={20} className="text-primary-600" /> Available Rooms
                  </h2>
                  <span className={`badge ${availRooms.length > 0 ? "badge-green" : "badge-red"}`}>
                    {availRooms.length} available
                  </span>
                </div>

                {rooms.length === 0 ? (
                  <div className="py-8 text-center text-gray-400 bg-gray-50 rounded-2xl">
                    <BedDouble size={32} className="mx-auto mb-2 opacity-20" />
                    <p>No rooms listed yet</p>
                  </div>
                ) : (
                  <>
                    {/* Date pickers for rooms */}
                    <div className="bg-primary-50 border border-primary-200 rounded-2xl p-4 mb-5">
                      <p className="text-sm font-bold text-primary-800 mb-3 flex items-center gap-2">
                        <Calendar size={15} /> Select your rental dates (minimum 1 month)
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-primary-700 mb-1">Check-in Date</label>
                          <input type="date" className="input-field text-sm"
                            min={today()}
                            value={roomCheckIn}
                            onChange={e => setRoomCheckIn(e.target.value)} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-primary-700 mb-1">Check-out Date</label>
                          <input type="date" className="input-field text-sm"
                            min={minOut(roomCheckIn)}
                            value={roomCheckOut}
                            onChange={e => setRoomCheckOut(e.target.value)} />
                        </div>
                      </div>
                      {roomDateErr && (
                        <p className="text-xs text-red-600 font-medium mt-2 flex items-center gap-1">
                          <AlertCircle size={12} /> {roomDateErr}
                        </p>
                      )}
                    </div>

                    {/* Room Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {rooms.map(room => {
                        const isSelected = selectedRoom?.id === room.id;
                        const available  = room.status === "available";
                        return (
                          <div key={room.id}
                            onClick={() => available && setSelectedRoom(isSelected ? null : room)}
                            className={`border-2 rounded-2xl p-4 transition-all ${
                              !available ? "border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed" :
                              isSelected ? "border-primary-500 bg-primary-50 shadow-lg shadow-primary-100 cursor-pointer" :
                              "border-gray-200 hover:border-primary-300 hover:shadow-md cursor-pointer"
                            }`}>
                            {/* Room header */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-2">
                                {isSelected && <CheckCircle size={16} className="text-primary-600" />}
                                <div>
                                  <p className="font-bold text-gray-900">
                                    {ROOM_TYPE_ICON[room.room_type]} Room {room.room_number}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {ROOM_TYPE_LABELS[room.room_type] || room.room_type}
                                    {room.floor_number != null && ` · Floor ${room.floor_number}`}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-black text-primary-700">{formatETB(room.monthly_price)}</p>
                                <p className="text-xs text-gray-400">/month</p>
                              </div>
                            </div>

                            {/* Room features */}
                            <div className="flex flex-wrap gap-1.5 mb-3">
                              {room.area_sqm && (
                                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <Maximize size={10} />{room.area_sqm}m²
                                </span>
                              )}
                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Users size={10} />Max {room.max_occupants}
                              </span>
                              {room.is_furnished && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">🛋️ Furnished</span>}
                              {room.has_private_bathroom && <span className="text-xs bg-cyan-100 text-cyan-700 px-2 py-0.5 rounded-full">🚿 Private Bath</span>}
                              {room.has_balcony && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🌿 Balcony</span>}
                            </div>

                            {room.description && (
                              <p className="text-xs text-gray-500 mb-3 line-clamp-2">{room.description}</p>
                            )}

                            {/* Status / Book button */}
                            {available ? (
                              isSelected ? (
                                <div className="bg-primary-600 text-white text-xs font-bold px-3 py-2 rounded-xl text-center">
                                  ✓ Selected — Click "Book This Room" below
                                </div>
                              ) : (
                                <div className="bg-gray-100 text-gray-600 text-xs font-semibold px-3 py-2 rounded-xl text-center hover:bg-primary-100 hover:text-primary-700 transition-colors">
                                  Click to Select
                                </div>
                              )
                            ) : (
                              <div className={`text-xs font-semibold px-3 py-2 rounded-xl text-center ${
                                room.status === "booked" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-500"
                              }`}>
                                {room.status === "booked" ? "⛔ Currently Booked" : `🔧 ${room.status}`}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Book Room CTA */}
                    {selectedRoom && (
                      <div className="mt-5 bg-primary-50 border border-primary-200 rounded-2xl p-4">
                        {roomCalc && (
                          <div className="mb-4 space-y-1.5 text-sm">
                            <div className="flex justify-between text-gray-600">
                              <span>{formatETB(roomCalc.monthly_price)} × {roomCalc.number_of_months} month(s)</span>
                              <span>{formatETB(roomCalc.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                              <span>Service fee (2%)</span>
                              <span>{formatETB(roomCalc.service_fee)}</span>
                            </div>
                            <div className="flex justify-between font-black text-primary-700 text-lg border-t border-primary-200 pt-2 mt-2">
                              <span>Total</span>
                              <span>{formatETB(roomCalc.total_amount)}</span>
                            </div>
                          </div>
                        )}
                        <button onClick={handleBookRoom}
                          disabled={!roomCheckIn || !roomCheckOut || !!roomDateErr}
                          className="btn-primary w-full py-3 text-base disabled:opacity-40">
                          <BedDouble size={18} />
                          Book Room {selectedRoom.room_number} — {formatETB(selectedRoom.monthly_price)}/mo
                          <ArrowRight size={16} />
                        </button>
                        {(!roomCheckIn || !roomCheckOut) && (
                          <p className="text-xs text-amber-600 text-center mt-2">↑ Select dates above to continue</p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Amenities */}
            {property.amenities?.length > 0 && (
              <div className="card p-6">
                <h3 className="font-semibold text-gray-800 mb-4">Amenities</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {property.amenities.map(a => (
                    <div key={a.id} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-xl text-sm">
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
                  <div key={label} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm ${
                    ok ? "bg-green-50 text-green-700" : "bg-gray-50 text-gray-400"
                  }`}>
                    <Icon size={14} /> {label}
                    {ok && <CheckCircle size={12} className="ml-auto" />}
                  </div>
                ))}
              </div>
            </div>

            {/* Reviews */}
            <div className="card p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Reviews ({reviews.length})</h3>
              {reviews.length === 0 ? (
                <p className="text-gray-400 text-sm">No reviews yet. Be the first to review!</p>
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
                            <Star key={s} size={12} className={s <= r.rating
                              ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"} />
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

          {/* ── RIGHT: Booking Sidebar ── */}
          <div className="space-y-4">

            {/* House / Office: Book directly */}
            {!isApartment && (
              <div className="card p-6 sticky top-20">
                <div className="mb-5">
                  <p className="text-3xl font-black text-primary-700">{formatETB(property.monthly_price)}</p>
                  <p className="text-gray-400 text-sm">per month · ETB</p>
                </div>

                {!property.is_available && (
                  <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4">
                    <p className="font-bold text-sm flex items-center gap-2"><span>⚠️</span> This property is currently unavailable</p>
                    {property.maintenance_note && (
                      <p className="text-xs text-red-600 mt-1">{property.maintenance_note}</p>
                    )}
                  </div>
                )}

                <div className="space-y-3 mb-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1.5">
                      Check-in Date <span className="text-gray-400 font-normal">(from tomorrow)</span>
                    </label>
                    <input type="date" className="input-field"
                      min={today()}
                      value={checkIn}
                      onChange={e => setCheckIn(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1.5">
                      Check-out Date <span className="text-red-400 font-normal">*min 1 month</span>
                    </label>
                    <input type="date" className="input-field"
                      min={minOut(checkIn)}
                      value={checkOut}
                      onChange={e => setCheckOut(e.target.value)} />
                  </div>
                  {dateError && (
                    <p className="text-xs text-red-500 bg-red-50 px-3 py-2 rounded-lg flex items-center gap-1">
                      <AlertCircle size={12} /> {dateError}
                    </p>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1.5">Guests</label>
                    <select className="input-field" value={guests} onChange={e => setGuests(Number(e.target.value))}>
                      {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                </div>

                {calcLoading && (
                  <div className="text-center py-3 text-sm text-gray-400 flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-primary-500 rounded-full animate-spin" />
                    Calculating price...
                  </div>
                )}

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
                    <div className="flex justify-between font-black text-primary-700 text-base border-t border-primary-200 pt-2">
                      <span>Total</span>
                      <span>{formatETB(calc.total_amount)}</span>
                    </div>
                  </div>
                )}

                <button onClick={handleBookNow}
                  disabled={!property.is_available || !!dateError}
                  className="btn-primary w-full py-3 text-base disabled:opacity-40">
                  📅 Book Now <ArrowRight size={16} />
                </button>
                <p className="text-xs text-gray-400 text-center mt-2">You won't be charged yet</p>
              </div>
            )}

            {/* Apartment hint sidebar */}
            {isApartment && (
              <div className="card p-5 sticky top-20">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 size={20} className="text-blue-600" />
                  <h4 className="font-bold text-gray-900">Apartment Complex</h4>
                </div>
                <p className="text-sm text-gray-600 mb-3">
                  Browse and select from <strong>{rooms.length} rooms</strong> on the left.
                  {availRooms.length > 0 && (
                    <span className="text-green-600 font-semibold"> {availRooms.length} available right now.</span>
                  )}
                </p>
                <div className="space-y-2 text-xs text-gray-500">
                  {[
                    ["📋", "Select a room from the list"],
                    ["📅", "Choose check-in & check-out dates"],
                    ["💳", "Pay with any Ethiopian method"],
                    ["✅", "Get confirmed after verification"],
                  ].map(([icon, step]) => (
                    <div key={step} className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-lg">
                      <span>{icon}</span> {step}
                    </div>
                  ))}
                </div>
                {availRooms.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs font-bold text-gray-700 mb-2">Price Range:</p>
                    <p className="text-primary-700 font-bold">
                      {formatETB(Math.min(...availRooms.map(r => r.monthly_price)))}
                      {" — "}
                      {formatETB(Math.max(...availRooms.map(r => r.monthly_price)))}
                      <span className="text-xs text-gray-400 font-normal"> / month</span>
                    </p>
                  </div>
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
                    <Phone size={14} className="text-primary-500" /> {property.owner_phone}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
