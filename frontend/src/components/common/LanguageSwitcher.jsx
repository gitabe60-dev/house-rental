import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useLang } from "../../context/LanguageContext";

const LANGUAGES = [
  {
    code:   "en",
    name:   "English",
    native: "English",
    flag:   "🇬🇧",        // UK flag for English
    short:  "EN",
  },
  {
    code:   "am",
    name:   "Amharic",
    native: "አማርኛ",
    flag:   "🇪🇹",        // Ethiopian flag for Amharic
    short:  "AM",
  },
];

export default function LanguageSwitcher({ compact = false }) {
  const { lang, switchLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const current = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-1.5 transition-all rounded-xl border font-semibold ${
          compact
            ? "px-2.5 py-1.5 text-xs bg-white border-gray-200 hover:border-primary-300 hover:bg-primary-50 text-gray-700"
            : "px-3 py-2 text-sm bg-white border-gray-200 hover:border-primary-300 hover:bg-primary-50 text-gray-700 shadow-sm"
        }`}
        title="Change language / ቋንቋ ቀይር"
      >
        <span className="text-base leading-none">{current.flag}</span>
        {!compact && (
          <span className="hidden sm:block">{current.native}</span>
        )}
        <span className={compact ? "" : "hidden sm:block text-gray-400 text-xs font-normal"}>
          {compact && current.short}
        </span>
        <ChevronDown
          size={12}
          className={`text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[200] animate-[fadeIn_0.1s_ease]">
          {/* Header */}
          <div className="px-4 py-2.5 border-b border-gray-50">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Language / ቋንቋ
            </p>
          </div>

          {/* Options */}
          {LANGUAGES.map(language => (
            <button
              key={language.code}
              onClick={() => { switchLang(language.code); setOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                lang === language.code
                  ? "bg-primary-50 text-primary-800"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {/* Flag */}
              <span className="text-2xl leading-none">{language.flag}</span>

              {/* Names */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold leading-tight ${lang === language.code ? "text-primary-800" : "text-gray-800"}`}>
                  {language.native}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{language.name}</p>
              </div>

              {/* Selected check */}
              {lang === language.code && (
                <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check size={12} className="text-white" />
                </div>
              )}
            </button>
          ))}

          {/* Footer note */}
          <div className="px-4 py-2 border-t border-gray-50 bg-gray-50">
            <p className="text-[10px] text-gray-400 text-center">
              🇪🇹 Amharic support for all pages
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
