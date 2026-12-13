import { useState, useEffect } from "react";
import { Plus, X, Users, Mail, Phone, Eye, EyeOff, RefreshCw, Trash2, Edit2 } from "lucide-react";
import { usersAPI } from "../../../api";
import { getErrorMsg, formatDate } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import FormField from "../../../components/common/FormField";
import {
  validateFullName, validateEmail, validatePassword,
  validateEthiopianPhone, validateForm, hasErrors
} from "../../../utils/validators";
import toast from "react-hot-toast";

const EMPTY = { full_name: "", email: "", phone: "", password: "" };

export default function SubOwnersPage() {
  const [owners, setOwners]   = useState([]);
  const [meta, setMeta]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState(EMPTY);
  const [saving, setSaving]   = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [page, setPage]       = useState(1);
  const [resetModal, setResetModal] = useState(null);
  const [newPwd,     setNewPwd]     = useState("");
  const [touched,    setTouched]    = useState({});

  const formErrors = validateForm({
    full_name: validateFullName(form.full_name),
    email:     validateEmail(form.email),
    phone:     validateEthiopianPhone(form.phone, false),
    password:  validatePassword(form.password),
  });
  const touch    = (k) => setTouched(t => ({ ...t, [k]: true }));
  const touchAll = () => setTouched({ full_name:true, email:true, phone:true, password:true });

  const load = () => {
    setLoading(true);
    usersAPI.list({ role: "owner", page, per_page: 10 })
      .then(({ data }) => { setOwners(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    touchAll();
    if (hasErrors(formErrors)) return;
    setSaving(true);
    try {
      await usersAPI.createOwner(form);
      toast.success(`Owner created! Login: ${form.email} / ${form.password}`);
      setShowForm(false); setForm(EMPTY); setTouched({}); load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async (o) => {
    if (!confirm(`Delete owner "${o.full_name}"?\n\nThis cannot be undone.`)) return;
    try { await usersAPI.delete(o.id); toast.success("Owner deleted"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleToggle = async (o) => {
    try {
      await usersAPI.setStatus(o.id, { is_active: !o.is_active });
      toast.success(`Owner ${o.is_active ? "deactivated" : "activated"}`);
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

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Property Owners</h1>
          <p className="text-gray-500 text-sm mt-0.5">Create and manage landlords/business owners in your city</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setShowForm(true); }} className="btn-primary">
          <Plus size={16} /> Add Owner
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
            <Users size={20} className="text-primary-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{owners.length}</p>
            <p className="text-xs text-gray-500">Total Owners</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <Users size={20} className="text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{owners.filter(o => o.is_active).length}</p>
            <p className="text-xs text-gray-500">Active</p>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading owners..." /> : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">#</th>
                    <th className="table-header text-left">Owner</th>
                    <th className="table-header text-left">Email</th>
                    <th className="table-header text-left">Phone</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Created</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {owners.map((o, i) => (
                    <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell text-gray-400">{i + 1}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs">
                            {o.full_name?.[0]?.toUpperCase()}
                          </div>
                          <span className="font-semibold text-gray-800">{o.full_name}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1 text-gray-600"><Mail size={12} className="text-gray-400" />{o.email}</div>
                      </td>
                      <td className="table-cell text-gray-500">
                        {o.phone ? <div className="flex items-center gap-1"><Phone size={12} className="text-gray-400" />{o.phone}</div> : "—"}
                      </td>
                      <td className="table-cell">
                        <span className={`badge ${o.is_active ? "badge-green" : "badge-red"}`}>
                          {o.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="table-cell text-gray-400 text-xs">{formatDate(o.created_at)}</td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setResetModal(o)} title="Reset Password"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                            <RefreshCw size={14} />
                          </button>
                          <button onClick={() => handleToggle(o)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${o.is_active ? "bg-red-50 text-red-600 hover:bg-red-100" : "bg-green-50 text-green-600 hover:bg-green-100"}`}>
                            {o.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button onClick={() => handleDelete(o)} title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-700 hover:bg-red-50 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {owners.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <Users size={40} className="mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No owners yet</p>
                  <button onClick={() => { setForm(EMPTY); setShowForm(true); }} className="btn-primary mt-4 text-sm">Add First Owner</button>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Create Owner Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg">Add New Owner / Landlord</h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} noValidate className="p-6 space-y-4">

              <FormField label="Full Name" required
                error={formErrors.full_name} touched={!!touched.full_name} showSuccess
                hint="Letters only — no numbers or special characters">
                <input className="input-field pr-9" placeholder="e.g. Kebede Tadesse"
                  value={form.full_name}
                  onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
                  onBlur={() => touch("full_name")} />
              </FormField>

              <FormField label="Email Address" required
                error={formErrors.email} touched={!!touched.email} showSuccess
                hint="Owner will use this email to log in">
                <input type="email" className="input-field pr-9" placeholder="owner@example.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  onBlur={() => touch("email")} />
              </FormField>

              <FormField label="Phone Number"
                error={formErrors.phone} touched={!!touched.phone} showSuccess
                hint="Ethiopian mobile only — e.g. +251912345678 (optional)">
                <input type="tel" className="input-field pr-9" placeholder="+251 9XX XXX XXX"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  onBlur={() => touch("phone")} />
              </FormField>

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

              <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-700">
                <strong>Login Info:</strong> The owner will use <strong>{form.email || "their email"}</strong> and the password above to log in and view bookings &amp; payments.
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setTouched({}); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Creating..." : "Create Owner"}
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
            <input type="text" className="input-field mb-4" placeholder="New password (min 6 chars)"
              value={newPwd} onChange={e => setNewPwd(e.target.value)} />
            <div className="flex gap-3">
              <button onClick={() => { setResetModal(null); setNewPwd(""); }} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleResetPwd} className="btn-primary flex-1">Reset</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
