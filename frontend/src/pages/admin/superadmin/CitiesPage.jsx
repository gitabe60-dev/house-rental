import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, MapPin, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { citiesAPI } from "../../../api";
import { getErrorMsg } from "../../../utils/helpers";
import FormField from "../../../components/common/FormField";
import { validateCityName, validateForm, hasErrors } from "../../../utils/validators";
import toast from "react-hot-toast";
import LoadingSpinner from "../../../components/common/LoadingSpinner";

const EMPTY = { name: "", region: "", country: "Ethiopia", latitude: "", longitude: "" };

export default function CitiesPage() {
  const [cities, setCities]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm]       = useState(EMPTY);
  const [saving, setSaving]   = useState(false);

  const load = () => {
    setLoading(true);
    citiesAPI.list({ all: "true" })
      .then(({ data }) => setCities(data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openAdd  = () => { setEditing(null); setForm(EMPTY); setShowForm(true); };
  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, region: c.region, country: c.country, latitude: c.latitude || "", longitude: c.longitude || "" });
    setShowForm(true);
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const [touched, setTouched] = useState({});
  const touch = (k) => setTouched(t => ({ ...t, [k]: true }));
  const touchAll = () => setTouched({ name: true, region: true });

  const formErrors = validateForm({
    name:   validateCityName(form.name, "City name"),
    region: validateCityName(form.region, "Region"),
  });

  const handleSave = async (e) => {
    e.preventDefault();
    touchAll();
    if (hasErrors(formErrors)) return;
    setSaving(true);
    try {
      if (editing) {
        await citiesAPI.update(editing.id, form);
        toast.success("City updated");
      } else {
        await citiesAPI.create(form);
        toast.success("City created");
      }
      setShowForm(false);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleToggle = async (city) => {
    try {
      await citiesAPI.update(city.id, { is_active: !city.is_active });
      toast.success(`City ${city.is_active ? "deactivated" : "activated"}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Deactivate this city? Sub-admins assigned to it will remain.")) return;
    try { await citiesAPI.delete(id); toast.success("City deactivated"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cities</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage operational cities across Ethiopia</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} /> Add City
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center">
            <MapPin size={20} className="text-primary-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{cities.length}</p>
            <p className="text-xs text-gray-500">Total Cities</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <CheckCircle size={20} className="text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{cities.filter(c => c.is_active).length}</p>
            <p className="text-xs text-gray-500">Active Cities</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
            <XCircle size={20} className="text-red-500" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{cities.filter(c => !c.is_active).length}</p>
            <p className="text-xs text-gray-500">Inactive Cities</p>
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading cities..." /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="table-header text-left">#</th>
                  <th className="table-header text-left">City Name</th>
                  <th className="table-header text-left">Region</th>
                  <th className="table-header text-left">Country</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {cities.map((c, i) => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="table-cell text-gray-400">{i + 1}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                          <MapPin size={14} className="text-primary-600" />
                        </div>
                        <span className="font-semibold text-gray-800">{c.name}</span>
                      </div>
                    </td>
                    <td className="table-cell text-gray-600">{c.region}</td>
                    <td className="table-cell text-gray-500">{c.country}</td>
                    <td className="table-cell">
                      <span className={`badge ${c.is_active ? "badge-green" : "badge-red"}`}>
                        {c.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(c)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleToggle(c)}
                          className={`p-1.5 rounded-lg transition-colors ${c.is_active ? "text-gray-400 hover:text-amber-600 hover:bg-amber-50" : "text-gray-400 hover:text-green-600 hover:bg-green-50"}`}
                          title={c.is_active ? "Deactivate" : "Activate"}>
                          {c.is_active ? <XCircle size={15} /> : <CheckCircle size={15} />}
                        </button>
                        <button onClick={() => handleDelete(c.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {cities.length === 0 && (
              <div className="py-16 text-center text-gray-400">
                <MapPin size={40} className="mx-auto mb-3 opacity-20" />
                <p className="font-medium">No cities yet</p>
                <button onClick={openAdd} className="btn-primary mt-4 text-sm">Add First City</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg">
                {editing ? `Edit — ${editing.name}` : "Add New City"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} noValidate className="p-6 space-y-4">
              <FormField label="City Name" required
                error={formErrors.name} touched={!!touched.name} showSuccess
                hint="Letters and spaces only — e.g. Addis Ababa">
                <input className="input-field pr-9" placeholder="e.g. Addis Ababa"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  onBlur={() => touch("name")} />
              </FormField>

              <FormField label="Region" required
                error={formErrors.region} touched={!!touched.region} showSuccess
                hint="Administrative region — e.g. Addis Ababa">
                <input className="input-field pr-9" placeholder="e.g. Addis Ababa"
                  value={form.region}
                  onChange={e => setForm(f => ({ ...f, region: e.target.value }))}
                  onBlur={() => touch("region")} />
              </FormField>

              <FormField label="Country" hint="Defaults to Ethiopia if left blank">
                <input className="input-field" value={form.country}
                  onChange={e => setForm(f => ({ ...f, country: e.target.value }))} />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Latitude" hint="e.g. 9.0054 (optional)">
                  <input type="number" step="any" className="input-field" placeholder="9.0054"
                    value={form.latitude}
                    onChange={e => setForm(f => ({ ...f, latitude: e.target.value }))} />
                </FormField>
                <FormField label="Longitude" hint="e.g. 38.7636 (optional)">
                  <input type="number" step="any" className="input-field" placeholder="38.7636"
                    value={form.longitude}
                    onChange={e => setForm(f => ({ ...f, longitude: e.target.value }))} />
                </FormField>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setTouched({}); }} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving..." : editing ? "Update City" : "Create City"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
