import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, Search, X } from "lucide-react";
import { propertiesAPI } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Pagination from "../../components/common/Pagination";
import CitySearchDropdown from "../../components/common/CitySearchDropdown";
import { useLang } from "../../context/LanguageContext";

const TYPES = ["house", "apartment", "office", "other"];

export default function PropertyListPage() {
  const [sp, setSp] = useSearchParams();
  const { t } = useLang();
  const [properties, setProperties] = useState([]);
  const [meta, setMeta]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [filters, setFilters] = useState({
    city_id:  sp.get("city_id")  || "",
    type:     sp.get("type")     || "",
    search:   sp.get("search")   || "",
    min_price:"",
    max_price:"",
    page:     1,
    per_page: 12,
  });

  useEffect(() => { }, []);  // cities now handled by CitySearchDropdown

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
    propertiesAPI.list(params)
      .then(({ data }) => {
        setProperties(data.data || []);
        setMeta(data.meta);
      })
      .finally(() => setLoading(false));
  }, [filters]);

  const update = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));
  const clearFilters = () => setFilters({ city_id: "", type: "", search: "", min_price: "", max_price: "", page: 1, per_page: 12 });

  return (
    <div className="page-container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{t("nav.properties")}</h1>
        <p className="text-gray-500 mt-1">
          {meta ? `${meta.total} ${t("property.found")}` : `${t("common.loading")}`}
        </p>
      </div>

      {/* Search + Filter Bar */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2 bg-gray-50 rounded-xl px-4 py-2.5">
            <Search size={16} className="text-gray-400" />
            <input
              className="flex-1 bg-transparent text-sm outline-none"
              placeholder="Search by title, address, city…"
              value={filters.search}
              onChange={(e) => update("search", e.target.value)}
            />
            {filters.search && (
              <button onClick={() => update("search", "")} className="text-gray-400 hover:text-gray-600">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex-1">
            <CitySearchDropdown
              value={filters.city_id}
              onChange={val => update("city_id", val)}
              placeholder="Search by city..."
            />
          </div>

          <select
            className="input-field md:w-40"
            value={filters.type}
            onChange={(e) => update("type", e.target.value)}
          >
            <option value="">All Types</option>
            {TYPES.map((t) => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>

          <button onClick={() => setShowFilters(!showFilters)} className="btn-secondary flex-shrink-0">
            <SlidersHorizontal size={16} /> {t("common.filter")}
          </button>
        </div>

        {/* Extended Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Min Price (ETB)</label>
              <input type="number" className="input-field w-36" placeholder="0"
                value={filters.min_price} onChange={(e) => update("min_price", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Max Price (ETB)</label>
              <input type="number" className="input-field w-36" placeholder="Any"
                value={filters.max_price} onChange={(e) => update("max_price", e.target.value)} />
            </div>
            <div className="flex items-end">
              <button onClick={clearFilters} className="btn-ghost text-sm text-red-500 hover:text-red-700 hover:bg-red-50">
                <X size={14} /> Clear All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Type Pills */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {["", ...TYPES].map((t) => (
          <button
            key={t}
            onClick={() => update("type", t)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filters.type === t
                ? "bg-primary-600 text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:border-primary-300"
            }`}
          >
            {t === "" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <LoadingSpinner text="Loading properties…" />
      ) : properties.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-3">🔍</div>
          <p className="font-semibold text-lg">No properties found</p>
          <p className="text-sm mt-1">Try adjusting your filters</p>
          <button onClick={clearFilters} className="btn-primary mt-4">Clear Filters</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {properties.map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
          <Pagination meta={meta} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
        </>
      )}
    </div>
  );
}
