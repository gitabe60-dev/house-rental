import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { reviewsAPI, propertiesAPI } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";

export default function FavoritesPage() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading]       = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await reviewsAPI.favorites();
      const ids = data.data || [];
      if (ids.length === 0) { setProperties([]); setLoading(false); return; }
      // Fetch each property
      const results = await Promise.allSettled(ids.map(id => propertiesAPI.getOne(id)));
      const props = results
        .filter(r => r.status === "fulfilled")
        .map(r => r.value.data.data);
      setProperties(props);
    } catch { setProperties([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Heart size={24} className="text-red-500 fill-red-500" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Favorites</h1>
          <p className="text-gray-500 text-sm mt-0.5">Properties you've saved</p>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading favorites..." /> : (
        properties.length === 0 ? (
          <div className="card p-16 text-center text-gray-400">
            <Heart size={48} className="mx-auto mb-3 opacity-20" />
            <p className="font-semibold text-lg">No favorites yet</p>
            <p className="text-sm mt-1">Click the ❤️ heart on any property to save it here</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {properties.map(p => (
              <PropertyCard key={p.id} property={p} onFavoriteChange={load} />
            ))}
          </div>
        )
      )}
    </div>
  );
}
