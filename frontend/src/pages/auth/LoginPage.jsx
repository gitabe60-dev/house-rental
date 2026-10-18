import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Home, LogIn, AlertCircle, CheckCircle } from "lucide-react";

// ─── PURE LOGIN — no AuthContext, no axios interceptor, no redirect loops ────
// Uses raw fetch() so nothing intercepts it

export default function LoginPage() {
  const [email,    setEmail]    = useState("superadmin@houserent.et");
  const [password, setPassword] = useState("Admin@1212");
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Clear ALL old auth data first
    localStorage.clear();
    sessionStorage.clear();

    try {
      // Use raw fetch — bypasses axios interceptors completely
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password: password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        const msg = data.error || data.message || "Invalid email or password";
        if (response.status === 429) {
          setError("Too many attempts. Wait 1 minute.");
        } else {
          setError(msg);
        }
        setLoading(false);
        return;
      }

      // Save to localStorage
      const { access_token, refresh_token, user } = data.data;
      localStorage.setItem("access_token",  access_token);
      localStorage.setItem("refresh_token", refresh_token);
      localStorage.setItem("user",          JSON.stringify(user));

      // Hard redirect — forces React to remount fresh with new auth state
      const dashMap = {
        super_admin: "/admin/super",
        sub_admin:   "/admin/sub",
        owner:       "/admin/owner",
      };
      const dest = dashMap[user.role] || "/dashboard";
      window.location.href = dest;

    } catch (err) {
      setLoading(false);
      if (err.name === "TypeError" && err.message.includes("fetch")) {
        setError("Cannot connect to server. Make sure the backend is running (port 8080).");
      } else {
        setError("An unexpected error occurred. Please try again.");
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">

          {/* Logo */}
          <div className="text-center mb-8">
            <Link to="/" className="inline-flex items-center gap-2 mb-5">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                <Home size={20} className="text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900">
                Rent<span className="text-blue-600">Et</span>
              </span>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-500 text-sm mt-1">Sign in to your account</p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"
                placeholder="superadmin@houserent.et"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(""); }}
                required
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={show ? "text" : "password"}
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent text-sm"
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(""); }}
                  required
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShow(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  Sign In
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Don't have an account?{" "}
            <Link to="/register" className="text-blue-600 font-semibold hover:underline">
              Register
            </Link>
          </p>
        </div>

        {/* Credentials helper */}
        <div className="mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Quick Login — Click to use
          </p>
          <div className="space-y-2">
            {[
              { role: "Super Admin",  email: "superadmin@houserent.et", pass: "Admin@1212", color: "bg-red-50 border-red-200 hover:bg-red-100" },
            ].map(({ role, email: em, pass, color }) => (
              <button
                key={role}
                type="button"
                onClick={() => { setEmail(em); setPassword(pass); setError(""); }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${color}`}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle size={14} className="text-green-500" />
                  <span className="font-semibold text-gray-800">{role}</span>
                </div>
                <div className="text-right text-gray-500">
                  <p className="text-xs">{em}</p>
                  <p className="text-xs font-mono">{pass}</p>
                </div>
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            Credentials are pre-filled. Just click Sign In.
          </p>
        </div>
      </div>
    </div>
  );
}
