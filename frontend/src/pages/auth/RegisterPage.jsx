import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle, Home } from "lucide-react";
import FormField from "../../components/common/FormField";
import {
  validateFullName, validateEmail, validatePassword,
  validateConfirmPassword, validateEthiopianPhone,
  validateForm, hasErrors
} from "../../utils/validators";

// Password strength
const strength = (pw) => {
  if (!pw) return { score: 0, label: "", color: "" };
  let s = 0;
  if (pw.length >= 6)           s++;
  if (pw.length >= 10)          s++;
  if (/[A-Z]/.test(pw))         s++;
  if (/[0-9]/.test(pw))         s++;
  if (/[^a-zA-Z0-9]/.test(pw))  s++;
  const map = [
    { score:0, label:"",           color:"",                   text:"" },
    { score:1, label:"Weak",       color:"bg-red-500",         text:"text-red-600" },
    { score:2, label:"Fair",       color:"bg-amber-500",       text:"text-amber-600" },
    { score:3, label:"Good",       color:"bg-blue-500",        text:"text-blue-600" },
    { score:4, label:"Strong",     color:"bg-primary-500",     text:"text-primary-600" },
    { score:5, label:"Very Strong",color:"bg-primary-600",     text:"text-primary-700" },
  ];
  return map[s] || map[4];
};

