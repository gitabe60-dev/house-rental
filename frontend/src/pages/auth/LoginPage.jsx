import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, LogIn, AlertCircle, CheckCircle, ArrowRight } from "lucide-react";
import FormField from "../../components/common/FormField";
import { validateEmail, validateRequired } from "../../utils/validators";

export default function LoginPage() {
  const [email,    setEmail]    = useState("superadmin@houserent.et");
  const [password, setPassword] = useState("Admin@1212");
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");
  const [touched,  setTouched]  = useState({ email: false, password: false });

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
    try {
      const res  = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(res.status === 429 ? "Too many attempts. Wait 1 minute." :
                 res.status === 403 ? "Account locked. Contact support." :
                 data.error || "Invalid email or password.");
        return;
      }
      const { access_token, refresh_token, user } = data.data;
      localStorage.setItem("access_token",  access_token);
      localStorage.setItem("refresh_token", refresh_token);
      localStorage.setItem("user",          JSON.stringify(user));
      const dest = { super_admin: "/admin/super", sub_admin: "/admin/sub", owner: "/admin/owner" }[user.role] || "/dashboard";
      window.location.href = dest;
    } catch {
      setError("Cannot connect to server. Make sure the backend is running.");
    } finally { setLoading(false); }
  };

  const fillDemo = () => { setEmail("superadmin@houserent.et"); setPassword("Admin@1212"); setError(""); setTouched({}); };

  return (
    <div className="min-h-screen flex">

      {/* ── Left decorative panel ── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-800 via-primary-700 to-blue-800 relative overflow-hidden flex-col items-center justify-center p-12">
        {/* Floating circles */}
        <div className="absolute top-20 left-16 w-32 h-32 bg-white/10 rounded-full blur-xl animate-float" />
        <div className="absolute bottom-32 right-20 w-48 h-48 bg-blue-400/20 rounded-full blur-2xl" style={{animationDelay:"1.5s"}} />
        <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-primary-300/20 rounded-full blur-xl animate-float" style={{animationDelay:"0.8s"}} />

        <div className="relative text-center text-white">
          {/* Logo */}
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/30">
            <span className="text-4xl">🏠</span>
          </div>
          <h1 className="text-4xl font-black mb-3">RentEt</h1>
          <p className="text-primary-200 text-lg mb-10">Ethiopia's #1 Rental Platform</p>

          {/* Features */}
          <div className="space-y-4 text-left max-w-xs mx-auto">
            {[
              ["✅", "Verified properties across Ethiopia"],
              ["💳", "Pay with Telebirr, CBE & more"],
              ["🏢", "Houses, Apartments & Offices"],
              ["🔒", "Secure & transparent booking"],
            ].map(([icon, text]) => (
              <div key={text} className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20">
                <span className="text-xl">{icon}</span>
                <span className="text-white/90 text-sm font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Login form ── */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-14 h-14 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">🏠</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900">RentEt</h1>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
            <div className="mb-7">
              <h2 className="text-2xl font-black text-gray-900">Welcome back! 👋</h2>
              <p className="text-gray-500 text-sm mt-1.5">Sign in to manage your rentals</p>
            </div>

            {/* Error banner */}
            {error && (
              <div className="mb-5 flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">

              <FormField label="Email Address" required
                error={emailErr} touched={touched.email} showSuccess
                hint="e.g. name@example.com">
                <input type="email" className="input-field pr-9 h-12 text-sm"
                  placeholder="Enter your email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(""); }}
                  onBlur={() => touch("email")}
                  autoComplete="email" autoFocus />
              </FormField>

              <FormField label="Password" required
                error={passwordErr} touched={touched.password}>
                <div className="relative">
                  <input type={show ? "text" : "password"}
                    className="input-field h-12 pr-10 text-sm"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(""); }}
                    onBlur={() => touch("password")}
                    autoComplete="current-password" />
                  <button type="button" tabIndex={-1}
                    onClick={() => setShow(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1">
                    {show ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </FormField>

              {/* Sign in button */}
              <button type="submit" disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-primary-200 mt-2">
                {loading
                  ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in...</>
                  : <><LogIn size={18} /> Sign In <ArrowRight size={16} className="ml-1" /></>}
              </button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-gray-400 font-medium">OR</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            {/* Register link */}
            <Link to="/register"
              className="w-full h-11 flex items-center justify-center gap-2 border-2 border-gray-200 text-gray-700 font-semibold rounded-xl hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 transition-all text-sm">
              Create a new account
            </Link>
          </div>

          {/* Demo credentials */}
          <div className="mt-4 bg-white rounded-2xl border border-dashed border-primary-300 p-4">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">🔑 Demo Login</p>
              <button onClick={fillDemo}
                className="text-xs bg-primary-600 text-white px-3 py-1 rounded-lg font-semibold hover:bg-primary-700 transition-colors">
                Auto-fill
              </button>
            </div>
            <div className="bg-gray-50 rounded-xl p-3 text-xs">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-gray-700">Super Admin</p>
                  <p className="text-gray-500 mt-0.5">superadmin@houserent.et</p>
                  <p className="text-gray-500">Password: Admin@1212</p>
                </div>
                <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center">
                  <span className="text-sm">👑</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
