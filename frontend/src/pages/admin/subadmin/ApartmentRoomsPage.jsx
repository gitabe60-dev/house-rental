import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Plus, Edit2, Trash2, X, Eye, ArrowLeft,
  BedDouble, Users, CheckCircle, DollarSign,
  Upload, Link2, Image, Maximize
} from "lucide-react";
import { roomsAPI, propertiesAPI } from "../../../api";
import { formatETB, getErrorMsg, buildImageUrl } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const ROOM_TYPES = [
  { value: "studio",        label: "Studio",         icon: "🛏️"   },
  { value: "one_bedroom",   label: "1 Bedroom",      icon: "🛏️"   },
  { value: "two_bedroom",   label: "2 Bedroom",      icon: "🛏️🛏️" },
  { value: "three_bedroom", label: "3 Bedroom",      icon: "🛏️🛏️🛏️"},
  { value: "four_bedroom",  label: "4 Bedroom",      icon: "🏠"   },
  { value: "shared",        label: "Shared Room",    icon: "👥"   },
  { value: "other",         label: "Other",          icon: "📦"   },
];

const STATUS_CONFIG = {
  available:   { label: "Available",   cls: "bg-green-100 text-green-700",  dot: "bg-green-500"  },
  booked:      { label: "Booked",      cls: "bg-red-100 text-red-700",      dot: "bg-red-500"    },
  maintenance: { label: "Maintenance", cls: "bg-amber-100 text-amber-700",  dot: "bg-amber-500"  },
  unavailable: { label: "Unavailable", cls: "bg-gray-100 text-gray-500",    dot: "bg-gray-400"   },
};

const EMPTY = {
  room_number:"", room_type:"one_bedroom", floor_number:"",
  area_sqm:"", monthly_price:"", max_occupants:"1",
  is_furnished:false, has_private_bathroom:true, has_balcony:false,
  description:"", available_from:"", status:"available",
  image_url:"",
};

