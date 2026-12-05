import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronRight, Star, Shield, Clock, MapPin, Building2 } from "lucide-react";
import { propertiesAPI } from "../../api";
import PropertyCard from "../../components/common/PropertyCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import CitySearchDropdown from "../../components/common/CitySearchDropdown";
import { useLang } from "../../context/LanguageContext";

// TYPES must be a function so it uses translated labels safely inside the component
const PROPERTY_TYPES = [
  { key: "house",     emoji: "🏠", color: "from-blue-500 to-blue-700" },
  { key: "apartment", emoji: "🏢", color: "from-purple-500 to-purple-700" },
  { key: "office",    emoji: "🏗️", color: "from-green-500 to-green-700" },
  { key: "other",     emoji: "🏘️", color: "from-orange-500 to-orange-700" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { t } = useLang();

  const [grouped,    setGrouped]    = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [searchCity, setSearchCity] = useState("");
  const [searchType, setSearchType] = useState("");
  const [groupCity,  setGroupCity]  = useState({ house:"", apartment:"", office:"", other:"" });

  useEffect(() => {
    propertiesAPI.grouped({})
      .then(({ data }) => setGrouped(data.data))
      .finally(() => setLoading(false));
  }, []);

  const handleGlobalSearch = () => {
    const p = new URLSearchParams();
    if (searchCity) p.set("city_id", searchCity);
    if (searchType) p.set("type", searchType);
    navigate(`/properties?${p.toString()}`);
  };

  const handleGroupSearch = (type) => {
    const p = new URLSearchParams({ type });
    if (groupCity[type]) p.set("city_id", groupCity[type]);
    navigate(`/properties?${p.toString()}`);
  };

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

  // Type labels using t() safely inside component
  const typeLabel = {
    house:     t("houses"),
    apartment: t("apartments"),
    office:    t("offices"),
    other:     t("others"),
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-primary-300 rounded-full blur-3xl" />
        </div>

        <div className="relative page-container py-20 md:py-28">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              🇪🇹 Ethiopia's #1 Rental Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-5">
              {t("heroTitle")}
              <span className="block text-yellow-300">{t("heroSub")}</span>
            </h1>
            <p className="text-primary-200 text-lg mb-10 max-w-xl mx-auto">
              {t("heroDesc")}
            </p>

            {/* Search Bar */}
            <div className="bg-white rounded-2xl p-3 shadow-2xl flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto">
              <div className="flex-1">
                <CitySearchDropdown
                  value={searchCity}
                  onChange={setSearchCity}
                  placeholder={t("allCities")}
                />
              </div>
              <div className="flex-1 flex items-center gap-2 px-3 py-1 border-t sm:border-t-0 sm:border-l border-gray-100">
                <Building2 size={18} className="text-gray-400 flex-shrink-0" />
                <select className="w-full text-sm text-gray-700 bg-transparent outline-none"
                  value={searchType} onChange={e => setSearchType(e.target.value)}>
                  <option value="">{t("allTypes")}</option>
                  {PROPERTY_TYPES.map(tp => (
                    <option key={tp.key} value={tp.key}>{tp.emoji} {typeLabel[tp.key]}</option>
                  ))}
                </select>
              </div>
              <button onClick={handleGlobalSearch} className="btn-primary px-8 py-2.5 rounded-xl flex-shrink-0">
                <Search size={18} /> {t("search")}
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

      {/* Type Cards */}
      <section className="page-container py-10">
        <h2 className="section-title text-center mb-6">{t("browseByType")}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {PROPERTY_TYPES.map(tp => (
            <button key={tp.key}
              onClick={() => navigate(`/properties?type=${tp.key}`)}
              className={`card card-hover bg-gradient-to-br ${tp.color} text-white p-6 text-left group`}>
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">{tp.emoji}</div>
              <div className="font-bold text-lg">{typeLabel[tp.key]}</div>
              <div className="text-white/70 text-xs mt-1">{(groupData[tp.key] || []).length}+ listings</div>
            </button>
          ))}
        </div>
      </section>

      {/* Grouped Sections */}
      {loading ? (
        <div className="page-container py-10"><LoadingSpinner text="Loading properties..." /></div>
      ) : (
        PROPERTY_TYPES.map(tp => {
          const items = groupData[tp.key] || [];
          const label = typeLabel[tp.key];
          return (
            <section key={tp.key} className="page-container py-8 border-t border-gray-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{tp.emoji}</span>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{label}</h2>
                    <p className="text-xs text-gray-400">{items.length} available</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CitySearchDropdown
                    value={groupCity[tp.key]}
                    onChange={val => {
                      setGroupCity(prev => ({ ...prev, [tp.key]: val }));
                      loadGrouped(val);
                    }}
                    placeholder={t("filterCity")}
                    className="w-44"
                  />
                  <button onClick={() => handleGroupSearch(tp.key)} className="btn-secondary text-sm">
                    <Search size={13} /> {t("search")}
                  </button>
                  <button onClick={() => navigate(`/properties?type=${tp.key}`)}
                    className="btn-ghost text-sm flex items-center gap-1">
                    {t("viewAll")} <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl text-gray-400 border border-dashed border-gray-200">
                  <span className="text-4xl block mb-2">{tp.emoji}</span>
                  <p className="font-medium">No {label.toLowerCase()} available yet</p>
                  {groupCity[tp.key] && (
                    <button onClick={() => { setGroupCity(p => ({ ...p, [tp.key]: "" })); loadGrouped(""); }}
                      className="text-primary-600 text-sm hover:underline mt-2 block">
                      {t("clearFilter")}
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

      {/* Why Us */}
      <section className="bg-primary-900 text-white py-16 mt-8">
        <div className="page-container">
          <h2 className="text-3xl font-bold text-center mb-10">{t("whyChoose")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, title: t("verifiedListings"),  desc: "Every property verified by our city sub-admins." },
              { icon: Star,   title: t("etbPricing"),        desc: "Transparent pricing in Ethiopian Birr — no hidden fees." },
              { icon: Clock,  title: t("easyBooking"),       desc: "Select → Book → Pay. Confirmed within 24 hours." },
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
