import { useState, useEffect } from "react";
import { Plus, Edit2, X, Shield, Mail, Phone, MapPin, Eye, EyeOff, RefreshCw, AlertCircle, Trash2 } from "lucide-react";
import { usersAPI, citiesAPI } from "../../../api";
import { getErrorMsg, formatDate } from "../../../utils/helpers";
import toast from "react-hot-toast";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import FormField from "../../../components/common/FormField";
import {
  validateFullName, validateEmail, validatePassword,
  validateEthiopianPhone, validateRequired,
  validateForm, hasErrors
} from "../../../utils/validators";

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
  const [newPwd,     setNewPwd]     = useState("");
  const [newPwdErr,  setNewPwdErr]  = useState("");
  const [touched,    setTouched]    = useState({});

  const formErrors = validateForm({
    full_name: validateFullName(form.full_name),
    email:     !editing ? validateEmail(form.email) : null,
    phone:     validateEthiopianPhone(form.phone, false),
    password:  !editing ? validatePassword(form.password) : null,
    city_id:   !editing ? validateRequired(form.city_id, "City assignment") : null,
  });

  const touch    = (k) => setTouched(t => ({ ...t, [k]: true }));
  const touchAll = () => setTouched({ full_name:true, email:true, phone:true, password:true, city_id:true });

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
    touchAll();
    if (hasErrors(formErrors)) return;
    setSaving(true);
    try {
      if (editing) {
        await usersAPI.updateProfile({ full_name: form.full_name, phone: form.phone });
        toast.success("Sub-admin updated");
      } else {
        await usersAPI.createSubAdmin(form);
        toast.success(`Sub-admin created! They can login with: ${form.email}`);
      }
      setShowForm(false); setTouched({});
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

  const handleDelete = async (a) => {
    if (!confirm(`Permanently delete sub-admin "${a.full_name}"?\n\nThis cannot be undone. Their assigned city properties will be unaffected.`)) return;
    try {
      await usersAPI.delete(a.id);
      toast.success(`Sub-admin ${a.full_name} deleted`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleResetPwd = async () => {
    const err = validatePassword(newPwd);
    setNewPwdErr(err || "");
    if (err) return;
    try {
      await usersAPI.resetPassword(resetModal.id, { new_password: newPwd });
      toast.success("Password reset successfully");
      setResetModal(null); setNewPwd(""); setNewPwdErr("");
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
                          <button onClick={() => handleDelete(a)} title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-700 hover:bg-red-50 transition-colors">
                            <Trash2 size={14} />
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
            <form onSubmit={handleSave} noValidate className="p-6 space-y-4">

              <FormField label="Full Name" required
                error={formErrors.full_name} touched={!!touched.full_name} showSuccess
                hint="Letters only — no numbers or symbols">
                <input className="input-field pr-9" placeholder="e.g. Abebe Kebede"
                  value={form.full_name}
                  onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                  onBlur={() => touch("full_name")} />
              </FormField>

              <FormField label="Email Address" required={!editing}
                error={formErrors.email} touched={!!touched.email} showSuccess={!editing}
                hint={editing ? "Email cannot be changed" : "Will be used to log in"}>
                <input type="email" className={`input-field pr-9 ${editing ? "bg-gray-50 cursor-not-allowed" : ""}`}
                  placeholder="subadmin@example.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  onBlur={() => touch("email")}
                  disabled={!!editing} />
              </FormField>

              <FormField label="Phone Number"
                error={formErrors.phone} touched={!!touched.phone} showSuccess
                hint="Ethiopian mobile only — e.g. +251912345678 or 0912345678 (optional)">
                <input type="tel" className="input-field pr-9" placeholder="+251 9XX XXX XXX"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  onBlur={() => touch("phone")} />
              </FormField>

              {!editing && (
                <FormField label="Login Password" required
                  error={formErrors.password} touched={!!touched.password} showSuccess
                  hint="Min 6 characters — must include at least 1 letter and 1 number">
                  <div className="relative">
                    <input type={showPwd ? "text" : "password"} className="input-field pr-9"
                      placeholder="Min 6 chars with letters and numbers"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      onBlur={() => touch("password")} />
                    <button type="button" tabIndex={-1} onClick={() => setShowPwd(!showPwd)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </FormField>
              )}

              <FormField label="Assign City" required={!editing}
                error={formErrors.city_id} touched={!!touched.city_id}
                hint={editing ? "City assignment cannot be changed" : "Sub-admin will manage this city only"}>
                <select className={`input-field ${editing ? "bg-gray-50 cursor-not-allowed" : ""}`}
                  value={form.city_id}
                  onChange={e => setForm(f => ({ ...f, city_id: e.target.value }))}
                  onBlur={() => touch("city_id")}
                  disabled={!!editing}>
                  <option value="">— Select a city —</option>
                  {cities.filter(c => c.is_active).map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.region})</option>
                  ))}
                </select>
              </FormField>

              {!editing && form.city_id && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
                  <strong>Login info:</strong> This sub-admin will use <strong>{form.email || "their email"}</strong> and the password you set to manage <strong>{cities.find(c => c.id === form.city_id)?.name}</strong>.
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setTouched({}); }} className="btn-secondary flex-1">Cancel</button>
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
            <p className="text-sm text-gray-500 mb-4">New password for <strong>{resetModal.full_name}</strong></p>
            <FormField label="New Password" required error={newPwdErr} touched={!!newPwdErr}
              hint="Min 6 characters — must include letters and numbers">
              <input type="text" className="input-field pr-9" placeholder="New password (min 6 chars, letters+numbers)"
                value={newPwd} onChange={e => { setNewPwd(e.target.value); setNewPwdErr(""); }} />
            </FormField>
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