export default function RegisterPage() {
  const [form,    setForm]    = useState({ full_name:"", email:"", phone:"", password:"", confirm:"" });
  const [touched, setTouched] = useState({});
  const [show,    setShow]    = useState({ password: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  // Detect if user was mid-booking
  const pendingBooking = (() => {
    try { return JSON.parse(sessionStorage.getItem("pending_booking") || "null"); } catch { return null; }
  })();

  const errors = validateForm({
    full_name: validateFullName(form.full_name),
    email:     validateEmail(form.email),
    phone:     validateEthiopianPhone(form.phone, false),
    password:  validatePassword(form.password),
    confirm:   validateConfirmPassword(form.password, form.confirm),
  });

  const touch    = (k) => setTouched(t => ({ ...t, [k]: true }));
  const touchAll = () => setTouched({ full_name:true, email:true, phone:true, password:true, confirm:true });
  const update   = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setServerError(""); };
  const fp       = (k) => ({ error: errors[k], touched: !!touched[k], showSuccess: true });

  const pw = strength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    touchAll();
    if (hasErrors(errors)) return;
    setLoading(true);
    localStorage.clear();
    setServerError("");

    // Try proxy first, fall back to direct backend URL
    const urls = ["/api/v1/auth/register", "http://localhost:8080/api/v1/auth/register"];
    let res, data;
    for (const url of urls) {
      try {
        res  = await fetch(url, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: form.full_name.trim(),
            email:     form.email.trim().toLowerCase(),
            phone:     form.phone.trim() || undefined,
            password:  form.password,
          }),
        });
        data = await res.json();
        break; // success — stop trying
      } catch {
        if (url === urls[urls.length - 1]) {
          // Both URLs failed — genuine network issue
          setServerError("Cannot connect to server. Make sure the backend is running on port 8080.");
          setLoading(false);
          return;
        }
        // Try next URL
      }
    }

    if (!res.ok || !data.success) {
      setServerError(data.error || "Registration failed. Please try again.");
      setLoading(false);
      return;
    }

    const { access_token, refresh_token, user } = data.data;
    localStorage.setItem("access_token",  access_token);
    localStorage.setItem("refresh_token", refresh_token);
    localStorage.setItem("user",          JSON.stringify(user));

    // Check if user was in a booking flow before registering
    const pendingBooking = sessionStorage.getItem("pending_booking");
    if (pendingBooking) {
      window.location.href = "/booking/new?restore=1";
      return;
    }
    const pendingPayment = sessionStorage.getItem("pending_payment");
    if (pendingPayment) {
      window.location.href = "/payment/new?restore=1";
      return;
    }
    window.location.href = "/dashboard";
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-gray-50">

      {/* ── Left brand panel — same primary-blue as Login ── */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 relative overflow-hidden flex-col items-center justify-center p-10">
        {/* Same decorative blobs as Login */}
        <div className="absolute -top-16 -left-16 w-64 h-64 bg-primary-600/40 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-blue-600/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />

        <div className="relative z-10 text-center">
          {/* Same RentEt logo as Login */}
          <div className="w-24 h-24 bg-white/15 backdrop-blur-sm rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/25 shadow-2xl">
            <Home size={40} className="text-white" />
          </div>
          <h1 className="text-5xl font-black text-white mb-1 tracking-tight">
            Rent<span className="text-primary-300">Et</span>
          </h1>
          <p className="text-primary-200 text-base mb-10">Ethiopia's #1 Rental Platform</p>

          {pendingBooking?.property ? (
            /* Show booking progress steps when mid-booking */
            <div className="text-left max-w-xs mx-auto space-y-3">
              <p className="text-white/80 text-xs font-bold uppercase tracking-widest mb-4">Your booking steps</p>
              {[
                { step:"1", icon:"✅", label:"Selected property",    done:true  },
                { step:"2", icon:"✅", label:"Chose dates & room",    done:true  },
                { step:"3", icon:"🔄", label:"Create account",        done:false, active:true },
                { step:"4", icon:"🪪", label:"Upload your ID",        done:false },
                { step:"5", icon:"💳", label:"Choose payment method", done:false },
                { step:"6", icon:"🎉", label:"Booking confirmed!",    done:false },
              ].map(({ step, icon, label, done, active }) => (
                <div key={step} className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all ${
                  active ? "bg-white/20 border-white/40 shadow-lg scale-105" :
                  done   ? "bg-white/10 border-white/20 opacity-80" :
                           "bg-white/5  border-white/10 opacity-50"
                }`}>
                  <span className="text-lg flex-shrink-0">{icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold ${active ? "text-white" : done ? "text-white/80" : "text-white/50"}`}>{label}</p>
                  </div>
                  {active && <span className="text-xs bg-white text-primary-700 font-black px-2 py-0.5 rounded-full flex-shrink-0">NOW</span>}
                </div>
              ))}
            </div>
          ) : (
            /* Default feature list */
            <div className="space-y-3 text-left max-w-xs mx-auto">
              {[
                ["🔍", "Browse 500+ verified properties"],
                ["📅", "Book from 1 month minimum"],
                ["💰", "Transparent ETB pricing"],
                ["📱", "Telebirr, CBE & 5 more methods"],
                ["🛡️", "Verified listings only"],
              ].map(([icon, text]) => (
                <div key={text} className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/20">
                  <span className="text-lg">{icon}</span>
                  <span className="text-white/90 text-sm font-medium">{text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right: Register form ── */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto py-8">
        <div className="w-full max-w-md">

          {/* Mobile-only logo — same as Login */}
          <div className="lg:hidden text-center mb-7">
            <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
              <Home size={26} className="text-white" />
            </div>
            <h1 className="text-2xl font-black text-gray-900">
              Rent<span className="text-primary-600">Et</span>
            </h1>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-black text-gray-900">Create your account</h2>
              <p className="text-gray-500 text-sm mt-1">
                {pendingBooking?.property
                  ? "One more step — create your free account to complete your booking."
                  : "Join RentEt and find your perfect rental"}
              </p>
            </div>

            {/* Booking context banner */}
            {pendingBooking?.property && (
              <div className="mb-5 bg-primary-50 border-2 border-primary-200 rounded-2xl p-4">
                <p className="text-xs font-black text-primary-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  🏠 You're booking
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                    <img
                      src={pendingBooking.property.primary_image
                        ? (pendingBooking.property.primary_image.startsWith("http")
                            ? pendingBooking.property.primary_image
                            : `http://localhost:8080${pendingBooking.property.primary_image}`)
                        : "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-primary-900 text-sm truncate">{pendingBooking.property.title}</p>
                    <p className="text-xs text-primary-600 mt-0.5">{pendingBooking.property.city_name}</p>
                    <p className="text-xs text-primary-500">{pendingBooking.checkIn} → {pendingBooking.checkOut}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="text-xs text-primary-400 font-semibold">Total</p>
                    <p className="text-sm font-black text-primary-700">
                      {pendingBooking.calc?.total_amount
                        ? `ETB ${Number(pendingBooking.calc.total_amount).toLocaleString()}`
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2 text-xs text-green-700 font-medium">
                  <span>✅</span>
                  After creating your account you'll go straight to upload your ID and confirm the booking — no need to search again.
                </div>
              </div>
            )}

            {/* Server error */}
            {serverError && (
              <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
                <AlertCircle size={15} className="flex-shrink-0" />
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">

              <FormField label="Full Name" required {...fp("full_name")}
                hint="Letters only — no numbers or special characters">
                <input className="input-field h-12" placeholder="e.g. Abebe Kebede"
                  value={form.full_name} onChange={update("full_name")} onBlur={() => touch("full_name")}
                  autoComplete="name" autoFocus />
              </FormField>

              <FormField label="Email Address" required {...fp("email")}>
                <input type="email" className="input-field h-12" placeholder="you@example.com"
                  value={form.email} onChange={update("email")} onBlur={() => touch("email")}
                  autoComplete="email" />
              </FormField>

              <FormField label="Phone Number (optional)" {...fp("phone")}
                hint="Ethiopian mobile only — +251912345678 or 0912345678">
                <input type="tel" className="input-field h-12" placeholder="+251 9XX XXX XXX"
                  value={form.phone} onChange={update("phone")} onBlur={() => touch("phone")}
                  autoComplete="tel" />
              </FormField>

              {/* Password with strength meter */}
              <div className="space-y-1.5">
                <FormField label="Password" required {...fp("password")}
                  hint="At least 6 characters with letters and numbers">
                  <div className="relative">
                    <input type={show.password ? "text" : "password"}
                      className="input-field h-12 pr-11"
                      placeholder="Min 6 characters with a number"
                      value={form.password} onChange={update("password")} onBlur={() => touch("password")}
                      autoComplete="new-password" />
                    <button type="button" tabIndex={-1}
                      onClick={() => setShow(s => ({ ...s, password: !s.password }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600 transition-colors p-1">
                      {show.password ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </FormField>

                {/* Strength bar */}
                {form.password && (
                  <div>
                    <div className="flex gap-1 mb-1">
                      {[1,2,3,4,5].map(i => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                          i <= pw.score ? pw.color : "bg-gray-200"
                        }`} />
                      ))}
                    </div>
                    <p className={`text-xs font-bold ${pw.text}`}>
                      Strength: {pw.label}
                    </p>
                  </div>
                )}
              </div>

              <FormField label="Confirm Password" required {...fp("confirm")}>
                <div className="relative">
                  <input type={show.confirm ? "text" : "password"}
                    className="input-field h-12 pr-11"
                    placeholder="Re-enter your password"
                    value={form.confirm} onChange={update("confirm")} onBlur={() => touch("confirm")}
                    autoComplete="new-password" />
                  <button type="button" tabIndex={-1}
                    onClick={() => setShow(s => ({ ...s, confirm: !s.confirm }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600 transition-colors p-1">
                    {show.confirm ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </FormField>

              {/* Progress tracker */}
              <div className="bg-gray-50 rounded-2xl p-3.5">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2.5">
                  Setup progress
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    ["Name",     !errors.full_name && !!form.full_name],
                    ["Email",    !errors.email     && !!form.email],
                    ["Phone",    !errors.phone],
                    ["Password", !errors.password  && !!form.password],
                    ["Confirm",  !errors.confirm   && !!form.confirm],
                  ].map(([label, ok]) => (
                    <div key={label} className="text-center">
                      <div className={`w-7 h-7 rounded-xl flex items-center justify-center mx-auto mb-1 transition-all duration-300 ${
                        ok ? "bg-primary-600 shadow-sm shadow-primary-200" : "bg-gray-200"
                      }`}>
                        {ok
                          ? <CheckCircle size={14} className="text-white" />
                          : <div className="w-2 h-2 rounded-full bg-gray-400" />
                        }
                      </div>
                      <p className={`text-[9px] font-bold leading-tight ${ok ? "text-primary-600" : "text-gray-400"}`}>
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit — same primary blue as Login */}
              <button type="submit" disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-primary-200">
                {loading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <><UserPlus size={18} /> Create Account</>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-gray-400 font-semibold">Already have an account?</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* Sign In link — same style as Register link on Login page */}
            <Link to="/login"
              className="w-full h-11 flex items-center justify-center gap-2 border-2 border-primary-200 text-primary-700 font-bold rounded-xl hover:bg-primary-50 hover:border-primary-400 transition-all text-sm">
              Sign in to your account →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
