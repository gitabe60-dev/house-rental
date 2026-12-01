import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usersAPI, authAPI } from "../../api";
import { getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";
import { Save, Lock, Shield, MapPin, Mail, Phone, User, Eye, EyeOff, CheckCircle } from "lucide-react";
import FormField from "../../components/common/FormField";
import {
  validateFullName, validateEthiopianPhone,
  validatePassword, validateConfirmPassword,
  validateRequired, validateForm, hasErrors
} from "../../utils/validators";

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState("profile");
  const [saving, setSaving] = useState(false);

  const [profile, setProfile]       = useState({ full_name: user?.full_name || "", phone: user?.phone || "" });
  const [profTouched, setProfTouched] = useState({});

  const profileErrors = validateForm({
    full_name: validateFullName(profile.full_name),
    phone:     validateEthiopianPhone(profile.phone, false),
  });

  const [passwords, setPasswords]   = useState({ current: "", next: "", confirm: "" });
  const [pwdTouched,  setPwdTouched] = useState({});
  const [showPwd, setShowPwd]       = useState({ current: false, next: false, confirm: false });

  const pwdErrors = validateForm({
    current: validateRequired(passwords.current, "Current password"),
    next:    validatePassword(passwords.next),
    confirm: validateConfirmPassword(passwords.next, passwords.confirm),
  });

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfTouched({ full_name: true, phone: true });
    if (hasErrors(profileErrors)) return;
    setSaving(true);
    try {
      const { data } = await usersAPI.updateProfile(profile);
      updateUser(data.data);
      toast.success("✅ Profile updated successfully");
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwdTouched({ current: true, next: true, confirm: true });
    if (hasErrors(pwdErrors)) return;
    setSaving(true);
    try {
      await authAPI.changePassword({ current_password: passwords.current, new_password: passwords.next });
      toast.success("✅ Password changed successfully");
      setPasswords({ current: "", next: "", confirm: "" });
      setPwdTouched({});
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const roleMeta = {
    super_admin: { label: "Super Admin", color: "bg-red-100 text-red-700 border-red-200",   icon: "👑" },
    sub_admin:   { label: "Sub Admin",   color: "bg-blue-100 text-blue-700 border-blue-200", icon: "🛡️" },
    owner:       { label: "Owner",       color: "bg-green-100 text-green-700 border-green-200",icon: "🏠" },
    user:        { label: "Tenant",      color: "bg-gray-100 text-gray-600 border-gray-200",  icon: "👤" },
  };
  const rm = roleMeta[user?.role] || roleMeta.user;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Account Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Manage your profile and security preferences</p>
      </div>

      {/* Profile card */}
      <div className="card p-6">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-3xl font-black shadow-lg">
              {user?.full_name?.[0]?.toUpperCase()}
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-green-500 rounded-xl flex items-center justify-center border-2 border-white">
              <CheckCircle size={14} className="text-white" />
            </div>
          </div>
          <div>
            <h2 className="text-xl font-black text-gray-900">{user?.full_name}</h2>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${rm.color}`}>
                <span>{rm.icon}</span>{rm.label}
              </span>
              {user?.city_name && (
                <span className="inline-flex items-center gap-1 text-xs text-primary-600 bg-primary-50 px-2.5 py-1 rounded-xl font-semibold border border-primary-100">
                  <MapPin size={10} />{user.city_name}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 mt-1.5 text-xs text-gray-400">
              <Mail size={11} />{user?.email}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1.5 bg-gray-100 rounded-2xl">
        {[
          ["profile",  "👤 Profile",         User],
          ["password", "🔐 Change Password",  Lock],
        ].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 ${
              tab === k
                ? "bg-white shadow-sm text-gray-900"
                : "text-gray-500 hover:text-gray-700 hover:bg-white/50"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Profile Tab ── */}
      {tab === "profile" && (
        <form onSubmit={saveProfile} noValidate className="card p-6 space-y-5">
          <h3 className="font-bold text-gray-800">Edit Profile Information</h3>

          <FormField label="Full Name" required
            error={profileErrors.full_name} touched={!!profTouched.full_name} showSuccess
            hint="Letters only — no numbers or special characters">
            <input className="input-field h-11 pr-9" placeholder="Your full name"
              value={profile.full_name}
              onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))}
              onBlur={() => setProfTouched(t => ({ ...t, full_name: true }))} />
          </FormField>

          <FormField label="Email Address" hint="Email cannot be changed for security reasons">
            <input className="input-field h-11 bg-gray-50 cursor-not-allowed" value={user?.email} disabled />
          </FormField>

          <FormField label="Phone Number"
            error={profileErrors.phone} touched={!!profTouched.phone} showSuccess
            hint="Ethiopian mobile only — +251912345678 or 0912345678">
            <input type="tel" className="input-field h-11 pr-9" placeholder="+251 9XX XXX XXX"
              value={profile.phone}
              onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
              onBlur={() => setProfTouched(t => ({ ...t, phone: true }))} />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Role">
              <input className="input-field h-11 bg-gray-50 cursor-not-allowed capitalize"
                value={user?.role?.replace("_", " ")} disabled />
            </FormField>
            {user?.city_name && (
              <FormField label="Assigned City">
                <input className="input-field h-11 bg-gray-50 cursor-not-allowed" value={user.city_name} disabled />
              </FormField>
            )}
          </div>

          <button type="submit" disabled={saving} className="btn-primary h-11 px-6">
            <Save size={16} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {/* ── Password Tab ── */}
      {tab === "password" && (
        <form onSubmit={changePassword} noValidate className="card p-6 space-y-5">
          <h3 className="font-bold text-gray-800">Change Your Password</h3>

          {[
            ["current", "Current Password",  "Enter your current password"],
            ["next",    "New Password",       "Min 6 chars with letters and numbers"],
            ["confirm", "Confirm New Password","Re-enter your new password"],
          ].map(([k, label, placeholder]) => (
            <FormField key={k} label={label} required
              error={pwdErrors[k]} touched={!!pwdTouched[k]}
              showSuccess={k !== "current"}
              hint={k === "next" ? "At least 6 characters with letters and numbers" : undefined}>
              <div className="relative">
                <input type={showPwd[k] ? "text" : "password"}
                  className="input-field h-11 pr-10"
                  placeholder={placeholder}
                  value={passwords[k]}
                  onChange={e => setPasswords(p => ({ ...p, [k]: e.target.value }))}
                  onBlur={() => setPwdTouched(t => ({ ...t, [k]: true }))} />
                <button type="button" tabIndex={-1}
                  onClick={() => setShowPwd(s => ({ ...s, [k]: !s[k] }))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                  {showPwd[k] ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </FormField>
          ))}

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
            🔐 After changing your password, you'll need to sign in again on other devices.
          </div>

          <button type="submit" disabled={saving} className="btn-primary h-11 px-6">
            <Lock size={16} />
            {saving ? "Updating..." : "Change Password"}
          </button>
        </form>
      )}
    </div>
  );
}
