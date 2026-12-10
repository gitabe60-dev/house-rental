import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, Image, CheckCircle, BedDouble, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { propertiesAPI, usersAPI } from "../../../api";
import { formatETB, getErrorMsg, buildImageUrl } from "../../../utils/helpers";
import { useAuth } from "../../../context/AuthContext";
import FormField from "../../../components/common/FormField";
import {
  validateTitle, validateAddress, validatePrice,
  validatePositiveNumber, validateForm, hasErrors
} from "../../../utils/validators";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import ImageManager from "../../../components/property/ImageManager";
import toast from "react-hot-toast";

const TYPES = ["house", "apartment", "office", "other"];
const TYPE_ICON = { house: "🏠", apartment: "🏢", office: "🏗️", other: "🏘️" };

const EMPTY = {
  title: "", description: "", property_type: "house", address: "", sub_city: "", woreda: "",
  monthly_price: "", bedrooms: "", bathrooms: "", area_sqm: "", floor_number: "", total_floors: "",
  is_furnished: false, has_parking: false, has_water: true, has_electricity: true,
  has_internet: false, is_available: true, owner_id: "", available_from: "",
  latitude: "", longitude: "",
};

export default function SubPropertiesPage() {
  const { user, isRole } = useAuth();
  const [properties, setProperties] = useState([]);
  const [owners, setOwners]         = useState([]);
  const [meta, setMeta]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage]             = useState(1);
  const [showForm, setShowForm]     = useState(false);
  const [editing, setEditing]       = useState(null);
  const [form, setForm]             = useState(EMPTY);
  const [saving, setSaving]         = useState(false);
  const [imgProp, setImgProp]       = useState(null); // property for ImageManager

  const load = () => {
    setLoading(true);
    propertiesAPI.list({ type: typeFilter, page, per_page: 10 })
      .then(({ data }) => { setProperties(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [typeFilter, page]);

  useEffect(() => {
    usersAPI.list({ role: "owner", per_page: 100 })
      .then(({ data }) => setOwners(data.data || []));
  }, []);

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY });
    setShowForm(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title, description: p.description || "",
      property_type: p.property_type, address: p.address,
      sub_city: p.sub_city || "", woreda: p.woreda || "",
      monthly_price: p.monthly_price,
      bedrooms: p.bedrooms ?? "", bathrooms: p.bathrooms ?? "",
      area_sqm: p.area_sqm ?? "", floor_number: p.floor_number ?? "",
      total_floors: p.total_floors ?? "",
      is_furnished: p.is_furnished, has_parking: p.has_parking,
      has_water: p.has_water, has_electricity: p.has_electricity,
      has_internet: p.has_internet, is_available: p.is_available,
      owner_id: p.owner_id || "", available_from: p.available_from || "",
      latitude: p.latitude ?? "", longitude: p.longitude ?? "",
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    // Validate required fields
    const titleErr   = validateTitle(form.title, "Property title");
    const addressErr = validateAddress(form.address);
    const priceErr   = validatePrice(form.monthly_price, "Monthly price");
    if (titleErr || addressErr || priceErr) {
      toast.error(titleErr || addressErr || priceErr);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        monthly_price: parseFloat(form.monthly_price) || 0,
        bedrooms:      form.bedrooms      !== "" ? parseInt(form.bedrooms)      : undefined,
        bathrooms:     form.bathrooms     !== "" ? parseInt(form.bathrooms)     : undefined,
        area_sqm:      form.area_sqm      !== "" ? parseFloat(form.area_sqm)   : undefined,
        floor_number:  form.floor_number  !== "" ? parseInt(form.floor_number) : undefined,
        total_floors:  form.total_floors  !== "" ? parseInt(form.total_floors) : undefined,
        city_id: user?.city_id,
        latitude:  form.latitude  !== "" ? parseFloat(form.latitude)  : undefined,
        longitude: form.longitude !== "" ? parseFloat(form.longitude) : undefined,
      };
      if (editing) {
        await propertiesAPI.update(editing.id, payload);
        toast.success("Property updated");
      } else {
        const { data } = await propertiesAPI.create(payload);
        toast.success("Property created — now add images below");
        setShowForm(false);
        // Open ImageManager immediately after creation
        setImgProp({ ...data.data, images: [] });
        load();
        setSaving(false);
        return;
      }
      setShowForm(false);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this property? This cannot be undone.")) return;
    try { await propertiesAPI.delete(id); toast.success("Property deleted"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleVerify = async (id) => {
    try { await propertiesAPI.verify(id); toast.success("Property verified"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleImageUpdate = (updated) => {
    setImgProp(updated);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage houses, apartments & offices</p>
        </div>
        <button onClick={openAdd} className="btn-primary"><Plus size={16} /> Add Property</button>
      </div>

      {/* Type Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {["", ...TYPES].map(t => (
          <button key={t} onClick={() => { setTypeFilter(t); setPage(1); }}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              typeFilter === t
                ? "bg-primary-600 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            {t && <span>{TYPE_ICON[t]}</span>}
            {t === "" ? "All Types" : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading properties..." /> : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header text-left">Property</th>
                    <th className="table-header text-left">Type</th>
                    <th className="table-header text-left">Owner</th>
                    <th className="table-header text-left">Price/mo</th>
                    <th className="table-header text-left">Status</th>
                    <th className="table-header text-left">Verified</th>
                    <th className="table-header text-left">Images</th>
                    <th className="table-header text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {properties.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          {/* Thumbnail */}
                          <div className="w-12 h-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 relative">
                            {p.primary_image ? (
                              <img src={buildImageUrl(p.primary_image)} alt=""
                                className="w-full h-full object-cover"
                                onError={e => { e.target.style.display="none"; }} />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-300">
                                <Image size={16} />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 truncate max-w-[160px]">{p.title}</p>
                            <p className="text-xs text-gray-400 truncate max-w-[160px]">{p.address}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="capitalize">{TYPE_ICON[p.property_type]} {p.property_type}</span>
                      </td>
                      <td className="table-cell text-gray-600">
                        {p.owner_name || <span className="text-gray-300 italic text-xs">No owner</span>}
                      </td>
                      <td className="table-cell font-semibold text-primary-700">{formatETB(p.monthly_price)}</td>
                      <td className="table-cell">
                        <span className={`badge ${p.is_available ? "badge-green" : "badge-red"}`}>
                          {p.is_available ? "Available" : "Unavailable"}
                        </span>
                      </td>
                      <td className="table-cell">
                        {p.is_verified
                          ? <span className="badge badge-green flex items-center gap-1"><CheckCircle size={10} /> Verified</span>
                          : <button onClick={() => handleVerify(p.id)} className="text-xs text-amber-600 hover:underline font-semibold">Verify</button>
                        }
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            onClick={() => setImgProp(p)}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors"
                          >
                            <Image size={13} />
                            {p.image_count > 0 ? `${p.image_count} imgs` : "Add"}
                          </button>
                          {p.property_type === "apartment" && (
                            <Link
                              to={`/admin/sub/rooms/${p.id}`}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100 transition-colors"
                            >
                              <BedDouble size={13} /> Rooms
                            </Link>
                          )}
                        </div>
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(p)} title="Edit"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => handleDelete(p.id)} title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {properties.length === 0 && (
                <div className="py-16 text-center text-gray-400">
                  <Image size={40} className="mx-auto mb-3 opacity-20" />
                  <p className="font-medium">No properties yet</p>
                  <button onClick={openAdd} className="btn-primary mt-4 text-sm">Add First Property</button>
                </div>
              )}
            </div>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* ── Add / Edit Property Modal ── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h3 className="font-bold text-gray-900 text-lg">
                {editing ? `Edit: ${editing.title}` : "Add New Property"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-5">

              {/* Basic Info */}
              <section>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Basic Information</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Title <span className="text-red-500">*</span></label>
                    <input className="input-field" placeholder="e.g. Modern 3-Bedroom in Bole" value={form.title} onChange={set("title")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Property Type <span className="text-red-500">*</span></label>
                    <select className="input-field" value={form.property_type} onChange={set("property_type")}>
                      {TYPES.map(t => <option key={t} value={t}>{TYPE_ICON[t]} {t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Price (ETB) <span className="text-red-500">*</span></label>
                    <input type="number" min="0" className="input-field" placeholder="25000" value={form.monthly_price} onChange={set("monthly_price")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Assign Owner</label>
                    <select className="input-field" value={form.owner_id} onChange={set("owner_id")}>
                      <option value="">— No owner yet —</option>
                      {owners.map(o => <option key={o.id} value={o.id}>{o.full_name} ({o.email})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Available From</label>
                    <input type="date" className="input-field" value={form.available_from} onChange={set("available_from")} />
                  </div>
                </div>
              </section>

              {/* Location */}
              <section>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Location</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Address <span className="text-red-500">*</span></label>
                    <input className="input-field" placeholder="Street address, building name" value={form.address} onChange={set("address")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Sub-City</label>
                    <input className="input-field" placeholder="e.g. Bole" value={form.sub_city} onChange={set("sub_city")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Woreda</label>
                    <input className="input-field" placeholder="e.g. 03" value={form.woreda} onChange={set("woreda")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Latitude <span className="text-gray-400 font-normal text-xs">(optional — e.g. 9.0054)</span>
                    </label>
                    <input type="number" step="any" className="input-field" placeholder="9.0054"
                      value={form.latitude} onChange={set("latitude")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Longitude <span className="text-gray-400 font-normal text-xs">(optional — e.g. 38.7636)</span>
                    </label>
                    <input type="number" step="any" className="input-field" placeholder="38.7636"
                      value={form.longitude} onChange={set("longitude")} />
                  </div>
                </div>
              </section>

              {/* Details */}
              <section>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Property Details</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ["Bedrooms",  "bedrooms",     "0"],
                    ["Bathrooms", "bathrooms",    "0"],
                    ["Area (m²)", "area_sqm",     "120"],
                    ["Floor No.", "floor_number", "1"],
                    ["Total Floors","total_floors","5"],
                  ].map(([label, key, ph]) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                      <input type="number" min="0" className="input-field" placeholder={ph} value={form[key]} onChange={set(key)} />
                    </div>
                  ))}
                </div>
              </section>

              {/* Description */}
              <section>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea className="input-field resize-none" rows={3}
                  placeholder="Describe the property — features, condition, nearby landmarks..."
                  value={form.description} onChange={set("description")} />
              </section>

              {/* Utilities & Features */}
              <section>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Utilities & Features</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    ["is_furnished",    "🛋️ Furnished"],
                    ["has_parking",     "🚗 Parking"],
                    ["has_water",       "💧 Water"],
                    ["has_electricity", "⚡ Electricity"],
                    ["has_internet",    "📶 Internet"],
                    ["is_available",    "✅ Available Now"],
                  ].map(([key, label]) => (
                    <label key={key}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                        form[key]
                          ? "border-primary-400 bg-primary-50 text-primary-700"
                          : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}>
                      <input type="checkbox" className="w-4 h-4 accent-primary-600" checked={form[key]} onChange={set(key)} />
                      <span className="text-sm font-medium">{label}</span>
                    </label>
                  ))}
                </div>
              </section>

              {!editing && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 flex items-start gap-2">
                  <Image size={13} className="flex-shrink-0 mt-0.5" />
                  <span>After creating the property, you'll be able to upload images (from your PC or URL).</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving..." : editing ? "Update Property" : "Create Property"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Image Manager Modal ── */}
      {imgProp && (
        <ImageManager
          property={imgProp}
          onClose={() => { setImgProp(null); load(); }}
          onUpdated={handleImageUpdate}
        />
      )}
    </div>
  );
}
