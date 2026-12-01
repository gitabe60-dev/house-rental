import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle } from "lucide-react";
import FormField from "../../components/common/FormField";
import {
  validateFullName, validateEmail, validatePassword,
  validateConfirmPassword, validateEthiopianPhone,
  validateForm, hasErrors
} from "../../utils/validators";

// Password strength meter
const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 6)   score++;
  if (pw.length >= 10)  score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (score <= 1) return { score, label: "Weak",      color: "bg-red-500",    text: "text-red-600" };
  if (score <= 2) return { score, label: "Fair",      color: "bg-amber-500",  text: "text-amber-600" };
  if (score <= 3) return { score, label: "Good",      color: "bg-blue-500",   text: "text-blue-600" };
  if (score <= 4) return { score, label: "Strong",    color: "bg-green-500",  text: "text-green-600" };
  return               { score, label: "Very Strong", color: "bg-emerald-500",text: "text-emerald-600" };
};

export default function RegisterPage() {
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", password: "", confirm: "" });
  const [touched, setTouched] = useState({});
  const [show, setShow]       = useState({ password: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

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

  const strength = getPasswordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    touchAll();
    if (hasErrors(errors)) return;
    setLoading(true);
    setServerError("");
    localStorage.clear();
    try {
      const res  = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email:     form.email.trim().toLowerCase(),
          phone:     form.phone.trim() || undefined,
          password:  form.password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) { setServerError(data.error || "Registration failed."); return; }
      const { access_token, refresh_token, user } = data.data;
      localStorage.setItem("access_token",  access_token);
      localStorage.setItem("refresh_token", refresh_token);
      localStorage.setItem("user",          JSON.stringify(user));
      window.location.href = "/dashboard";
    } catch { setServerError("Cannot connect to server."); }
    finally  { setLoading(false); }
  };

  const fp = (k) => ({ error: errors[k], touched: !!touched[k], showSuccess: true });

  return (
    <div className="min-h-screen flex">

      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-emerald-800 via-green-700 to-teal-800 relative overflow-hidden flex-col items-center justify-center p-10">
        <div className="absolute top-10 right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl animate-float" />
        <div className="absolute bottom-20 left-10 w-56 h-56 bg-emerald-300/20 rounded-full blur-3xl" />

        <div className="relative text-center text-white">
          <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/30">
            <span className="text-4xl">🏘️</span>
          </div>
          <h2 className="text-3xl font-black mb-2">Join RentEt</h2>
          <p className="text-emerald-200 mb-8">Start your rental journey today</p>

          <div className="space-y-3 text-left max-w-xs mx-auto">
            {[
              ["🔍", "Browse 500+ verified properties"],
              ["📅", "Book instantly with min 1 month"],
              ["💰", "Transparent pricing in ETB"],
              ["📱", "Pay via Telebirr, CBE & more"],
              ["🛡️", "Secure & verified listings"],
            ].map(([icon, text]) => (
              <div key={text} className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-2.5 border border-white/20">
                <span>{icon}</span>
                <span className="text-white/90 text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Register form ── */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50 overflow-y-auto py-10">
        <div className="w-full max-w-md">

          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-8">
            <div className="mb-6">
              <Link to="/" className="inline-flex items-center gap-2 mb-5">
                <div className="w-8 h-8 bg-green-600 rounded-xl flex items-center justify-center">
                  <span className="text-sm">🏠</span>
                </div>
                <span className="font-bold text-gray-900">Rent<span className="text-green-600">Et</span></span>
              </Link>
              <h2 className="text-2xl font-black text-gray-900">Create your account</h2>
              <p className="text-gray-500 text-sm mt-1">Fill in your details to get started</p>
            </div>

            {serverError && (
              <div className="mb-5 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
                <AlertCircle size={15} className="flex-shrink-0" />
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">

              <FormField label="Full Name" required {...fp("full_name")}
                hint="Letters only — no numbers or special characters">
                <input className="input-field h-11 pr-9" placeholder="e.g. Abebe Kebede"
                  value={form.full_name} onChange={update("full_name")} onBlur={() => touch("full_name")}
                  autoComplete="name" />
              </FormField>

              <FormField label="Email Address" required {...fp("email")}>
                <input type="email" className="input-field h-11 pr-9" placeholder="you@example.com"
                  value={form.email} onChange={update("email")} onBlur={() => touch("email")}
                  autoComplete="email" />
              </FormField>

              <FormField label="Phone Number (optional)" {...fp("phone")}
                hint="Ethiopian mobile only — +251912345678 or 0912345678">
                <input type="tel" className="input-field h-11 pr-9" placeholder="+251 9XX XXX XXX"
                  value={form.phone} onChange={update("phone")} onBlur={() => touch("phone")}
                  autoComplete="tel" />
              </FormField>

              <div className="space-y-1">
                <FormField label="Password" required {...fp("password")}
                  hint="At least 6 characters with letters and numbers">
                  <div className="relative">
                    <input type={show.password ? "text" : "password"}
                      className="input-field h-11 pr-10"
                      placeholder="Min 6 chars with a number"
                      value={form.password} onChange={update("password")} onBlur={() => touch("password")}
                      autoComplete="new-password" />
                    <button type="button" tabIndex={-1} onClick={() => setShow(s => ({ ...s, password: !s.password }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                      {show.password ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </FormField>

                {/* Password strength meter */}
                {form.password && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(i => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i <= strength.score ? strength.color : "bg-gray-200"}`} />
                      ))}
                    </div>
                    <p className={`text-xs font-semibold ${strength.text}`}>
                      Password strength: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              <FormField label="Confirm Password" required {...fp("confirm")}>
                <div className="relative">
                  <input type={show.confirm ? "text" : "password"}
                    className="input-field h-11 pr-10"
                    placeholder="Re-enter your password"
                    value={form.confirm} onChange={update("confirm")} onBlur={() => touch("confirm")}
                    autoComplete="new-password" />
                  <button type="button" tabIndex={-1} onClick={() => setShow(s => ({ ...s, confirm: !s.confirm }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                    {show.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </FormField>

              {/* Progress indicator */}
              <div className="bg-gray-50 rounded-2xl p-3">
                <p className="text-xs font-semibold text-gray-500 mb-2">Account setup progress</p>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    { label: "Name",     ok: !errors.full_name && !!form.full_name },
                    { label: "Email",    ok: !errors.email && !!form.email },
                    { label: "Phone",    ok: !errors.phone },
                    { label: "Password", ok: !errors.password && !!form.password },
                    { label: "Confirm",  ok: !errors.confirm && !!form.confirm },
                  ].map(({ label, ok }) => (
                    <div key={label} className="text-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center mx-auto mb-1 transition-all ${ok ? "bg-green-500" : "bg-gray-200"}`}>
                        {ok ? <CheckCircle size={12} className="text-white" /> : <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />}
                      </div>
                      <p className={`text-[9px] font-semibold ${ok ? "text-green-600" : "text-gray-400"}`}>{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full h-12 flex items-center justify-center gap-2 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-green-200 mt-1">
                {loading
                  ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account...</>
                  : <><UserPlus size={18} /> Create Account</>}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-5">
              Already have an account?{" "}
              <Link to="/login" className="text-primary-600 font-bold hover:underline">Sign in →</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
