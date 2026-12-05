import { Link } from "react-router-dom";
import { Phone, Mail, MapPin, Home } from "lucide-react";
import { useLang } from "../../context/LanguageContext";

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="bg-gray-900 text-gray-300 mt-20">
      <div className="page-container py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center shadow-sm">
                <Home size={18} className="text-white" />
              </div>
              <span className="font-black text-lg text-white">
                Rent<span className="text-primary-400">Et</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed text-gray-400">
              Ethiopia's premier rental management platform. Find houses, apartments, and offices across all major cities.
            </p>
          </div>

          {/* Property Types */}
          <div>
            <h4 className="font-semibold text-white mb-4">Browse Properties</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                [t("houses"),     "/properties?type=house"],
                [t("apartments"), "/properties?type=apartment"],
                [t("offices"),    "/properties?type=office"],
                [t("others"),     "/properties?type=other"],
              ].map(([label, path]) => (
                <li key={path}>
                  <Link to={path} className="hover:text-primary-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              {[
                ["Register",    "/register"],
                [t("signIn"),   "/login"],
                ["Support",     "/support"],
                [t("favorites"),"/favorites"],
              ].map(([label, path]) => (
                <li key={path}>
                  <Link to={path} className="hover:text-primary-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold text-white mb-4">Contact Us</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2"><MapPin size={14} className="text-primary-400 flex-shrink-0" /> Addis Ababa, Ethiopia</li>
              <li className="flex items-center gap-2"><Phone size={14} className="text-primary-400 flex-shrink-0" /> +251 911 000 000</li>
              <li className="flex items-center gap-2"><Mail size={14} className="text-primary-400 flex-shrink-0" /> support@rentet.et</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4">
        <div className="page-container flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-gray-500">
          <span>© 2024 RentEt. All rights reserved.</span>
          <span>Prices in Ethiopian Birr (ETB)</span>
        </div>
      </div>
    </footer>
  );
}
