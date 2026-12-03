import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Building2, ChevronRight, Star, Shield, Clock } from "lucide-react";
import { propertiesAPI, citiesAPI } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import CitySearchDropdown from "../../components/common/CitySearchDropdown";
import { useLang } from "../../context/LanguageContext";

export default function HomePage() {
  const navigate = useNavigate();
  const { t } = useLang();

  // TYPES must be INSIDE component so t() is available
  const TYPES = [
    { key: "house",     label: t("types.houses"),     emoji: "🏠", desc: "Private homes for families",    color: "from-blue-500 to-blue-700" },
    { key: "apartment", label: t("types.apartments"), emoji: "🏢", desc: "Modern apartment complexes",    color: "from-purple-500 to-purple-700" },
    { key: "office",    label: t("types.offices"),    emoji: "🏗️", desc: "Workspaces & commercial units", color: "from-green-500 to-green-700" },
    { key: "other",     label: t("types.others"),     emoji: "🏘️", desc: "Shops, halls & more",           color: "from-orange-500 to-orange-700" },
  ];

  const [cities, setCities]         = useState([]);
  const [grouped, setGrouped]       = useState(null);
  const [loading, setLoading]       = useState(true);
  const [searchCity, setSearchCity] = useState("");
  const [searchType, setSearchType] = useState("");
  const [groupCity, setGroupCity]   = useState({ house: "", apartment: "", office: "", other: "" });

  useEffect(() => {
    Promise.all([
      citiesAPI.list(),
      propertiesAPI.grouped({}),
    ]).then(([c, g]) => {
      setCities(c.data.data || []);
      setGrouped(g.data.data);
    }).finally(() => setLoading(false));
  }, []);

  // Global search → /properties
  const handleGlobalSearch = () => {
    const p = new URLSearchParams();
    if (searchCity) p.set("city_id", searchCity);
    if (searchType) p.set("type", searchType);
    navigate(`/properties?${p.toString()}`);
  };

  // Per-group search → /properties?type=X&city_id=Y
  const handleGroupSearch = async (type) => {
    const p = new URLSearchParams({ type });
    if (groupCity[type]) p.set("city_id", groupCity[type]);
    navigate(`/properties?${p.toString()}`);
  };

  // Reload grouped when a group city filter changes
  const loadGrouped = (cityId) => {
    propertiesAPI.grouped(cityId ? { city_id: cityId } : {})
      .then(({ data }) => setGrouped(data.data));
  };

  const groupData = {
    house:     grouped?.houses     || [],
    apartment: grouped?.apartments || [],
    office:    grouped?.offices    || [],
    other:     grouped?.others     || [],
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-primary-300 rounded-full blur-3xl" />
        </div>

        <div className="relative page-container py-20 md:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <span>🇪🇹</span> Ethiopia's #1 Rental Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-5">
              {t("home.heroTitle")}
              <span className="block text-yellow-300">{t("home.heroSubtitle")}</span>
            </h1>
            <p className="text-primary-200 text-lg mb-10 max-w-xl mx-auto">
              {t("home.heroDesc")}
            </p>

            {/* Global Search Bar */}
            <div className="bg-white rounded-2xl p-3 shadow-2xl flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto">
              <div className="flex-1">
                <CitySearchDropdown
                  value={searchCity}
                  onChange={setSearchCity}
                  placeholder="Search city..."
                  className="w-full"
                />
              </div>
              <div className="flex-1 flex items-center gap-2 px-3 py-1 border-t sm:border-t-0 sm:border-l border-gray-100">
                <Building2 size={18} className="text-gray-400 flex-shrink-0" />
                <select className="w-full text-sm text-gray-700 bg-transparent outline-none"
                  value={searchType} onChange={e => setSearchType(e.target.value)}>
                  <option value="">All Types</option>
                  {TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
              <button onClick={handleGlobalSearch} className="btn-primary px-8 py-2.5 rounded-xl flex-shrink-0">
                <Search size={18} /> {t("home.searchBtn")}
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative page-container pb-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[["500+","Properties Listed"],["10+","Cities Covered"],["1,200+","Happy Tenants"],["100%","Verified"]].map(([v,l]) => (
              <div key={l}><p className="text-2xl font-extrabold text-white">{v}</p><p className="text-primary-300 text-sm">{l}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Property Type Cards ───────────────────────────────────── */}
      <section className="page-container py-10">
        <h2 className="section-title text-center mb-6">{t("home.browseByType")}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {TYPES.map(({ key, label, emoji, desc, color }) => (
            <button key={key} onClick={() => navigate(`/properties?type=${key}`)}
              className={`card card-hover bg-gradient-to-br ${color} text-white p-6 text-left group`}>
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{emoji}</div>
              <div className="font-bold text-lg">{label}</div>
              <div className="text-white/70 text-xs mt-1">{desc}</div>
              <div className="text-white/60 text-xs mt-2 font-semibold">
                {groupData[key].length}+ listings →
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ── Grouped Sections ─────────────────────────────────────── */}
      {loading ? (
        <div className="page-container py-10"><LoadingSpinner text="Loading properties..." /></div>
      ) : (
        TYPES.map(({ key, label, emoji }) => {
          const items = groupData[key];
          return (
            <section key={key} className="page-container py-8 border-t border-gray-100">
              {/* Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{emoji}</span>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{label}</h2>
                    <p className="text-xs text-gray-400">{items.length} available</p>
                  </div>
                </div>

                {/* Per-group City Search - popup dropdown */}
                <div className="flex items-center gap-2 flex-wrap">
                  <CitySearchDropdown
                    value={groupCity[key]}
                    onChange={val => {
                      setGroupCity(prev => ({ ...prev, [key]: val }));
                      loadGrouped(val);
                    }}
                    placeholder="Filter by city..."
                    className="w-48"
                  />
                  <button onClick={() => handleGroupSearch(key)} className="btn-secondary text-sm">
                    <Search size={13} /> {t("home.searchBtn")}
                  </button>
                  <button onClick={() => navigate(`/properties?type=${key}`)}
                    className="btn-ghost text-sm flex items-center gap-1">
                    {t("home.viewAll")} <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Cards */}
              {items.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl text-gray-400 border border-dashed border-gray-200">
                  <span className="text-4xl block mb-2">{emoji}</span>
                  <p className="font-medium">No {label.toLowerCase()} available yet</p>
                  {groupCity[key] && (
                    <button onClick={() => {
                      setGroupCity(prev => ({ ...prev, [key]: "" }));
                      loadGrouped("");
                    }} className="text-primary-600 text-sm hover:underline mt-2 block">
                      Clear city filter
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {items.map(p => <PropertyCard key={p.id} property={p} />)}
                </div>
              )}
            </section>
          );
        })
      )}

      {/* ── Why Us ────────────────────────────────────────────────── */}
      <section className="bg-primary-900 text-white py-16 mt-8">
        <div className="page-container">
          <h2 className="text-3xl font-bold text-center mb-10">{t("home.whyChoose")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: t("home.verified"),    desc: t("home.verifiedDesc") },
              { icon: Star,   title: t("home.etbPricing"),  desc: t("home.etbDesc") },
              { icon: Clock,  title: t("home.easyBooking"), desc: t("home.easyDesc") },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center">
                <div className="w-14 h-14 bg-primary-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Icon size={26} className="text-primary-200" />
                </div>
                <h3 className="font-bold text-lg mb-2">{title}</h3>
                <p className="text-primary-300 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
