import { useState, useEffect } from "react";
import { Plus, Edit2, X, Shield, Mail, Phone, MapPin, Eye, EyeOff, RefreshCw } from "lucide-react";
import { usersAPI, citiesAPI } from "../../../api";
import { getErrorMsg, formatDate } from "../../../utils/helpers";
import toast from "react-hot-toast";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";

const EMPTY = { full_name: "", email: "", phone: "", password: "", city_id: "" };

export default function SubAdminsPage() {
  const [admins, setAdmins]   = useState([]);
  const [cities, setCities]   = useState([]);
  const [meta, setMeta]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState(EMPTY);
  const [saving, setSaving]   = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [page, setPage]       = useState(1);
  const [resetModal, setResetModal] = useState(null);
  const [newPwd, setNewPwd]   = useState("");

  const load = () => {
    setLoading(true);
    usersAPI.list({ role: "sub_admin", page, per_page: 10 })
      .then(({ data }) => { setAdmins(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);
  useEffect(() => {
    citiesAPI.list().then(({ data }) => setCities(data.data || []));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowPwd(false); setShowForm(true); };
  const openEdit = (a) => {
    setEditing(a);
    setForm({ full_name: a.full_name, email: a.email, phone: a.phone || "", password: "", city_id: a.city_id || "" });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await usersAPI.updateProfile({ full_name: form.full_name, phone: form.phone });
        toast.success("Sub-admin updated");
      } else {
        await usersAPI.createSubAdmin(form);
        toast.success(`Sub-admin created! They can login with: ${form.email}`);
      }
      setShowForm(false);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleToggle = async (a) => {
    try {
      await usersAPI.setStatus(a.id, { is_active: !a.is_active });
      toast.success(`Sub-admin ${a.is_active ? "deactivated" : "activated"}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleResetPwd = async () => {
    if (!newPwd || newPwd.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    try {
      await usersAPI.resetPassword(resetModal.id, { new_password: newPwd });
      toast.success("Password reset successfully");
      setResetModal(null); setNewPwd("");
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  const cityName = (id) => cities.find(c => c.id === id)?.name || "—";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sub-Admins</h1>
          <p className="text-gray-500 text-sm mt-0.5">Create and manage city sub-administrators</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} /> Add Sub-Admin
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
            <Shield size={20} className="text-primary-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{admins.length}</p>
            <p className="text-xs text-gray-500">Total Sub-Admins</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <Shield size={20} className="text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{admins.filter(a => a.is_active).length}</p>
            <p className="text-xs text-gray-500">Active</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <MapPin size={20} className="text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{new Set(admins.map(a => a.city_id).filter(Boolean)).size}</p>
            <p className="text-xs text-gray-500">Cities Covered</p>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading sub-admins..." /> : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">#</th>
                    <th className="table-header text-left">Name</th>
                    <th className="table-header text-left">Email</th>
                    <th className="table-header text-left">Phone</th>
                    <th className="table-header text-left">Assigned City</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Created</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {admins.map((a, i) => (
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell text-gray-400">{i + 1}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs">
                            {a.full_name?.[0]?.toUpperCase()}
                          </div>
                          <span className="font-semibold text-gray-800">{a.full_name}</span>
                        </div>
                      </td>
                      <td className="table-cell text-gray-600">
                        <div className="flex items-center gap-1"><Mail size={12} className="text-gray-400" />{a.email}</div>
                      </td>
                      <td className="table-cell text-gray-500">
                        {a.phone ? <div className="flex items-center gap-1"><Phone size={12} className="text-gray-400" />{a.phone}</div> : "—"}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <MapPin size={12} className="text-primary-500" />
                          <span className="font-medium text-primary-700">{a.city_name || cityName(a.city_id)}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${a.is_active ? "badge-green" : "badge-red"}`}>
                          {a.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(a.created_at)}</td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(a)} title="Edit"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => setResetModal(a)} title="Reset Password"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                            <RefreshCw size={14} />
                          </button>
                          <button onClick={() => handleToggle(a)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${a.is_active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-600 hover:bg-green-100"}`}>
                            {a.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {admins.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <Shield size={40} className="mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No sub-admins yet</p>
                  <button onClick={openAdd} className="btn-primary mt-4 text-sm">Add First Sub-Admin</button>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg">
                {editing ? "Edit Sub-Admin" : "Add New Sub-Admin"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name <span className="text-red-500">*</span></label>
                <input className="input-field" placeholder="e.g. Abebe Kebede" value={form.full_name} onChange={set("full_name")} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address <span className="text-red-500">*</span></label>
                <input type="email" className={`input-field ${editing ? "bg-gray-50 cursor-not-allowed" : ""}`}
                  placeholder="subadmin@example.com" value={form.email} onChange={set("email")}
                  disabled={!!editing} required />
                {editing && <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
                <input className="input-field" placeholder="+251 9XX XXX XXX" value={form.phone} onChange={set("phone")} />
              </div>
              {!editing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Password <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input type={showPwd ? "text" : "password"} className="input-field pr-10"
                      placeholder="Min 6 characters" value={form.password} onChange={set("password")} required minLength={6} />
                    <button type="button" onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Assign City <span className="text-red-500">*</span></label>
                <select className={`input-field ${editing ? "bg-gray-50 cursor-not-allowed" : ""}`}
                  value={form.city_id} onChange={set("city_id")} disabled={!!editing} required={!editing}>
                  <option value="">— Select a city —</option>
                  {cities.filter(c => c.is_active).map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.region})</option>
                  ))}
                </select>
                {editing && <p className="text-xs text-gray-400 mt-1">City assignment cannot be changed</p>}
              </div>

              {!editing && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
                  <strong>Note:</strong> The sub-admin will use the email and password you set to log in and manage <strong>{cities.find(c => c.id === form.city_id)?.name || "their assigned city"}</strong>.
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving..." : editing ? "Update" : "Create Sub-Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900">Reset Password</h3>
              <button onClick={() => { setResetModal(null); setNewPwd(""); }} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"><X size={16} /></button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Set new password for <strong>{resetModal.full_name}</strong></p>
            <input type="text" className="input-field mb-4" placeholder="New password (min 6 chars)"
              value={newPwd} onChange={e => setNewPwd(e.target.value)} />
            <div className="flex gap-3">
              <button onClick={() => { setResetModal(null); setNewPwd(""); }} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleResetPwd} className="btn-primary flex-1">Reset Password</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
