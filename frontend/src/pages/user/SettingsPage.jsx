import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usersAPI, authAPI } from "../../api";
import { getErrorMsg } from "../../utils/helpers";
import toast from "react-hot-toast";
import { User, Lock, Save } from "lucide-react";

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

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await usersAPI.updateProfile(profile);
      updateUser(data.data);
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm) { toast.error("Passwords do not match"); return; }
    setSaving(true);
    try {
      await authAPI.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      toast.success("Password changed successfully");
      setPasswords({ current_password: "", new_password: "", confirm: "" });
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-2">
        {[["profile", "Profile", User], ["password", "Password", Lock]].map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              tab === key ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <form onSubmit={saveProfile} className="card p-6 space-y-4">
          <h2 className="font-semibold text-gray-800">Edit Profile</h2>

          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-700 text-2xl font-bold">
              {user?.full_name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{user?.full_name}</p>
              <p className="text-sm text-gray-500 capitalize">{user?.role?.replace("_", " ")}</p>
              {user?.city_name && <p className="text-xs text-primary-500">{user.city_name}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
            <input className="input-field" value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input className="input-field bg-gray-50 cursor-not-allowed" value={user?.email} disabled />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
            <input className="input-field" placeholder="+251 9XX XXX XXX" value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save size={16} /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </form>
      )}

      {tab === "password" && (
        <form onSubmit={changePassword} className="card p-6 space-y-4">
          <h2 className="font-semibold text-gray-800">Change Password</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
            <input type="password" className="input-field" value={passwords.current_password}
              onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
            <input type="password" className="input-field" value={passwords.new_password}
              onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
            <input type="password" className="input-field" value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} required />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            <Lock size={16} /> {saving ? "Updating…" : "Change Password"}
          </button>
        </form>
      )}
    </div>
  );
}
