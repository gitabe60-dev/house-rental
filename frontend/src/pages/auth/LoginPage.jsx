import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, LogIn, AlertCircle, ArrowRight, Home } from "lucide-react";
import FormField from "../../components/common/FormField";
import { validateEmail, validateRequired } from "../../utils/validators";

export default function LoginPage() {
  const [email,    setEmail]    = useState("superadmin@houserent.et");
  const [password, setPassword] = useState("Admin@1212");
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [touched,  setTouched]  = useState({ email: false, password: false });

  // Detect if user was in the middle of booking
  const pendingBooking = (() => {
    try { return JSON.parse(sessionStorage.getItem("pending_booking") || "null"); } catch { return null; }
  })();

  const emailErr    = validateEmail(email);
  const passwordErr = validateRequired(password, "Password");

  const touch = (k) => setTouched(t => ({ ...t, [k]: true }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    setError("");
    if (emailErr || passwordErr) return;
    setLoading(true);
    localStorage.clear();

    // Try proxy first, fall back to direct backend URL
    const urls = ["/api/v1/auth/login", "http://localhost:8080/api/v1/auth/login"];
    let res, data;
    for (const url of urls) {
      try {
        res  = await fetch(url, {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        data = await res.json();
        break;
      } catch {
        if (url === urls[urls.length - 1]) {
          setError("Cannot connect to server. Make sure the backend is running on port 8080.");
          setLoading(false);
          return;
        }
      }
    }

    if (!res.ok || !data.success) {
      setError(
        res.status === 429 ? "Too many attempts. Wait 1 minute." :
        res.status === 403 ? "Account locked. Contact support." :
        data.error || "Invalid email or password."
      );
      setLoading(false);
      return;
    }

    const { access_token, refresh_token, user } = data.data;
    localStorage.setItem("access_token",  access_token);
    localStorage.setItem("refresh_token", refresh_token);
    localStorage.setItem("user",          JSON.stringify(user));

    const pendingBooking = sessionStorage.getItem("pending_booking");
    if (pendingBooking && user.role === "user") {
      window.location.href = "/booking/new?restore=1";
      return;
    }
    const pendingPayment = sessionStorage.getItem("pending_payment");
    if (pendingPayment && user.role === "user") {
      sessionStorage.removeItem("pending_payment");
      window.location.href = "/payment/new?restore=1";
      return;
    }
    const dest = { super_admin: "/admin/super", sub_admin: "/admin/sub", owner: "/admin/owner" }[user.role] || "/dashboard";
    window.location.href = dest;
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-gray-50">

      {/* ── Left brand panel ── */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 relative overflow-hidden flex-col items-center justify-center p-10">
        {/* Decorative blobs */}
        <div className="absolute -top-16 -left-16 w-64 h-64 bg-primary-600/40 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-blue-600/30 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />

        <div className="relative z-10 text-center">
          {/* Brand logo */}
          <div className="w-24 h-24 bg-white/15 backdrop-blur-sm rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/25 shadow-2xl">
            <Home size={40} className="text-white" />
          </div>
          <h1 className="text-5xl font-black text-white mb-1 tracking-tight">
            Rent<span className="text-primary-300">Et</span>
          </h1>
          <p className="text-primary-200 text-base mb-10">Ethiopia's #1 Rental Platform</p>

          {/* Features list */}
          <div className="space-y-3 text-left max-w-xs mx-auto">
            {[
              ["🏠", "Houses, Apartments & Offices"],
              ["✅", "Verified properties only"],
              ["💳", "Telebirr, CBE & 5 more methods"],
              ["📍", "10+ cities across Ethiopia"],
              ["🔒", "Safe & transparent booking"],
            ].map(([icon, text]) => (
              <div key={text} className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/20">
                <span className="text-lg">{icon}</span>
                <span className="text-white/90 text-sm font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Login form ── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">

          {/* Mobile-only logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
              <Home size={26} className="text-white" />
            </div>
            <h1 className="text-2xl font-black text-gray-900">
              Rent<span className="text-primary-600">Et</span>
            </h1>
          </div>

          {/* Card */}
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
            <div className="mb-7">
              <h2 className="text-2xl font-black text-gray-900">Welcome back! 👋</h2>
              <p className="text-gray-500 text-sm mt-1">Sign in to your RentEt account</p>
            </div>

            {/* Booking context banner */}
            {pendingBooking?.property && (
              <div className="mb-5 bg-primary-50 border-2 border-primary-200 rounded-2xl p-4">
                <p className="text-xs font-black text-primary-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  🏠 Continue Your Booking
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
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-primary-900 text-sm truncate">{pendingBooking.property.title}</p>
                    <p className="text-xs text-primary-600">{pendingBooking.property.city_name} · {pendingBooking.checkIn} → {pendingBooking.checkOut}</p>
                  </div>
                </div>
                <p className="text-xs text-primary-600 mt-2.5 font-medium">
                  ✅ Sign in or create an account below — you'll go straight to the booking form.
                </p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">

              <FormField label="Email Address" required
                error={emailErr} touched={touched.email} showSuccess>
                <input type="email" className="input-field h-12"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(""); }}
                  onBlur={() => touch("email")}
                  autoComplete="email" autoFocus />
              </FormField>

              <FormField label="Password" required
                error={passwordErr} touched={touched.password}>
                <div className="relative">
                  <input type={show ? "text" : "password"}
                    className="input-field h-12 pr-11"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(""); }}
                    onBlur={() => touch("password")}
                    autoComplete="current-password" />
                  <button type="button" tabIndex={-1}
                    onClick={() => setShow(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-600 transition-colors p-1">
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </FormField>

              {/* Sign In button */}
              <button type="submit" disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-primary-200 mt-1">
                {loading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn size={18} /> Sign In <ArrowRight size={15} className="ml-0.5" />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-gray-400 font-semibold">Don't have an account?</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* Register link — same brand blue */}
            <Link to="/register"
              className="w-full h-11 flex items-center justify-center gap-2 border-2 border-primary-200 text-primary-700 font-bold rounded-xl hover:bg-primary-50 hover:border-primary-400 transition-all text-sm">
              Create a free account →
            </Link>
          </div>

          {/* Demo credentials */}
          <div className="mt-4 bg-white rounded-2xl border border-primary-200 border-dashed p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">🔑 Demo Credentials</p>
              <button
                onClick={() => { setEmail("superadmin@houserent.et"); setPassword("Admin@1212"); setError(""); setTouched({}); }}
                className="text-xs bg-primary-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-primary-700 transition-colors">
                Auto-fill ↓
              </button>
            </div>
            <div className="bg-primary-50 rounded-xl p-3 flex items-center justify-between">
              <div>
                <p className="font-bold text-primary-900 text-sm flex items-center gap-1.5">
                  <span className="text-base">👑</span> Super Admin
                </p>
                <p className="text-xs text-primary-600 mt-0.5">superadmin@houserent.et</p>
                <p className="text-xs text-primary-500">Password: Admin@1212</p>
              </div>
              <div className="text-right">
                <span className="text-xs bg-primary-600 text-white px-2 py-1 rounded-lg font-semibold">Full Access</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