export default function ApartmentRoomsPage() {
  const { propertyId }   = useParams();
  const [property, setProp] = useState(null);
  const [rooms,    setRooms]   = useState([]);
  const [summary,  setSummary] = useState(null);
  const [loading,  setLoading] = useState(true);
  const [modal,    setModal]   = useState(null); // "add"|"edit"|"view"|"img"
  const [selected, setSelected]= useState(null);
  const [form,     setForm]    = useState(EMPTY);
  const [saving,   setSaving]  = useState(false);
  // Image upload state
  const [imgMode,  setImgMode] = useState("url"); // "url"|"file"
  const [imgUrl,   setImgUrl]  = useState("");
  const [imgFile,  setImgFile] = useState(null);
  const [imgPreview,setImgPreview]=useState(null);
  const [uploading,setUploading]=useState(false);
  const fileRef = useRef();

  const load = async () => {
    setLoading(true);
    try {
      const [p, r, s] = await Promise.all([
        propertiesAPI.getOne(propertyId),
        roomsAPI.listByProperty(propertyId),
        roomsAPI.summary(propertyId),
      ]);
      setProp(p.data.data);
      setRooms(r.data.data || []);
      setSummary(s.data.data);
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [propertyId]);

  const set = (k) => (e) =>
    setForm(f => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const openAdd  = () => { setSelected(null); setForm({ ...EMPTY }); setModal("add"); };
  const openEdit = (r) => {
    setSelected(r);
    setForm({
      room_number: r.room_number, room_type: r.room_type,
      floor_number: r.floor_number ?? "", area_sqm: r.area_sqm ?? "",
      monthly_price: r.monthly_price, max_occupants: r.max_occupants,
      is_furnished: r.is_furnished, has_private_bathroom: r.has_private_bathroom,
      has_balcony: r.has_balcony, description: r.description || "",
      available_from: r.available_from || "", status: r.status,
      image_url: r.image_url || "",
    });
    setModal("edit");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.room_number.trim()) { toast.error("Room number is required"); return; }
    if (!form.monthly_price || parseFloat(form.monthly_price) <= 0) {
      toast.error("Monthly price must be greater than 0"); return;
    }
    setSaving(true);
    const payload = {
      ...form,
      monthly_price: parseFloat(form.monthly_price),
      max_occupants: parseInt(form.max_occupants) || 1,
      floor_number:  form.floor_number !== "" ? parseInt(form.floor_number)  : undefined,
      area_sqm:      form.area_sqm     !== "" ? parseFloat(form.area_sqm)    : undefined,
    };
    try {
      if (modal === "add") {
        await roomsAPI.create(propertyId, payload);
        toast.success(`Room ${form.room_number} added`);
      } else {
        await roomsAPI.update(selected.id, payload);
        toast.success(`Room ${form.room_number} updated`);
      }
      setModal(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async (room) => {
    if (!confirm(`Delete Room ${room.room_number}?`)) return;
    try { await roomsAPI.delete(room.id); toast.success("Room deleted"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const changeStatus = async (room, status) => {
    try {
      await roomsAPI.updateStatus(room.id, status);
      toast.success(`Room ${room.room_number} → ${status}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Image upload for a specific room ──────────────────────────────────────
  const openImgModal = (room) => {
    setSelected(room);
    setImgMode("url");
    setImgUrl(room.image_url || "");
    setImgFile(null);
    setImgPreview(room.image_url ? buildImageUrl(room.image_url) : null);
    setModal("img");
  };

  const handleImgFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { toast.error("Max 20MB"); return; }
    setImgFile(file);
    if (file.type.startsWith("image/")) setImgPreview(URL.createObjectURL(file));
  };

  const handleImgSave = async () => {
    if (!selected) return;
    setUploading(true);
    try {
      if (imgMode === "url") {
        if (!imgUrl.trim()) { toast.error("Enter a URL"); setUploading(false); return; }
        await roomsAPI.setImageUrl(selected.id, { image_url: imgUrl.trim() });
        toast.success("Room image URL saved");
      } else {
        if (!imgFile) { toast.error("Select an image file"); setUploading(false); return; }
        const fd = new FormData();
        fd.append("image", imgFile);
        await roomsAPI.uploadImage(propertyId, fd + `?room_id=${selected.id}`);
        // Use the direct endpoint
        const token = localStorage.getItem("access_token");
        const fd2 = new FormData();
        fd2.append("image", imgFile);
        const res = await fetch(`/api/v1/properties/${propertyId}/rooms/upload-image?room_id=${selected.id}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd2,
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.error);
        toast.success("Room image uploaded");
      }
      setModal(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setUploading(false); }
  };

  if (loading) return <LoadingSpinner text="Loading rooms..." />;

  const rm = (type) => ROOM_TYPES.find(r => r.value === type) || ROOM_TYPES[6];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/admin/sub/properties"
          className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">🏢 {property?.title} — Rooms</h1>
          <p className="text-gray-500 text-sm mt-0.5">{property?.city_name} · Apartment Rooms</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex-shrink-0">
          <Plus size={16} /> Add Room
        </button>
      </div>

      {/* Stats */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label:"Total",       value:summary.total,       bg:"bg-primary-600", icon:"🏠" },
            { label:"Available",   value:summary.available,   bg:"bg-green-600",   icon:"✅" },
            { label:"Booked",      value:summary.booked,      bg:"bg-red-600",     icon:"📋" },
            { label:"Maintenance", value:summary.maintenance, bg:"bg-amber-600",   icon:"🔧" },
          ].map(({ label, value, bg, icon }) => (
            <div key={label} className={`card p-4 flex items-center gap-4`}>
              <div className={`w-12 h-12 ${bg} rounded-2xl flex items-center justify-center text-xl flex-shrink-0`}>{icon}</div>
              <div>
                <p className="text-2xl font-black text-gray-900">{value}</p>
                <p className="text-xs text-gray-500 font-medium">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {summary && summary.total > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-2xl px-5 py-3 flex items-center gap-3">
          <DollarSign size={18} className="text-primary-600" />
          <span className="text-sm text-primary-800 font-medium">
            Price range: <strong>{formatETB(summary.min_price)}</strong> — <strong>{formatETB(summary.max_price)}</strong> / month
          </span>
        </div>
      )}

      {/* Rooms Grid */}
      {rooms.length === 0 ? (
        <div className="card py-20 text-center text-gray-400">
          <BedDouble size={48} className="mx-auto mb-4 opacity-20" />
          <p className="text-xl font-bold text-gray-600">No rooms yet</p>
          <button onClick={openAdd} className="btn-primary mt-5">Add First Room</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {rooms.map(room => {
            const meta   = rm(room.room_type);
            const status = STATUS_CONFIG[room.status] || STATUS_CONFIG.unavailable;
            return (
              <div key={room.id} className="card overflow-hidden group">
                {/* Room Image */}
                <div className="relative h-40 bg-gray-100">
                  {room.image_url ? (
                    <img src={buildImageUrl(room.image_url)} alt={`Room ${room.room_number}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=70"; }} />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 bg-gray-50">
                      <BedDouble size={40} className="mb-2" />
                      <p className="text-xs font-medium">No image</p>
                    </div>
                  )}
                  {/* Status badge */}
                  <div className={`absolute top-2 left-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${status.cls}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </div>
                  {/* Image button */}
                  <button onClick={() => openImgModal(room)}
                    className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-xl flex items-center justify-center text-white hover:bg-black/70 transition-colors opacity-0 group-hover:opacity-100">
                    <Image size={14} />
                  </button>
                </div>

                {/* Room Info */}
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-bold text-gray-900 flex items-center gap-1.5">
                        <span>{meta.icon}</span> Room {room.room_number}
                      </p>
                      <p className="text-xs text-gray-500">{meta.label}{room.floor_number != null && ` · Floor ${room.floor_number}`}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-primary-700">{formatETB(room.monthly_price)}</p>
                      <p className="text-xs text-gray-400">/month</p>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="flex flex-wrap gap-1.5 mb-3 text-xs">
                    {room.area_sqm && <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex items-center gap-1"><Maximize size={10} />{room.area_sqm}m²</span>}
                    <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full flex items-center gap-1"><Users size={10} />Max {room.max_occupants}</span>
                    {room.is_furnished && <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">🛋️ Furnished</span>}
                    {room.has_private_bathroom && <span className="bg-cyan-100 text-cyan-700 px-2 py-0.5 rounded-full">🚿 Bath</span>}
                    {room.has_balcony && <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🌿 Balcony</span>}
                  </div>

                  {/* Quick status change */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {room.status !== "available" && (
                      <button onClick={() => changeStatus(room, "available")}
                        className="px-2.5 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-200 transition-colors">
                        ✓ Available
                      </button>
                    )}
                    {room.status !== "maintenance" && (
                      <button onClick={() => changeStatus(room, "maintenance")}
                        className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold hover:bg-amber-200 transition-colors">
                        🔧 Maintenance
                      </button>
                    )}
                    {room.status !== "unavailable" && (
                      <button onClick={() => changeStatus(room, "unavailable")}
                        className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors">
                        ⛔ Unavailable
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 border-t border-gray-50 pt-3">
                    <button onClick={() => openImgModal(room)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors">
                      <Image size={12} /> Photo
                    </button>
                    <button onClick={() => openEdit(room)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-primary-50 text-primary-700 text-xs font-semibold hover:bg-primary-100 transition-colors">
                      <Edit2 size={12} /> Edit
                    </button>
                    <button onClick={() => handleDelete(room)}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add / Edit Room Modal ── */}
      {(modal === "add" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <h3 className="font-bold text-gray-900 text-lg">
                {modal === "add" ? "Add New Room" : `Edit Room ${selected?.room_number}`}
              </h3>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="overflow-y-auto flex-1">
              <div className="px-6 py-5 space-y-5">

                {/* Room Type Selector */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Room Type <span className="text-red-500">*</span></label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {ROOM_TYPES.map(rt => (
                      <button key={rt.value} type="button"
                        onClick={() => setForm(f => ({ ...f, room_type: rt.value }))}
                        className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 text-center transition-all ${
                          form.room_type === rt.value ? "border-primary-500 bg-primary-50 shadow-sm" : "border-gray-200 hover:border-gray-300"
                        }`}>
                        <span className="text-xl">{rt.icon}</span>
                        <span className="text-xs font-semibold text-gray-800">{rt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Basic Fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Room Number <span className="text-red-500">*</span></label>
                    <input className="input-field" placeholder="e.g. 101, A-1" value={form.room_number} onChange={set("room_number")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Price (ETB) <span className="text-red-500">*</span></label>
                    <input type="number" min="0" className="input-field" placeholder="15000" value={form.monthly_price} onChange={set("monthly_price")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Floor Number</label>
                    <input type="number" min="0" className="input-field" placeholder="2" value={form.floor_number} onChange={set("floor_number")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Area (m²)</label>
                    <input type="number" min="0" step="0.1" className="input-field" placeholder="35" value={form.area_sqm} onChange={set("area_sqm")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Occupants</label>
                    <select className="input-field" value={form.max_occupants} onChange={set("max_occupants")}>
                      {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} person{n > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Available From</label>
                    <input type="date" className="input-field" value={form.available_from} onChange={set("available_from")} />
                  </div>
                  {modal === "edit" && (
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                      <select className="input-field" value={form.status} onChange={set("status")}>
                        {Object.entries(STATUS_CONFIG).map(([v, s]) => (
                          <option key={v} value={v}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Features */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Features</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["is_furnished","🛋️","Furnished"],
                      ["has_private_bathroom","🚿","Private Bath"],
                      ["has_balcony","🌿","Balcony"],
                    ].map(([key, icon, label]) => (
                      <label key={key}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                          form[key] ? "border-primary-400 bg-primary-50" : "border-gray-200 hover:border-gray-300"
                        }`}>
                        <input type="checkbox" className="w-4 h-4 accent-primary-600 flex-shrink-0" checked={form[key]} onChange={set(key)} />
                        <span className="text-sm font-medium">{icon} {label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea className="input-field resize-none" rows={2}
                    placeholder="Brief description of the room..." value={form.description} onChange={set("description")} />
                </div>

                {/* Room Image URL in form */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Room Image URL <span className="text-gray-400 text-xs font-normal">(optional — can also upload after saving)</span>
                  </label>
                  <input className="input-field text-sm" type="url"
                    placeholder="https://example.com/room-photo.jpg"
                    value={form.image_url} onChange={set("image_url")} />
                  {form.image_url && (
                    <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 h-32 bg-gray-50">
                      <img src={form.image_url} alt="Preview" className="w-full h-full object-cover"
                        onError={e => { e.target.style.display="none"; }} />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-shrink-0">
                <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving..." : modal === "add" ? "Create Room" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Room Image Upload Modal ── */}
      {modal === "img" && selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">📷 Room {selected.room_number} — Photo</h3>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">

              {/* Mode toggle */}
              <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
                <button type="button" onClick={() => setImgMode("url")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${imgMode === "url" ? "bg-white shadow text-gray-900" : "text-gray-500"}`}>
                  <Link2 size={14} /> Add by URL
                </button>
                <button type="button" onClick={() => setImgMode("file")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold transition-all ${imgMode === "file" ? "bg-white shadow text-gray-900" : "text-gray-500"}`}>
                  <Upload size={14} /> Upload from PC
                </button>
              </div>

              {imgMode === "url" ? (
                <div className="space-y-3">
                  <input className="input-field" type="url" placeholder="https://example.com/room.jpg"
                    value={imgUrl} onChange={e => { setImgUrl(e.target.value); setImgPreview(e.target.value); }} />
                  {imgPreview && imgPreview.startsWith("http") && (
                    <div className="rounded-xl overflow-hidden border border-gray-200 h-40 bg-gray-50">
                      <img src={imgPreview} alt="Preview" className="w-full h-full object-cover"
                        onError={e => { e.target.style.display="none"; }} />
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div
                    onClick={() => fileRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      imgFile ? "border-green-400 bg-green-50" : "border-gray-300 hover:border-primary-400 hover:bg-primary-50"
                    }`}>
                    {imgPreview && imgFile ? (
                      <div>
                        <img src={imgPreview} alt="Preview" className="max-h-32 mx-auto rounded-xl mb-2 object-contain" />
                        <p className="text-xs text-green-700 font-semibold flex items-center justify-center gap-1">
                          <CheckCircle size={12} /> {imgFile.name}
                        </p>
                      </div>
                    ) : (
                      <div className="text-gray-400">
                        <Upload size={28} className="mx-auto mb-2 text-gray-300" />
                        <p className="text-sm font-medium">Click to upload photo</p>
                        <p className="text-xs mt-1">JPG, PNG, WEBP — Max 20MB</p>
                      </div>
                    )}
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImgFile} />
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setModal(null)} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleImgSave} disabled={uploading}
                  className="btn-primary flex-1">
                  {uploading ? "Saving..." : "Save Photo"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
