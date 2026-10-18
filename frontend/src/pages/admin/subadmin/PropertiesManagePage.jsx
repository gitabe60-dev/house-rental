import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, CheckCircle, Upload, X } from "lucide-react";
import { propertiesAPI, citiesAPI, usersAPI } from "../../../api";
import { formatETB, statusBadge, getErrorMsg, buildImageUrl } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import toast from "react-hot-toast";
import { useAuth } from "../../../context/AuthContext";

const EMPTY = {
  title: "", description: "", property_type: "house", city_id: "",
  owner_id: "", address: "", sub_city: "", woreda: "",
  monthly_price: "", bedrooms: "", bathrooms: "", area_sqm: "",
  is_furnished: false, has_parking: false, has_water: true,
  has_electricity: true, has_internet: false, is_available: true,
};

export default function PropertiesManagePage() {
  const { user, isRole } = useAuth();
  const [properties, setProperties] = useState([]);
  const [meta, setMeta]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [showForm, setShowForm]     = useState(false);
  const [editing, setEditing]       = useState(null);
  const [form, setForm]             = useState(EMPTY);
  const [saving, setSaving]         = useState(false);
  const [owners, setOwners]         = useState([]);
  const [cities, setCities]         = useState([]);
  const [page, setPage]             = useState(1);
  const [imgModal, setImgModal]     = useState(null);

  const load = () => {
    setLoading(true);
    propertiesAPI.list({ page, per_page: 10 })
      .then(({ data }) => { setProperties(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  useEffect(() => {
    usersAPI.list({ role: "owner", per_page: 100 }).then(({ data }) => setOwners(data.data || []));
    citiesAPI.list().then(({ data }) => setCities(data.data || []));
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY, city_id: user?.city_id || "" });
    setShowForm(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title, description: p.description, property_type: p.property_type,
      city_id: p.city_id, owner_id: p.owner_id || "", address: p.address,
      sub_city: p.sub_city || "", woreda: p.woreda || "",
      monthly_price: p.monthly_price, bedrooms: p.bedrooms ?? "",
      bathrooms: p.bathrooms ?? "", area_sqm: p.area_sqm ?? "",
      is_furnished: p.is_furnished, has_parking: p.has_parking,
      has_water: p.has_water, has_electricity: p.has_electricity,
      has_internet: p.has_internet, is_available: p.is_available,
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        monthly_price: parseFloat(form.monthly_price),
        bedrooms:  form.bedrooms  !== "" ? parseInt(form.bedrooms)  : undefined,
        bathrooms: form.bathrooms !== "" ? parseInt(form.bathrooms) : undefined,
        area_sqm:  form.area_sqm  !== "" ? parseFloat(form.area_sqm): undefined,
      };
      if (editing) {
        await propertiesAPI.update(editing.id, payload);
        toast.success("Property updated");
      } else {
        await propertiesAPI.create(payload);
        toast.success("Property created");
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(getErrorMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this property?")) return;
    try { await propertiesAPI.delete(id); toast.success("Deleted"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleVerify = async (id) => {
    try { await propertiesAPI.verify(id); toast.success("Property verified"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !imgModal) return;
    const fd = new FormData();
    fd.append("image", file);
    try {
      await propertiesAPI.uploadImage(imgModal.id, fd);
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(getErrorMsg(err));
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} /> Add Property
        </button>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {properties.length === 0 ? (
            <div className="card p-12 text-center text-gray-400">
              <Building2 size={40} className="mx-auto mb-3 opacity-30" />
              <p>No properties yet. Add your first one!</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-50">
                      <th className="table-header text-left">Property</th>
                      <th className="table-header text-left">Type</th>
                      <th className="table-header text-left">Price</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Verified</th>
                      <th className="table-header" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {properties.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50">
                        <td className="table-cell">
                          <div className="flex items-center gap-3">
                            <img src={buildImageUrl(p.primary_image)} alt=""
                              className="w-10 h-10 rounded-lg object-cover bg-gray-100"
                              onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                            <div>
                              <p className="font-medium text-gray-800 truncate max-w-[150px]">{p.title}</p>
                              <p className="text-xs text-gray-400">{p.city_name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell capitalize">{p.property_type}</td>
                        <td className="table-cell font-semibold text-primary-700">{formatETB(p.monthly_price)}/mo</td>
                        <td className="table-cell">
                          <span className={`badge ${p.is_available ? "badge-green" : "badge-red"}`}>
                            {p.is_available ? "Available" : "Unavailable"}
                          </span>
                        </td>
                        <td className="table-cell">
                          {p.is_verified
                            ? <span className="badge badge-green">✓ Verified</span>
                            : <button onClick={() => handleVerify(p.id)} className="text-xs text-amber-600 hover:underline font-medium">Verify</button>
                          }
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center gap-1">
                            <button onClick={() => openEdit(p)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded">
                              <Edit2 size={14} />
                            </button>
                            <button onClick={() => setImgModal(p)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded">
                              <Upload size={14} />
                            </button>
                            <button onClick={() => handleDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* Add/Edit Property Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white">
              <h3 className="font-bold text-gray-900 text-lg">{editing ? "Edit Property" : "Add New Property"}</h3>
              <button onClick={() => setShowForm(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
                  <input className="input-field" value={form.title} onChange={set("title")} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Type *</label>
                  <select className="input-field" value={form.property_type} onChange={set("property_type")}>
                    {["house","apartment","office","other"].map((t) => (
                      <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                    ))}
                  </select>
                </div>
                {isRole("super_admin") && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">City *</label>
                    <select className="input-field" value={form.city_id} onChange={set("city_id")} required>
                      <option value="">Select city</option>
                      {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Owner</label>
                  <select className="input-field" value={form.owner_id} onChange={set("owner_id")}>
                    <option value="">No owner assigned</option>
                    {owners.map((o) => <option key={o.id} value={o.id}>{o.full_name} ({o.email})</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Address *</label>
                  <input className="input-field" value={form.address} onChange={set("address")} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Monthly Price (ETB) *</label>
                  <input type="number" min="0" className="input-field" value={form.monthly_price} onChange={set("monthly_price")} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Bedrooms</label>
                  <input type="number" min="0" className="input-field" value={form.bedrooms} onChange={set("bedrooms")} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Bathrooms</label>
                  <input type="number" min="0" className="input-field" value={form.bathrooms} onChange={set("bathrooms")} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Area (m²)</label>
                  <input type="number" min="0" className="input-field" value={form.area_sqm} onChange={set("area_sqm")} />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                  <textarea className="input-field resize-none" rows={3} value={form.description} onChange={set("description")} />
                </div>
              </div>

              {/* Checkboxes */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  ["is_furnished", "Furnished"],
                  ["has_parking", "Parking"],
                  ["has_water", "Water"],
                  ["has_electricity", "Electricity"],
                  ["has_internet", "Internet"],
                  ["is_available", "Available"],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 rounded text-primary-600"
                      checked={form[key]} onChange={set(key)} />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving…" : editing ? "Update Property" : "Create Property"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Upload Modal */}
      {imgModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900">Upload Image</h3>
              <button onClick={() => setImgModal(null)} className="p-1 text-gray-400 hover:text-gray-600 rounded"><X size={18} /></button>
            </div>
            <p className="text-sm text-gray-600 mb-4">Upload an image for <strong>{imgModal.title}</strong></p>
            <input type="file" accept="image/*" onChange={handleImageUpload}
              className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-primary-50 file:text-primary-700 file:font-medium hover:file:bg-primary-100 cursor-pointer" />
            <button onClick={() => setImgModal(null)} className="btn-ghost w-full mt-3">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
