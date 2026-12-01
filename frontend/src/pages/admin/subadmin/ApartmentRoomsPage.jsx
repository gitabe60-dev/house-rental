import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Plus, Edit2, Trash2, X, Eye, ArrowLeft,
  BedDouble, Bath, Maximize, Users, CheckCircle,
  DollarSign, Home, Wifi, Car
} from "lucide-react";
import { roomsAPI, propertiesAPI } from "../../../api";
import { formatETB, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import FormField from "../../../components/common/FormField";
import {
  validateRoomNumber, validatePrice, validatePositiveNumber,
  validateForm, hasErrors
} from "../../../utils/validators";
import toast from "react-hot-toast";

// ── Room type definitions with icons and descriptions ─────────────────────────
const ROOM_TYPES = [
  { value: "studio",        label: "Studio",         icon: "🛏️",  beds: 0, desc: "Open-plan living + sleeping area" },
  { value: "one_bedroom",   label: "1 Bedroom",      icon: "🛏️",  beds: 1, desc: "Separate bedroom + living area" },
  { value: "two_bedroom",   label: "2 Bedroom",      icon: "🛏️🛏️",beds: 2, desc: "Two bedrooms + shared living area" },
  { value: "three_bedroom", label: "3 Bedroom",      icon: "🛏️🛏️🛏️",beds:3,desc: "Three bedrooms + living area" },
  { value: "four_bedroom",  label: "4 Bedroom",      icon: "🏠",  beds: 4, desc: "Four bedrooms — suitable for large families" },
  { value: "shared",        label: "Shared Room",    icon: "👥",  beds: 1, desc: "Shared dormitory-style room" },
  { value: "other",         label: "Other",          icon: "📦",  beds: 0, desc: "Custom room type" },
];

const STATUS_CONFIG = {
  available:   { label: "Available",   color: "bg-green-100 text-green-700",  dot: "bg-green-500" },
  booked:      { label: "Booked",      color: "bg-red-100 text-red-700",     dot: "bg-red-500" },
  maintenance: { label: "Maintenance", color: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  unavailable: { label: "Unavailable", color: "bg-gray-100 text-gray-500",   dot: "bg-gray-400" },
};

const EMPTY_FORM = {
  room_number: "", room_type: "one_bedroom", floor_number: "",
  area_sqm: "", monthly_price: "", max_occupants: "1",
  is_furnished: false, has_private_bathroom: true, has_balcony: false,
  has_wifi: false, has_ac: false, description: "", available_from: "",
  status: "available", image_url: "",
};

export default function ApartmentRoomsPage() {
  const { propertyId }  = useParams();
  const [property, setProp]   = useState(null);
  const [rooms, setRooms]     = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modal, setModal]     = useState(null); // "add" | "edit" | "view"
  const [selected, setSelected] = useState(null);
  const [form, setForm]       = useState(EMPTY_FORM);
  const [saving, setSaving]   = useState(false);

  // ── Load data ────────────────────────────────────────────────────────────────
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

  // ── Form helpers ─────────────────────────────────────────────────────────────
  const set = (k) => (e) =>
    setForm(f => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const openAdd = () => {
    setSelected(null);
    setForm({ ...EMPTY_FORM });
    setModal("add");
  };

  const openEdit = (room) => {
    setSelected(room);
    setForm({
      room_number:          room.room_number,
      room_type:            room.room_type,
      floor_number:         room.floor_number ?? "",
      area_sqm:             room.area_sqm ?? "",
      monthly_price:        room.monthly_price,
      max_occupants:        room.max_occupants,
      is_furnished:         room.is_furnished,
      has_private_bathroom: room.has_private_bathroom,
      has_balcony:          room.has_balcony,
      has_wifi:             false,
      has_ac:               false,
      description:          room.description || "",
      available_from:       room.available_from || "",
      status:               room.status,
    });
    setModal("edit");
  };

  const openView = (room) => { setSelected(room); setModal("view"); };

  // ── Save ─────────────────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();

    // Validate using central validators
    const roomNumErr = validateRoomNumber(form.room_number);
    const priceErr   = validatePrice(form.monthly_price, "Monthly price");
    const occErr     = form.max_occupants < 1 ? "Max occupants must be at least 1" : null;

    if (roomNumErr || priceErr || occErr) {
      toast.error(roomNumErr || priceErr || occErr);
      return;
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
        toast.success(`Room ${form.room_number} added successfully`);
      } else {
        await roomsAPI.update(selected.id, payload);
        toast.success(`Room ${form.room_number} updated`);
      }
      setModal(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  // ── Delete ───────────────────────────────────────────────────────────────────
  const handleDelete = async (room) => {
    if (!confirm(`Delete Room ${room.room_number}? This cannot be undone.`)) return;
    try {
      await roomsAPI.delete(room.id);
      toast.success(`Room ${room.room_number} deleted`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  // ── Quick status change ───────────────────────────────────────────────────────
  const changeStatus = async (room, newStatus) => {
    try {
      await roomsAPI.update(room.id, { status: newStatus });
      toast.success(`Room ${room.room_number} → ${newStatus}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  if (loading) return <LoadingSpinner text="Loading apartment rooms..." />;

  const roomTypeMeta = (type) => ROOM_TYPES.find(r => r.value === type) || ROOM_TYPES[6];

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <Link to="/admin/sub/properties"
          className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏢</span>
            <h1 className="text-2xl font-bold text-gray-900 truncate">{property?.title}</h1>
          </div>
          <p className="text-gray-500 text-sm mt-0.5">
            {property?.city_name} · Apartment Rooms Management
          </p>
        </div>
        <button onClick={openAdd} className="btn-primary flex-shrink-0">
          <Plus size={16} /> Add Room
        </button>
      </div>

      {/* ── Summary Cards ── */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Rooms",  value: summary.total,       color: "bg-primary-600", icon: "🏠" },
            { label: "Available",    value: summary.available,   color: "bg-green-600",   icon: "✅" },
            { label: "Booked",       value: summary.booked,      color: "bg-red-600",     icon: "📋" },
            { label: "Maintenance",  value: summary.maintenance, color: "bg-amber-600",   icon: "🔧" },
          ].map(({ label, value, color, icon }) => (
            <div key={label} className="card p-4 flex items-center gap-4">
              <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center text-xl flex-shrink-0`}>
                {icon}
              </div>
              <div>
                <p className="text-2xl font-black text-gray-900">{value}</p>
                <p className="text-xs text-gray-500 font-medium">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Price range */}
      {summary && summary.total > 0 && (
        <div className="flex items-center gap-3 bg-primary-50 border border-primary-200 rounded-2xl px-5 py-3">
          <DollarSign size={18} className="text-primary-600" />
          <span className="text-sm text-primary-800 font-medium">
            Price range: <strong>{formatETB(summary.min_price)}</strong> — <strong>{formatETB(summary.max_price)}</strong> / month
          </span>
        </div>
      )}

      {/* ── Rooms Table ── */}
      <div className="card overflow-hidden">
        {rooms.length === 0 ? (
          <div className="py-20 text-center text-gray-400">
            <div className="text-6xl mb-4">🏢</div>
            <p className="text-xl font-bold text-gray-600">No rooms yet</p>
            <p className="text-sm mt-2 text-gray-400">Add the first room to this apartment</p>
            <button onClick={openAdd} className="btn-primary mt-5">
              <Plus size={16} /> Add First Room
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="table-header text-left">Room</th>
                  <th className="table-header text-left">Type</th>
                  <th className="table-header text-left">Floor</th>
                  <th className="table-header text-left">Size</th>
                  <th className="table-header text-left">Features</th>
                  <th className="table-header text-left">Price/Month</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rooms.map(room => {
                  const meta   = roomTypeMeta(room.room_type);
                  const status = STATUS_CONFIG[room.status] || STATUS_CONFIG.unavailable;
                  return (
                    <tr key={room.id} className="hover:bg-gray-50 transition-colors group">
                      {/* Room Number */}
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center font-bold text-primary-700 text-sm flex-shrink-0">
                            {room.room_number}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800">Room {room.room_number}</p>
                            <p className="text-xs text-gray-400">Max {room.max_occupants} person{room.max_occupants > 1 ? "s" : ""}</p>
                          </div>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <span className="text-base">{meta.icon}</span>
                          <span className="font-medium text-gray-700">{meta.label}</span>
                        </div>
                      </td>

                      {/* Floor */}
                      <td className="table-cell text-gray-600">
                        {room.floor_number != null ? `Floor ${room.floor_number}` : "—"}
                      </td>

                      {/* Size */}
                      <td className="table-cell text-gray-600">
                        {room.area_sqm ? `${room.area_sqm} m²` : "—"}
                      </td>

                      {/* Features */}
                      <td className="table-cell">
                        <div className="flex gap-1 flex-wrap">
                          {room.is_furnished && (
                            <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">🛋️ Furnished</span>
                          )}
                          {room.has_private_bathroom && (
                            <span className="inline-flex items-center gap-1 bg-cyan-50 text-cyan-700 text-xs px-2 py-0.5 rounded-full">🚿 Bath</span>
                          )}
                          {room.has_balcony && (
                            <span className="inline-flex items-center gap-1 bg-green-50 text-green-700 text-xs px-2 py-0.5 rounded-full">🌿 Balcony</span>
                          )}
                        </div>
                      </td>

                      {/* Price */}
                      <td className="table-cell">
                        <span className="font-bold text-primary-700 text-base">{formatETB(room.monthly_price)}</span>
                        <p className="text-xs text-gray-400">/month</p>
                      </td>

                      {/* Status */}
                      <td className="table-cell">
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${status.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                          {status.label}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Quick status buttons */}
                          {room.status !== "available" && (
                            <button onClick={() => changeStatus(room, "available")}
                              className="hidden group-hover:flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-lg hover:bg-green-200 transition-colors font-semibold">
                              ✓ Available
                            </button>
                          )}
                          {room.status !== "maintenance" && (
                            <button onClick={() => changeStatus(room, "maintenance")}
                              className="hidden group-hover:flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-lg hover:bg-amber-200 transition-colors font-semibold">
                              🔧 Maint.
                            </button>
                          )}
                          <button onClick={() => openView(room)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="View Details">
                            <Eye size={15} />
                          </button>
                          <button onClick={() => openEdit(room)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-colors" title="Edit">
                            <Edit2 size={15} />
                          </button>
                          <button onClick={() => handleDelete(room)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Add / Edit Room Modal ── */}
      {(modal === "add" || modal === "edit") && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">
                  {modal === "add" ? "Add New Room" : `Edit Room ${selected?.room_number}`}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Fill in room details — all fields marked * are required</p>
              </div>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSave} className="overflow-y-auto flex-1">
              <div className="px-6 py-5 space-y-5">

                {/* Room Type Selector */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Room Type <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ROOM_TYPES.map(rt => (
                      <button key={rt.value} type="button"
                        onClick={() => setForm(f => ({ ...f, room_type: rt.value }))}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-center transition-all ${
                          form.room_type === rt.value
                            ? "border-primary-500 bg-primary-50 shadow-sm"
                            : "border-gray-200 hover:border-gray-300"
                        }`}>
                        <span className="text-2xl">{rt.icon}</span>
                        <span className="text-xs font-semibold text-gray-800">{rt.label}</span>
                        <span className="text-xs text-gray-400">{rt.beds > 0 ? `${rt.beds} bed${rt.beds > 1 ? "s" : ""}` : "Open"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Basic Fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Room Number <span className="text-red-500">*</span>
                    </label>
                    <input className="input-field" placeholder="e.g. 101, A-1, G-3"
                      value={form.room_number} onChange={set("room_number")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Monthly Price (ETB) <span className="text-red-500">*</span>
                    </label>
                    <input type="number" min="0" className="input-field" placeholder="15000"
                      value={form.monthly_price} onChange={set("monthly_price")} required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Floor Number</label>
                    <input type="number" min="0" className="input-field" placeholder="2"
                      value={form.floor_number} onChange={set("floor_number")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Area (m²)</label>
                    <input type="number" min="0" step="0.1" className="input-field" placeholder="35"
                      value={form.area_sqm} onChange={set("area_sqm")} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Max Occupants</label>
                    <select className="input-field" value={form.max_occupants} onChange={set("max_occupants")}>
                      {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} person{n > 1 ? "s" : ""}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Available From</label>
                    <input type="date" className="input-field"
                      value={form.available_from} onChange={set("available_from")} />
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
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Features & Amenities</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["is_furnished",        "🛋️", "Furnished",       "Room comes with furniture"],
                      ["has_private_bathroom","🚿", "Private Bathroom","En-suite bathroom included"],
                      ["has_balcony",         "🌿", "Balcony",         "Private outdoor space"],
                      ["has_wifi",            "📶", "Wi-Fi Ready",     "Internet connection available"],
                    ].map(([key, icon, label, desc]) => (
                      <label key={key}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                          form[key]
                            ? "border-primary-400 bg-primary-50"
                            : "border-gray-200 hover:border-gray-300 bg-gray-50"
                        }`}>
                        <input type="checkbox" className="w-4 h-4 accent-primary-600 flex-shrink-0"
                          checked={form[key]} onChange={set(key)} />
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{icon} {label}</p>
                          <p className="text-xs text-gray-400">{desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea className="input-field resize-none" rows={3}
                    placeholder="Describe the room — view, condition, special features..."
                    value={form.description} onChange={set("description")} />
                </div>

                {/* Room Image URL */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Room Image URL <span className="text-gray-400 font-normal text-xs">(optional — from web or local URL)</span>
                  </label>
                  <input className="input-field text-sm" type="url"
                    placeholder="https://example.com/room.jpg"
                    value={form.image_url || ""} onChange={set("image_url")} />
                  {form.image_url && (
                    <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                      <img src={form.image_url} alt="Room preview"
                        className="w-full max-h-36 object-cover"
                        onError={e => { e.target.style.display = "none"; }} />
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    This image will be shown to users browsing the apartment rooms.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl flex-shrink-0">
                <button type="button" onClick={() => setModal(null)} className="btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Saving...
                    </span>
                  ) : modal === "add" ? "Create Room" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── View Room Details Modal ── */}
      {modal === "view" && selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-lg">Room {selected.room_number} — Details</h3>
              <button onClick={() => setModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {/* Type + Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">{roomTypeMeta(selected.room_type).icon}</span>
                  <div>
                    <p className="font-bold text-gray-900 text-lg">{roomTypeMeta(selected.room_type).label}</p>
                    <p className="text-xs text-gray-500">{roomTypeMeta(selected.room_type).desc}</p>
                  </div>
                </div>
                <div className={`px-3 py-1.5 rounded-full text-sm font-semibold ${STATUS_CONFIG[selected.status]?.color}`}>
                  {STATUS_CONFIG[selected.status]?.label}
                </div>
              </div>

              {/* Price */}
              <div className="bg-primary-50 rounded-2xl p-4 text-center">
                <p className="text-3xl font-black text-primary-700">{formatETB(selected.monthly_price)}</p>
                <p className="text-sm text-primary-500 mt-0.5">per month · ETB</p>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["🏢", "Floor",      selected.floor_number != null ? `Floor ${selected.floor_number}` : "N/A"],
                  ["📐", "Area",       selected.area_sqm ? `${selected.area_sqm} m²` : "N/A"],
                  ["👥", "Max Occupants", `${selected.max_occupants} person${selected.max_occupants > 1 ? "s" : ""}`],
                  ["📅", "Available",  selected.available_from || "Now"],
                ].map(([icon, label, value]) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-xl mb-1">{icon}</p>
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="font-semibold text-gray-800 text-sm">{value}</p>
                  </div>
                ))}
              </div>

              {/* Features */}
              <div className="flex flex-wrap gap-2">
                {selected.is_furnished && <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1 rounded-full">🛋️ Furnished</span>}
                {selected.has_private_bathroom && <span className="bg-cyan-100 text-cyan-700 text-xs font-semibold px-3 py-1 rounded-full">🚿 Private Bath</span>}
                {selected.has_balcony && <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">🌿 Balcony</span>}
              </div>

              {selected.description && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 mb-1">Description</p>
                  <p className="text-sm text-gray-700">{selected.description}</p>
                </div>
              )}
            </div>
            <div className="flex gap-3 p-5 border-t border-gray-100">
              <button onClick={() => setModal(null)} className="btn-secondary flex-1">Close</button>
              <button onClick={() => { setModal(null); setTimeout(() => openEdit(selected), 100); }}
                className="btn-primary flex-1">
                <Edit2 size={14} /> Edit Room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
