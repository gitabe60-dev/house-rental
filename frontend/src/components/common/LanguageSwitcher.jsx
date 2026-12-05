import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useLang } from "../../context/LanguageContext";

const LANGUAGES = [
  { code: "en", label: "English",  native: "English", flag: "🇬🇧" },
  { code: "am", label: "Amharic",  native: "አማርኛ",   flag: "🇪🇹" },
];

export default function LanguageSwitcher({ compact = false }) {
  const { lang, switchLang } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const current = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-xl hover:border-primary-300 hover:bg-primary-50 transition-colors text-sm font-semibold text-gray-700 shadow-sm"
        title="Change language / ቋንቋ ቀይር"
      >
        <span className="text-base leading-none">{current.flag}</span>
        <span className="hidden sm:block">{current.native}</span>
        <ChevronDown size={12} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[200]">
          <div className="px-4 py-2.5 border-b border-gray-50 bg-gray-50">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Language / ቋንቋ</p>
          </div>
          {LANGUAGES.map(language => (
            <button key={language.code} type="button"
              onClick={() => { switchLang(language.code); setOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-primary-50 transition-colors ${
                lang === language.code ? "bg-primary-50 text-primary-800" : "text-gray-700"
              }`}>
              <span className="text-2xl leading-none">{language.flag}</span>
              <div className="flex-1 text-left">
                <p className="text-sm font-bold">{language.native}</p>
                <p className="text-xs text-gray-400">{language.label}</p>
              </div>
              {lang === language.code && (
                <div className="w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                  <Check size={12} className="text-white" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
