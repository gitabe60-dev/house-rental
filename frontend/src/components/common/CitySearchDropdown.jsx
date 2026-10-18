import { useState, useEffect, useRef } from "react";
import { MapPin, Search, X, ChevronDown } from "lucide-react";
import { citiesAPI } from "../../api";

export default function CitySearchDropdown({ value, onChange, placeholder = "All Cities", className = "" }) {
  const [cities, setCities]     = useState([]);
  const [open, setOpen]         = useState(false);
  const [query, setQuery]       = useState("");
  const [selected, setSelected] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    citiesAPI.list().then(({ data }) => setCities(data.data || []));
  }, []);

  // sync selected label when value changes externally
  useEffect(() => {
    if (!value) { setSelected(null); return; }
    const found = cities.find(c => c.id === value);
    if (found) setSelected(found);
  }, [value, cities]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = cities.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    c.region.toLowerCase().includes(query.toLowerCase())
  );

  const select = (city) => {
    setSelected(city);
    onChange(city.id);
    setOpen(false);
    setQuery("");
  };

  const clear = (e) => {
    e.stopPropagation();
    setSelected(null);
    onChange("");
    setQuery("");
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Trigger */}
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-left hover:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition-colors">
        <MapPin size={16} className={selected ? "text-primary-600" : "text-gray-400"} />
        <span className={`flex-1 text-sm truncate ${selected ? "text-gray-800 font-medium" : "text-gray-400"}`}>
          {selected ? `${selected.name}, ${selected.region}` : placeholder}
        </span>
        {selected ? (
          <button type="button" onClick={clear} className="text-gray-400 hover:text-red-500 transition-colors">
            <X size={14} />
          </button>
        ) : (
          <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {/* Popup Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden min-w-[220px]">
          {/* Search inside dropdown */}
          <div className="p-3 border-b border-gray-50">
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2">
              <Search size={14} className="text-gray-400 flex-shrink-0" />
              <input
                autoFocus
                className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400"
                placeholder="Search city..."
                value={query}
                onChange={e => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} className="text-gray-400 hover:text-gray-600">
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* City List */}
          <div className="max-h-56 overflow-y-auto py-1">
            {/* "All Cities" option */}
            <button type="button"
              onClick={() => { setSelected(null); onChange(""); setOpen(false); setQuery(""); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-primary-50 transition-colors ${!value ? "bg-primary-50 text-primary-700 font-semibold" : "text-gray-600"}`}>
              <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                <MapPin size={12} className="text-gray-500" />
              </div>
              All Cities
            </button>

            {filtered.length === 0 ? (
              <div className="px-4 py-6 text-center text-gray-400 text-sm">No cities match "{query}"</div>
            ) : (
              filtered.map(city => (
                <button type="button" key={city.id} onClick={() => select(city)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-primary-50 transition-colors ${value === city.id ? "bg-primary-50 text-primary-700" : "text-gray-700"}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${value === city.id ? "bg-primary-600" : "bg-gray-100"}`}>
                    <MapPin size={11} className={value === city.id ? "text-white" : "text-gray-500"} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{city.name}</p>
                    <p className="text-xs text-gray-400 truncate">{city.region}</p>
                  </div>
                  {value === city.id && (
                    <span className="ml-auto w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-[10px]">✓</span>
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
