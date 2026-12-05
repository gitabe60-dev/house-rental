import { createContext, useContext, useState, useCallback } from "react";

const LanguageContext = createContext(null);

// Safe translations - only key translations, no crash risk
const TR = {
  en: {
    home: "Home", properties: "Properties", houses: "Houses",
    apartments: "Apartments", offices: "Offices", others: "Others",
    signIn: "Sign In", getStarted: "Get Started", signOut: "Sign Out",
    dashboard: "Dashboard", favorites: "Favorites", profile: "Profile", settings: "Settings",
    search: "Search", bookNow: "Book Now", perMonth: "per month",
    available: "Available", notAvailable: "Not Available", verified: "Verified",
    allTypes: "All Types", allCities: "All Cities", filterCity: "Filter by city...",
    browseByType: "Browse by Property Type",
    whyChoose: "Why Choose RentEt?",
    heroTitle: "Find Your Perfect", heroSub: "Rental in Ethiopia",
    heroDesc: "Browse verified houses, apartments, and offices across all major Ethiopian cities. Prices in ETB.",
    verifiedListings: "Verified Listings", etbPricing: "ETB Pricing", easyBooking: "Easy 3-Step Booking",
    viewAll: "View All", clearFilter: "Clear city filter",
    language: "Language",
  },
  am: {
    home: "ዋና ገጽ", properties: "ቤቶች", houses: "ቤቶች",
    apartments: "አፓርትመንቶች", offices: "ቢሮዎች", others: "ሌሎች",
    signIn: "ግባ", getStarted: "ጀምር", signOut: "ውጣ",
    dashboard: "ዳሽቦርድ", favorites: "ተወዳጆች", profile: "መገለጫ", settings: "ቅንብሮች",
    search: "ፈልግ", bookNow: "አሁን ቀጥር", perMonth: "በወር",
    available: "ዝግጁ", notAvailable: "አልተገኘም", verified: "ተረጋግጧል",
    allTypes: "ሁሉም ዓይነቶች", allCities: "ሁሉም ከተሞች", filterCity: "በከተማ ማጣሪያ...",
    browseByType: "በቤት ዓይነት ያስሱ",
    whyChoose: "ለምን ሬንትEt?",
    heroTitle: "ፍጹሙን ቤትዎን", heroSub: "በኢትዮጵያ ያግኙ",
    heroDesc: "በኢትዮጵያ ዋና ዋና ከተሞች ያሉ ቤቶች፣ አፓርትመንቶችና ቢሮዎችን ያስሱ። ዋጋ በብር።",
    verifiedListings: "የተረጋገጡ ቤቶች", etbPricing: "ዋጋ በብር", easyBooking: "ቀላል 3 ደረጃ ቡኪንግ",
    viewAll: "ሁሉም ይመልከቱ", clearFilter: "የከተማ ማጣሪያ አጽዳ",
    language: "ቋንቋ",
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(
    () => { try { return localStorage.getItem("lang") || "en"; } catch { return "en"; } }
  );

  const switchLang = useCallback((code) => {
    setLang(code);
    try { localStorage.setItem("lang", code); } catch {}
  }, []);

  // Safe t() — never throws, always returns a string
  const t = useCallback((key) => {
    try {
      return TR[lang]?.[key] || TR["en"]?.[key] || key;
    } catch {
      return key;
    }
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, switchLang, t, isAmharic: lang === "am" }}>
      {children}
    </LanguageContext.Provider>
  );
}

// Safe hook — returns fallback if used outside provider
export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Safe fallback — never crashes
    return {
      lang: "en",
      switchLang: () => {},
      t: (key) => key,
      isAmharic: false,
    };
  }
  return ctx;
};
