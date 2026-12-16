import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Plus, Edit2, Trash2, X, Image as ImgIcon, CheckCircle,
  BedDouble, MapPin, Search, Filter, Eye, Wrench, RefreshCw,
  Navigation, Loader
} from "lucide-react";
import { propertiesAPI, usersAPI } from "../../../api";
import { formatETB, getErrorMsg, buildImageUrl } from "../../../utils/helpers";
import { useAuth } from "../../../context/AuthContext";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import ImageManager from "../../../components/property/ImageManager";
import toast from "react-hot-toast";

const TYPES      = ["house", "apartment", "office", "other"];
const TYPE_ICON  = { house:"🏠", apartment:"🏢", office:"🏗️", other:"🏘️" };
const TYPE_LABEL = { house:"House", apartment:"Apartment", office:"Office", other:"Other" };

const STATUS_OPTS = [
  { value:"available",   label:"Available",   icon:"✅", cls:"bg-green-100 text-green-700" },
  { value:"maintenance", label:"Maintenance", icon:"🔧", cls:"bg-amber-100 text-amber-700" },
  { value:"unavailable", label:"Unavailable", icon:"⛔", cls:"bg-red-100 text-red-700" },
];

const EMPTY = {
  title:"", description:"", property_type:"house", address:"",
  sub_city:"", woreda:"", monthly_price:"",
  bedrooms:"", bathrooms:"", area_sqm:"",
  floor_number:"", total_floors:"",
  is_furnished:false, has_parking:false, has_water:true,
  has_electricity:true, has_internet:false, is_available:true,
  owner_id:"", available_from:"",
  latitude:"", longitude:"",
};

