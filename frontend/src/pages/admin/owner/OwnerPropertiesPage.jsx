import { useState, useEffect } from "react";
import { Building2, MapPin, Bed, Bath, Maximize } from "lucide-react";
import { propertiesAPI } from "../../../api";
import { formatETB, buildImageUrl } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";

export default function OwnerPropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [meta, setMeta]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [page, setPage]             = useState(1);

  useEffect(() => {
    setLoading(true);
    propertiesAPI.list({ page, per_page: 9 })
      .then(({ data }) => { setProperties(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  }, [page]);

  const typeIcon = { house: "🏠", apartment: "🏢", office: "🏗️", other: "🏘️" };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Properties</h1>
        <p className="text-gray-500 text-sm mt-0.5">Properties assigned to you by the sub-admin</p>
      </div>

      {loading ? <LoadingSpinner text="Loading properties..." /> : (
        <>
          {properties.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <Building2 size={48} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold text-lg">No properties assigned yet</p>
              <p className="text-sm mt-1">Contact your sub-admin to assign properties to your account</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {properties.map(p => (
                <div key={p.id} className="card overflow-hidden group hover:shadow-card-hover transition-all duration-200 hover:-translate-y-1">
                  {/* Image */}
                  <div className="relative h-48 bg-gray-100">
                    <img src={buildImageUrl(p.primary_image)} alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }} />
                    <div className="absolute top-3 left-3 flex gap-1.5">
                      <span className="bg-primary-600/90 text-white text-xs font-bold px-2.5 py-1 rounded-full backdrop-blur-sm capitalize">
                        {typeIcon[p.property_type]} {p.property_type}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3">
                      <span className={`badge ${p.is_available ? "badge-green" : "badge-red"}`}>
                        {p.is_available ? "Available" : "Booked"}
                      </span>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{p.title}</h3>
                    <div className="flex items-center gap-1 text-gray-400 text-xs mb-3">
                      <MapPin size={11} className="text-primary-500" />
                      <span className="truncate">{p.city_name}</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                      {p.bedrooms != null && <span className="flex items-center gap-1"><Bed size={11} />{p.bedrooms}</span>}
                      {p.bathrooms != null && <span className="flex items-center gap-1"><Bath size={11} />{p.bathrooms}</span>}
                      {p.area_sqm != null && <span className="flex items-center gap-1"><Maximize size={11} />{p.area_sqm}m²</span>}
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-lg font-bold text-primary-700">{formatETB(p.monthly_price)}</p>
                        <p className="text-xs text-gray-400">per month</p>
                      </div>
                      <span className={`badge ${p.is_verified ? "badge-green" : "badge-yellow"}`}>
                        {p.is_verified ? "✓ Verified" : "Pending"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
