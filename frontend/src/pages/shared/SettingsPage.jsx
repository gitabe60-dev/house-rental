import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usersAPI, authAPI } from "../../api";
import { getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";
import { User, Lock, Save, Shield, MapPin, Mail, Phone } from "lucide-react";

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState("profile");
  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    phone:     user?.phone     || "",
  });
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password:     "",
    confirm:          "",
  });
  const [saving, setSaving] = useState(false);

  const roleBadge = {
    super_admin: { label: "Super Admin", color: "bg-red-100 text-red-700" },
    sub_admin:   { label: "Sub Admin",   color: "bg-blue-100 text-blue-700" },
    owner:       { label: "Owner",       color: "bg-green-100 text-green-700" },
    user:        { label: "Tenant",      color: "bg-gray-100 text-gray-600" },
  };
  const badge = roleBadge[user?.role] || roleBadge.user;

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!profile.full_name.trim()) { toast.error("Name is required"); return; }
    setSaving(true);
    try {
      const { data } = await usersAPI.updateProfile(profile);
      updateUser(data.data);
      toast.success("Profile updated successfully");
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm) {
      toast.error("New passwords do not match"); return;
    }
    if (passwords.new_password.length < 6) {
      toast.error("Password must be at least 6 characters"); return;
    }
    setSaving(true);
    try {
      await authAPI.changePassword({
        current_password: passwords.current_password,
        new_password:     passwords.new_password,
      });
      toast.success("Password changed successfully");
      setPasswords({ current_password: "", new_password: "", confirm: "" });
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your account profile and security</p>
      </div>

      {/* Profile Summary Card */}
      <div className="card p-5 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-primary-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
          {user?.full_name?.[0]?.toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="font-bold text-gray-900 text-lg">{user?.full_name}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className={`badge ${badge.color}`}><Shield size={10} className="mr-1" />{badge.label}</span>
            <span className="flex items-center gap-1 text-xs text-gray-500"><Mail size={11} />{user?.email}</span>
            {user?.city_name && <span className="flex items-center gap-1 text-xs text-primary-600"><MapPin size={11} />{user.city_name}</span>}
            {user?.phone && <span className="flex items-center gap-1 text-xs text-gray-500"><Phone size={11} />{user.phone}</span>}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-100 pb-0">
        {[["profile", "👤 Profile", User], ["password", "🔐 Password", Lock]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-2.5 text-sm font-semibold rounded-t-xl transition-colors border-b-2 -mb-px ${
              tab === key
                ? "border-primary-600 text-primary-700 bg-primary-50"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {tab === "profile" && (
        <form onSubmit={saveProfile} className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800">Edit Profile Information</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name <span className="text-red-500">*</span></label>
            <input className="input-field" placeholder="Your full name"
              value={profile.full_name}
              onChange={e => setProfile({ ...profile, full_name: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
            <input className="input-field bg-gray-50 cursor-not-allowed text-gray-500"
              value={user?.email} disabled />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed for security reasons</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
            <input className="input-field" placeholder="+251 9XX XXX XXX"
              value={profile.phone}
              onChange={e => setProfile({ ...profile, phone: e.target.value })} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
            <input className="input-field bg-gray-50 cursor-not-allowed text-gray-500 capitalize"
              value={user?.role?.replace("_", " ")} disabled />
          </div>

          {user?.city_name && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Assigned City</label>
              <input className="input-field bg-gray-50 cursor-not-allowed text-gray-500"
                value={user.city_name} disabled />
            </div>
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={16} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {/* Password Tab */}
      {tab === "password" && (
        <form onSubmit={changePassword} className="card p-6 space-y-5">
          <h2 className="font-semibold text-gray-800">Change Password</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password <span className="text-red-500">*</span></label>
            <input type="password" className="input-field" placeholder="Enter current password"
              value={passwords.current_password}
              onChange={e => setPasswords({ ...passwords, current_password: e.target.value })}
              required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password <span className="text-red-500">*</span></label>
            <input type="password" className="input-field" placeholder="Minimum 6 characters"
              value={passwords.new_password}
              onChange={e => setPasswords({ ...passwords, new_password: e.target.value })}
              required minLength={6} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password <span className="text-red-500">*</span></label>
            <input type="password" className="input-field" placeholder="Re-enter new password"
              value={passwords.confirm}
              onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
              required />
            {passwords.confirm && passwords.new_password !== passwords.confirm && (
              <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
            )}
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
            After changing your password, you will need to log in again on other devices.
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Lock size={16} />
            {saving ? "Updating..." : "Change Password"}
          </button>
        </form>
      )}
    </div>
  );
}