export default function SubPropertiesPage() {
  const { user } = useAuth();

  // List state
  const [properties,  setProperties]  = useState([]);
  const [owners,      setOwners]       = useState([]);
  const [meta,        setMeta]         = useState(null);
  const [loading,     setLoading]      = useState(true);
  const [typeFilter,  setTypeFilter]   = useState("");
  const [searchTerm,  setSearchTerm]   = useState("");
  const [page,        setPage]         = useState(1);

  // Modal state
  const [modal,       setModal]        = useState(null); // "add"|"edit"|"img"|"status"|"view"
  const [editing,     setEditing]      = useState(null);
  const [form,        setForm]         = useState(EMPTY);
  const [saving,      setSaving]       = useState(false);
  const [imgProp,     setImgProp]      = useState(null);
  const [statusProp,  setStatusProp]   = useState(null);
  const [statusVal,   setStatusVal]    = useState("available");
  const [statusNote,  setStatusNote]   = useState("");
  const [viewProp,    setViewProp]     = useState(null);
  const [errors,      setErrors]       = useState({});
  const [geocoding,   setGeocoding]    = useState(false);

  // Load data
  const load = () => {
    setLoading(true);
    propertiesAPI.list({ type: typeFilter, search: searchTerm, page, per_page: 12 })
      .then(({ data }) => { setProperties(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [typeFilter, searchTerm, page]);

  useEffect(() => {
    usersAPI.list({ role:"owner", per_page:100 })
      .then(({ data }) => setOwners(data.data || []));
  }, []);

  const set = (k) => (e) =>
    setForm(f => ({ ...f, [k]: e.target.type==="checkbox" ? e.target.checked : e.target.value }));

  // ── Validate ────────────────────────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.title.trim())         errs.title         = "Title is required";
    else if (form.title.length < 3) errs.title         = "Title must be at least 3 characters";
    if (!form.address.trim())       errs.address       = "Address is required";
    if (!form.monthly_price || parseFloat(form.monthly_price) <= 0)
                                    errs.monthly_price = "Monthly price must be greater than 0";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ── Geocode address → lat/lng via OpenStreetMap Nominatim ──────────────────
  const geocodeAddress = async () => {
    // Build a search query from address fields
    const parts = [form.address, form.sub_city, form.woreda, "Ethiopia"].filter(Boolean);
    const query = parts.join(", ");
    if (!form.address.trim()) {
      toast.error("Enter an address first to get coordinates");
      return;
    }
    setGeocoding(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
      const res  = await fetch(url, {
        headers: { "Accept-Language": "en", "User-Agent": "HouseRentalET/1.0" },
      });
      const data = await res.json();
      if (!data || data.length === 0) {
        toast.error("Location not found. Try a more specific address.");
        return;
      }
      const { lat, lon, display_name } = data[0];
      setForm(f => ({ ...f, latitude: parseFloat(lat).toFixed(6), longitude: parseFloat(lon).toFixed(6) }));
      toast.success(`📍 Location found: ${display_name.slice(0, 60)}...`);
    } catch {
      toast.error("Could not reach location service. Check your internet connection.");
    } finally {
      setGeocoding(false);
    }
  };

  // ── Open Add ────────────────────────────────────────────────────────────────
  const openAdd = (type = "") => {
    setEditing(null);
    setForm({ ...EMPTY, property_type: type || "house" });
    setErrors({});
    setModal("add");
  };

  // ── Open Edit ───────────────────────────────────────────────────────────────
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
    setErrors({});
    setModal("edit");
  };

  // ── Save ─────────────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        monthly_price: parseFloat(form.monthly_price),
        bedrooms:      form.bedrooms      !== "" ? parseInt(form.bedrooms)      : undefined,
        bathrooms:     form.bathrooms     !== "" ? parseInt(form.bathrooms)     : undefined,
        area_sqm:      form.area_sqm      !== "" ? parseFloat(form.area_sqm)   : undefined,
        floor_number:  form.floor_number  !== "" ? parseInt(form.floor_number) : undefined,
        total_floors:  form.total_floors  !== "" ? parseInt(form.total_floors) : undefined,
        latitude:      form.latitude      !== "" ? parseFloat(form.latitude)   : undefined,
        longitude:     form.longitude     !== "" ? parseFloat(form.longitude)  : undefined,
        city_id: user?.city_id,
      };
      if (editing) {
        await propertiesAPI.update(editing.id, payload);
        toast.success("✅ Property updated successfully");
      } else {
        const { data } = await propertiesAPI.create(payload);
        toast.success("✅ Property created! Add images using the 📷 button.");
        setModal(null);
        load();
        // Open image manager immediately for new properties
        setTimeout(() => setImgProp({ ...data.data, images: [] }), 300);
        setSaving(false);
        return;
      }
      setModal(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDelete = async (p) => {
    if (!confirm(`Delete "${p.title}"?\n\nThis cannot be undone.`)) return;
    try {
      await propertiesAPI.delete(p.id);
      toast.success("Property deleted");
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Verify ───────────────────────────────────────────────────────────────────
  const handleVerify = async (id) => {
    try { await propertiesAPI.verify(id); toast.success("Property verified ✅"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Status update ─────────────────────────────────────────────────────────────
  const openStatus = (p) => {
    setStatusProp(p);
    setStatusVal(p.is_available ? "available" : "unavailable");
    setStatusNote("");
  };
  const handleStatusSave = async () => {
    try {
      await propertiesAPI.updateStatus(statusProp.id, {
        is_available: statusVal === "available",
        maintenance_note: statusNote,
      });
      toast.success("Status updated");
      setStatusProp(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Manage all property types in {user?.city_name || "your city"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => openAdd("house")}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors">
            🏠 Add House
          </button>
          <button onClick={() => openAdd("apartment")}
            className="flex items-center gap-1.5 px-3 py-2 bg-purple-600 text-white rounded-xl text-sm font-semibold hover:bg-purple-700 transition-colors">
            🏢 Add Apartment
          </button>
          <button onClick={() => openAdd("office")}
            className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors">
            🏗️ Add Office
          </button>
          <button onClick={() => openAdd("other")}
            className="flex items-center gap-1.5 px-3 py-2 bg-orange-600 text-white rounded-xl text-sm font-semibold hover:bg-orange-700 transition-colors">
            🏘️ Add Other
          </button>
        </div>
      </div>

      {/* ── Search + Filter ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-primary-300 focus-within:border-primary-400">
          <Search size={16} className="text-gray-400 flex-shrink-0" />
          <input className="flex-1 bg-transparent text-sm outline-none"
            placeholder="Search by title or address..."
            value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setPage(1); }} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", ...TYPES].map(t => (
            <button key={t} onClick={() => { setTypeFilter(t); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                typeFilter === t
                  ? "bg-primary-600 text-white"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
              }`}>
              {t ? TYPE_ICON[t] : <Filter size={14} />}
              {t ? TYPE_LABEL[t] : "All"}
            </button>
          ))}
        </div>
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {TYPES.map(t => {
          const count = properties.filter(p => p.property_type === t).length;
          return (
            <div key={t} className="bg-white rounded-2xl border border-gray-100 p-3 flex items-center gap-3 shadow-sm">
              <span className="text-2xl">{TYPE_ICON[t]}</span>
              <div>
                <p className="text-xl font-black text-gray-900">{meta?.total ? Math.round(meta.total * count / (properties.length || 1)) : count}</p>
                <p className="text-xs text-gray-500">{TYPE_LABEL[t]}s</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Properties Table ── */}
      {loading ? <LoadingSpinner text="Loading properties..." /> : (
        <>
          <div className="card overflow-hidden">
            {properties.length === 0 ? (
              <div className="py-20 text-center text-gray-400">
                <span className="text-6xl mb-4 block">🏘️</span>
                <p className="font-semibold text-lg text-gray-600">No properties found</p>
                <p className="text-sm mt-1">Add your first property using the buttons above</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">Property</th>
                      <th className="table-header text-left">Type</th>
                      <th className="table-header text-left hidden md:table-cell">Owner</th>
                      <th className="table-header text-left">Price/mo</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Verified</th>
                      <th className="table-header text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {properties.map(p => (
                      <tr key={p.id} className="hover:bg-gray-50 transition-colors group">
                        {/* Property */}
                        <td className="table-cell">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-10 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                              <img src={buildImageUrl(p.primary_image)} alt=""
                                className="w-full h-full object-cover"
                                onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&q=60"; }} />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-800 truncate max-w-[180px]">{p.title}</p>
                              <p className="text-xs text-gray-400 flex items-center gap-0.5 truncate max-w-[180px]">
                                <MapPin size={9} className="text-primary-400" />{p.address}
                              </p>
                            </div>
                          </div>
                        </td>
                        {/* Type */}
                        <td className="table-cell">
                          <span className="flex items-center gap-1.5 capitalize font-medium text-gray-700">
                            {TYPE_ICON[p.property_type]} {p.property_type}
                          </span>
                        </td>
                        {/* Owner */}
                        <td className="table-cell hidden md:table-cell text-gray-600">
                          {p.owner_name || <span className="text-gray-300 italic text-xs">No owner</span>}
                        </td>
                        {/* Price */}
                        <td className="table-cell font-bold text-primary-700">{formatETB(p.monthly_price)}</td>
                        {/* Status */}
                        <td className="table-cell">
                          <button onClick={() => openStatus(p)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border transition-colors hover:opacity-80 ${
                              p.is_available ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"
                            }`}>
                            {p.is_available ? "✅ Available" : "⚠️ Unavailable"}
                          </button>
                        </td>
                        {/* Verified */}
                        <td className="table-cell">
                          {p.is_verified
                            ? <span className="badge badge-green flex items-center gap-1 w-fit"><CheckCircle size={10} /> Verified</span>
                            : <button onClick={() => handleVerify(p.id)}
                                className="text-xs text-amber-600 hover:underline font-semibold">
                                Verify ↗
                              </button>
                          }
                        </td>
                        {/* Actions */}
                        <td className="table-cell text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* View Detail */}
                            <button onClick={() => { setViewProp(p); setModal("view"); }}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="View Details">
                              <Eye size={14} />
                            </button>
                            {/* Images */}
                            <button onClick={() => setImgProp(p)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Manage Images">
                              <ImgIcon size={14} />
                            </button>
                            {/* Rooms (apartment only) */}
                            {p.property_type === "apartment" && (
                              <Link to={`/admin/sub/rooms/${p.id}`}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors" title="Manage Rooms">
                                <BedDouble size={14} />
                              </Link>
                            )}
                            {/* Status */}
                            <button onClick={() => openStatus(p)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-amber-600 hover:bg-amber-50 transition-colors" title="Change Status">
                              <Wrench size={14} />
                            </button>
                            {/* Edit */}
                            <button onClick={() => openEdit(p)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Edit">
                              <Edit2 size={14} />
                            </button>
                            {/* Delete */}
                            <button onClick={() => handleDelete(p)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          ADD / EDIT PROPERTY MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {(modal === "add" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[94vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0 bg-gradient-to-r from-primary-50 to-white rounded-t-2xl">
              <div>
                <h3 className="font-black text-gray-900 text-lg flex items-center gap-2">
                  <span>{TYPE_ICON[form.property_type] || "🏘️"}</span>
                  {modal === "add" ? `Add New ${TYPE_LABEL[form.property_type]}` : `Edit: ${editing?.title?.slice(0, 30)}`}
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {modal === "add" ? "Fill in the details below. * fields are required." : "Update property information"}
                </p>
              </div>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="overflow-y-auto flex-1 px-6 py-5 space-y-5">

              {/* ── Type Selector ── */}
              {modal === "add" && (
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Property Type</label>
                  <div className="grid grid-cols-4 gap-2">
                    {TYPES.map(t => (
                      <button key={t} type="button" onClick={() => setForm(f => ({ ...f, property_type: t }))}
                        className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 transition-all ${
                          form.property_type === t ? "border-primary-500 bg-primary-50 shadow-sm" : "border-gray-200 hover:border-gray-300"
                        }`}>
                        <span className="text-2xl">{TYPE_ICON[t]}</span>
                        <span className="text-xs font-semibold text-gray-700">{TYPE_LABEL[t]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Basic Info ── */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Basic Information</label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Title <span className="text-red-500">*</span></label>
                    <input className={`input-field ${errors.title ? "border-red-400 ring-2 ring-red-100" : ""}`}
                      placeholder={`e.g. Modern 3-Bedroom ${TYPE_LABEL[form.property_type]} in Bole`}
                      value={form.title} onChange={set("title")} />
                    {errors.title && <p className="text-xs text-red-600 mt-1 flex items-center gap-1">⚠️ {errors.title}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Monthly Price (ETB) <span className="text-red-500">*</span></label>
                      <input type="number" min="0" className={`input-field ${errors.monthly_price ? "border-red-400" : ""}`}
                        placeholder="25000" value={form.monthly_price} onChange={set("monthly_price")} />
                      {errors.monthly_price && <p className="text-xs text-red-600 mt-1">⚠️ {errors.monthly_price}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Assign Owner/Landlord</label>
                      <select className="input-field" value={form.owner_id} onChange={set("owner_id")}>
                        <option value="">— No owner yet —</option>
                        {owners.map(o => <option key={o.id} value={o.id}>{o.full_name} ({o.email})</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                    <textarea className="input-field resize-none" rows={2}
                      placeholder="Describe the property — features, condition, nearby landmarks..."
                      value={form.description} onChange={set("description")} />
                  </div>
                </div>
              </div>

              {/* ── Location ── */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Location</label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Address <span className="text-red-500">*</span></label>
                    <input className={`input-field ${errors.address ? "border-red-400" : ""}`}
                      placeholder="Street address, building name"
                      value={form.address} onChange={set("address")} />
                    {errors.address && <p className="text-xs text-red-600 mt-1">⚠️ {errors.address}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Sub-City</label>
                      <input className="input-field" placeholder="e.g. Bole" value={form.sub_city} onChange={set("sub_city")} />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1">Woreda</label>
                      <input className="input-field" placeholder="e.g. 03" value={form.woreda} onChange={set("woreda")} />
                    </div>
                  </div>

                  {/* GPS Coordinates with auto-fetch */}
                  <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-blue-900 flex items-center gap-1.5">
                          <MapPin size={14} className="text-blue-600" /> GPS Coordinates
                        </p>
                        <p className="text-xs text-blue-600 mt-0.5">
                          Auto-fill from address or enter manually
                        </p>
                      </div>
                      <button type="button" onClick={geocodeAddress} disabled={geocoding}
                        className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm">
                        {geocoding
                          ? <><Loader size={13} className="animate-spin" /> Finding...</>
                          : <><Navigation size={13} /> Get Location</>}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-blue-800 mb-1">
                          Latitude <span className="text-blue-500 font-normal">(e.g. 9.0054)</span>
                        </label>
                        <input type="number" step="any" className="input-field text-sm"
                          placeholder="9.005401"
                          value={form.latitude} onChange={set("latitude")} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-blue-800 mb-1">
                          Longitude <span className="text-blue-500 font-normal">(e.g. 38.7636)</span>
                        </label>
                        <input type="number" step="any" className="input-field text-sm"
                          placeholder="38.763611"
                          value={form.longitude} onChange={set("longitude")} />
                      </div>
                    </div>

                    {/* Live map preview link */}
                    {form.latitude && form.longitude &&
                     !isNaN(parseFloat(form.latitude)) && !isNaN(parseFloat(form.longitude)) && (
                      <a href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 text-xs text-blue-700 font-semibold hover:underline bg-white border border-blue-200 rounded-xl px-3 py-2 w-fit">
                        <MapPin size={12} className="text-red-500" />
                        📍 Preview on Google Maps ({parseFloat(form.latitude).toFixed(4)}, {parseFloat(form.longitude).toFixed(4)})
                        <span className="text-blue-400">↗</span>
                      </a>
                    )}

                    <p className="text-xs text-blue-500 flex items-center gap-1">
                      💡 Tip: Fill in Address &amp; Sub-City first, then click <strong>Get Location</strong> to auto-fill coordinates from the internet.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── Property Details ── */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Property Details</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ["Bedrooms",    "bedrooms",     "3"],
                    ["Bathrooms",   "bathrooms",    "2"],
                    ["Area (m²)",   "area_sqm",     "120"],
                    ["Floor No.",   "floor_number", "2"],
                    ["Total Floors","total_floors", "5"],
                    ["Avail. From", "available_from",""],
                  ].map(([label, key, ph]) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                      <input type={key === "available_from" ? "date" : "number"}
                        min="0" className="input-field" placeholder={ph}
                        value={form[key]} onChange={set(key)} />
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Utilities & Features ── */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Utilities & Features</label>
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
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                        form[key] ? "border-primary-400 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
                      }`}>
                      <input type="checkbox" className="w-4 h-4 accent-primary-600 flex-shrink-0"
                        checked={form[key]} onChange={set(key)} />
                      <span className="text-sm font-medium">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </form>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-shrink-0">
              <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 py-2.5">
                {saving
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Saving...</span>
                  : modal === "add" ? `Create ${TYPE_LABEL[form.property_type]}` : "Save Changes"
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          VIEW DETAIL MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {modal === "view" && viewProp && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">{TYPE_ICON[viewProp.property_type]} {viewProp.title}</h3>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <img src={buildImageUrl(viewProp.primary_image)} alt=""
                className="w-full h-40 object-cover rounded-2xl"
                onError={e => { e.target.src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }} />
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["Type",         TYPE_LABEL[viewProp.property_type]],
                  ["Price",        `${formatETB(viewProp.monthly_price)}/mo`],
                  ["City",         viewProp.city_name],
                  ["Address",      viewProp.address],
                  ["Bedrooms",     viewProp.bedrooms ?? "—"],
                  ["Bathrooms",    viewProp.bathrooms ?? "—"],
                  ["Area",         viewProp.area_sqm ? `${viewProp.area_sqm} m²` : "—"],
                  ["Owner",        viewProp.owner_name || "No owner"],
                  ["Status",       viewProp.is_available ? "✅ Available" : "⚠️ Unavailable"],
                  ["Verified",     viewProp.is_verified ? "✅ Yes" : "❌ Not yet"],
                ].map(([label, value]) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                    <p className="font-semibold text-gray-800 text-sm truncate">{value}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => { setModal(null); openEdit(viewProp); }} className="btn-primary flex-1">
                  <Edit2 size={14} /> Edit Property
                </button>
                {viewProp.property_type === "apartment" && (
                  <Link to={`/admin/sub/rooms/${viewProp.id}`}
                    className="btn-secondary flex-1 flex items-center justify-center gap-2" onClick={() => setModal(null)}>
                    <BedDouble size={14} /> Manage Rooms
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          STATUS MANAGEMENT MODAL
      ══════════════════════════════════════════════════════════════════════ */}
      {statusProp && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">🔧 Manage Status</h3>
                <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{statusProp.title}</p>
              </div>
              <button onClick={() => setStatusProp(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="space-y-2.5 mb-5">
              {STATUS_OPTS.map(opt => (
                <button key={opt.value} type="button" onClick={() => setStatusVal(opt.value)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                    statusVal === opt.value ? `${opt.cls} border-current` : "border-gray-200 hover:border-gray-300"
                  }`}>
                  <span className="text-2xl">{opt.icon}</span>
                  <div>
                    <p className="font-bold text-sm">{opt.label}</p>
                    <p className="text-xs text-gray-500">
                      {opt.value === "available" ? "Ready for booking by tenants" :
                       opt.value === "maintenance" ? "Under repair — no new bookings" :
                       "Blocked — not shown as available"}
                    </p>
                  </div>
                  {statusVal === opt.value && <CheckCircle size={18} className="ml-auto text-current flex-shrink-0" />}
                </button>
              ))}
            </div>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Note for tenants <span className="text-gray-400 font-normal text-xs">(optional)</span>
              </label>
              <textarea className="input-field resize-none" rows={2}
                placeholder="e.g. Under renovation until Jan 2027..."
                value={statusNote} onChange={e => setStatusNote(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setStatusProp(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleStatusSave} className="btn-primary flex-1">Update Status</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Image Manager ── */}
      {imgProp && (
        <ImageManager
          property={imgProp}
          onClose={() => { setImgProp(null); load(); }}
          onUpdated={(updated) => setImgProp(updated)}
        />
      )}
    </div>
  );
}
