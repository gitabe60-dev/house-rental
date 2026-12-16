import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Bed, Bath, Maximize, Star, Heart } from "lucide-react";
import { formatETB, buildImageUrl } from "../../utils/helpers";
import { reviewsAPI } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useLang } from "../../context/LanguageContext";
import toast from "react-hot-toast";

export default function PropertyCard({ property, onFavoriteChange }) {
  const { user } = useAuth();
  const { t } = useLang();
  const [faving,    setFaving]    = useState(false);
  const [favorited, setFavorited] = useState(false);

  const handleFavorite = async (e) => {
    e.preventDefault();
    if (!user) { toast.error("Please sign in to save favorites"); return; }
    setFaving(true);
    try {
      const { data } = await reviewsAPI.toggleFavorite(property.id);
      setFavorited(data.data?.favorited);
      toast.success(data.message);
      onFavoriteChange?.();
    } catch { toast.error("Failed to update favorites"); }
    finally   { setFaving(false); }
  };

  return (
    <Link to={`/properties/${property.id}`} className="card card-hover group block">
      {/* Image */}
      <div className="relative h-48 overflow-hidden bg-gray-100">
        <img
          src={buildImageUrl(property.primary_image)}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }}
        />

        {/* Type badge */}
        <span className="absolute top-3 left-3 bg-primary-600/90 text-white text-xs font-bold px-2.5 py-1 rounded-full capitalize backdrop-blur-sm">
          {property.property_type}
        </span>

        {/* Verified */}
        {property.is_verified && (
          <span className="absolute top-3 right-10 bg-green-500/90 text-white text-xs font-bold px-2 py-1 rounded-full">
            ✓ {t("verified")}
          </span>
        )}

        {/* Favourite */}
        <button onClick={handleFavorite} disabled={faving}
          className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow-sm hover:bg-white transition-colors">
          <Heart size={14} className={favorited ? "text-red-500 fill-red-500" : "text-gray-500"} />
        </button>

        {/* Location chip — bottom of image, opens Google Maps */}
        {property.latitude && property.longitude ? (
          <a
            href={`https://www.google.com/maps?q=${property.latitude},${property.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/65 hover:bg-black/80 backdrop-blur-sm text-white text-xs font-semibold px-2.5 py-1.5 rounded-full transition-colors shadow-md"
            title="View exact location on Google Maps"
          >
            <MapPin size={11} className="text-red-400 flex-shrink-0" />
            View on Map
          </a>
        ) : (
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/40 backdrop-blur-sm text-white/80 text-xs px-2.5 py-1.5 rounded-full">
            <MapPin size={11} className="flex-shrink-0" />
            {property.city_name}
          </div>
        )}

        {/* Not Available overlay */}
        {!property.is_available && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-1">
            <span className="bg-red-600 text-white text-sm font-bold px-4 py-1.5 rounded-full">Not Available</span>
            {property.maintenance_note && (
              <span className="bg-black/70 text-white text-xs px-3 py-1 rounded-full max-w-[90%] text-center line-clamp-1">
                {property.maintenance_note}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm leading-tight mb-1.5 line-clamp-2 group-hover:text-primary-600 transition-colors">
          {property.title}
        </h3>

        <div className="flex items-center gap-1 text-gray-500 text-xs mb-3">
          <MapPin size={12} className="flex-shrink-0 text-primary-500" />
          <span className="truncate">{property.city_name}</span>
          {property.address && (
            <span className="truncate text-gray-400">· {property.address}</span>
          )}
        </div>

        {(property.bedrooms != null || property.bathrooms != null || property.area_sqm != null) && (
          <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
            {property.bedrooms  != null && <span className="flex items-center gap-1"><Bed size={12} /> {property.bedrooms}</span>}
            {property.bathrooms != null && <span className="flex items-center gap-1"><Bath size={12} /> {property.bathrooms}</span>}
            {property.area_sqm  != null && <span className="flex items-center gap-1"><Maximize size={12} /> {property.area_sqm}m²</span>}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-bold text-primary-700">{formatETB(property.monthly_price)}</p>
            <p className="text-xs text-gray-400">{t("perMonth")}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {property.avg_rating > 0 && (
              <div className="flex items-center gap-1 text-xs text-amber-500 font-semibold">
                <Star size={12} className="fill-amber-400" />
                {Number(property.avg_rating).toFixed(1)}
              </div>
            )}
            <span className="btn-primary text-xs px-3 py-1">{t("bookNow")}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
