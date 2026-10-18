import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Plus, Edit2, Trash2, X, BedDouble, ArrowLeft,
  Bath, Maximize, Users, CheckCircle
} from "lucide-react";
import { roomsAPI, propertiesAPI } from "../../../api";
import { formatETB, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const ROOM_TYPES = [
  { value: "studio",        label: "Studio" },
  { value: "one_bedroom",   label: "1 Bedroom" },
  { value: "two_bedroom",   label: "2 Bedroom" },
  { value: "three_bedroom", label: "3 Bedroom" },
  { value: "four_bedroom",  label: "4 Bedroom" },
  { value: "shared",        label: "Shared Room" },
  { value: "other",         label: "Other" },
];

const STATUS_COLORS = {
  available:   "badge-green",
  booked:      "badge-red",
  maintenance: "badge-yellow",
  unavailable: "badge-gray",
};

const EMPTY = {
  room_number: "", room_type: "one_bedroom", floor_number: "",
  area_sqm: "", monthly_price: "", max_occupants: 1,
  is_furnished: false, has_private_bathroom: true, has_balcony: false,
  description: "", available_from: "",
};

export default function ApartmentRoomsPage() {
  const { propertyId } = useParams();
  const [property, setProperty] = useState(null);
  const [rooms, setRooms]       = useState([]);
  const [summary, setSummary]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState(null);
  const [form, setForm]         = useState(EMPTY);
  const [saving, setSaving]     = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      propertiesAPI.getOne(propertyId),
      roomsAPI.listByProperty(propertyId),
      roomsAPI.summary(propertyId),
    ]).then(([p, r, s]) => {
      setProperty(p.data.data);
      setRooms(r.data.data || []);
      setSummary(s.data.data);
    }).finally(() => setLoading(false));
  };

  useEffect(load, [propertyId]);

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const openAdd = () => { setEditing(null); setForm(EMPTY); setShowForm(true); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      room_number: r.room_number, room_type: r.room_type,
      floor_number: r.floor_number ?? "", area_sqm: r.area_sqm ?? "",
      monthly_price: r.monthly_price, max_occupants: r.max_occupants,
      is_furnished: r.is_furnished, has_private_bathroom: r.has_private_bathroom,
      has_balcony: r.has_balcony, description: r.description || "",
      available_from: r.available_from || "", status: r.status,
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
        max_occupants: parseInt(form.max_occupants) || 1,
        floor_number:  form.floor_number !== "" ? parseInt(form.floor_number)  : undefined,
        area_sqm:      form.area_sqm     !== "" ? parseFloat(form.area_sqm)    : undefined,
      };
      if (editing) {
        await roomsAPI.update(editing.id, payload);
        toast.success("Room updated");
      } else {
        await roomsAPI.create(propertyId, payload);
        toast.success("Room added");
      }
      setShowForm(false); load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this room?")) return;
    try { await roomsAPI.delete(id); toast.success("Room deleted"); load(); }
    catch (err) { toast.error(getErrorMsg(err)); }
  };

  const handleStatusChange = async (room, newStatus) => {
    try {
      await roomsAPI.update(room.id, { status: newStatus });
      toast.success(`Room marked as ${newStatus}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  if (loading) return <LoadingSpinner text="Loading rooms..." />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/admin/sub/properties" className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">
            🏢 {property?.title || "Apartment"} — Rooms
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage individual rooms in this apartment</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} /> Add Room
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Rooms",  value: summary.total,       color: "text-gray-800",   bg: "bg-gray-50" },
            { label: "Available",    value: summary.available,    color: "text-green-700",  bg: "bg-green-50" },
            { label: "Booked",       value: summary.booked,       color: "text-red-700",    bg: "bg-red-50" },
            { label: "Maintenance",  value: summary.maintenance,  color: "text-amber-700",  bg: "bg-amber-50" },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`card p-4 ${bg}`}>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {summary && (summary.min_price > 0) && (
        <div className="card p-4 bg-primary-50 border border-primary-100">
          <p className="text-sm text-primary-700">
            Price range: <strong>{formatETB(summary.min_price)}</strong> — <strong>{formatETB(summary.max_price)}</strong> / month
          </p>
        </div>
      )}

      {/* Rooms Grid */}
      {rooms.length === 0 ? (
        <div className="card p-16 text-center text-gray-400">
          <BedDouble size={48} className="mx-auto mb-3 opacity-20" />
          <p className="font-semibold text-lg">No rooms yet</p>
          <p className="text-sm mt-1">Click "Add Room" to add the first room to this apartment</p>
          <button onClick={openAdd} className="btn-primary mt-4">Add First Room</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map(r => (
            <div key={r.id} className="card p-5 flex flex-col gap-3">
              {/* Room Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-gray-900">Room {r.room_number}</span>
                    <span className={`badge ${STATUS_COLORS[r.status] || "badge-gray"}`}>{r.status}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 capitalize">
                    {ROOM_TYPES.find(t => t.value === r.room_type)?.label || r.room_type}
                    {r.floor_number != null && ` · Floor ${r.floor_number}`}
                  </p>
                </div>
                <p className="text-lg font-bold text-primary-700">{formatETB(r.monthly_price)}<span className="text-xs font-normal text-gray-400">/mo</span></p>
              </div>

              {/* Features */}
              <div className="grid grid-cols-2 gap-1.5 text-xs text-gray-600">
                {r.area_sqm && (
                  <span className="flex items-center gap-1"><Maximize size={11} className="text-gray-400" />{r.area_sqm} m²</span>
                )}
                <span className="flex items-center gap-1"><Users size={11} className="text-gray-400" />Max {r.max_occupants}</span>
                {r.is_furnished && <span className="flex items-center gap-1 text-green-600"><CheckCircle size={11} />Furnished</span>}
                {r.has_private_bathroom && <span className="flex items-center gap-1 text-blue-600"><Bath size={11} />Private Bath</span>}
                {r.has_balcony && <span className="flex items-center gap-1 text-purple-600"><CheckCircle size={11} />Balcony</span>}
              </div>

              {r.description && (
                <p className="text-xs text-gray-500 line-clamp-2">{r.description}</p>
              )}

              {/* Status Change */}
              <div className="flex gap-1.5 flex-wrap">
                {r.status !== "available" && (
                  <button onClick={() => handleStatusChange(r, "available")}
                    className="px-2.5 py-1 bg-green-100 text-green-700 rounded-lg text-xs font-semibold hover:bg-green-200 transition-colors">
                    Mark Available
                  </button>
                )}
                {r.status !== "maintenance" && (
                  <button onClick={() => handleStatusChange(r, "maintenance")}
                    className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-semibold hover:bg-amber-200 transition-colors">
                    Maintenance
                  </button>
                )}
                {r.status !== "unavailable" && (
                  <button onClick={() => handleStatusChange(r, "unavailable")}
                    className="px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-semibold hover:bg-gray-200 transition-colors">
                    Unavailable
                  </button>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1 border-t border-gray-50">
                <button onClick={() => openEdit(r)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-primary-50 text-primary-700 text-xs font-semibold hover:bg-primary-100 transition-colors">
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => handleDelete(r.id)}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors">
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Room Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
              <h3 className="font-bold text-gray-900 text-lg">
                {editing ? `Edit Room ${editing.room_number}` : "Add New Room"}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Room Number <span className="text-red-500">*</span></label>
                  <input className="input-field" placeholder="e.g. 101, A-1, 3B" value={form.room_number} onChange={set("room_number")} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Room Type <span className="text-red-500">*</span></label>
                  <select className="input-field" value={form.room_type} onChange={set("room_type")}>
                    {ROOM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Monthly Price (ETB) <span className="text-red-500">*</span></label>
                  <input type="number" min="0" className="input-field" placeholder="15000" value={form.monthly_price} onChange={set("monthly_price")} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Max Occupants</label>
                  <input type="number" min="1" max="20" className="input-field" value={form.max_occupants} onChange={set("max_occupants")} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Floor Number</label>
                  <input type="number" min="0" className="input-field" placeholder="2" value={form.floor_number} onChange={set("floor_number")} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Area (m²)</label>
                  <input type="number" min="0" className="input-field" placeholder="35" value={form.area_sqm} onChange={set("area_sqm")} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Available From</label>
                  <input type="date" className="input-field" value={form.available_from} onChange={set("available_from")} />
                </div>
                {editing && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
                    <select className="input-field" value={form.status} onChange={set("status")}>
                      {["available","booked","maintenance","unavailable"].map(s =>
                        <option key={s} value={s} className="capitalize">{s}</option>
                      )}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                <textarea className="input-field resize-none" rows={2}
                  placeholder="Brief description of the room..." value={form.description} onChange={set("description")} />
              </div>

              {/* Features */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["is_furnished",        "🛋️ Furnished"],
                  ["has_private_bathroom","🚿 Private Bath"],
                  ["has_balcony",         "🌿 Balcony"],
                ].map(([key, label]) => (
                  <label key={key}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${form[key] ? "border-primary-400 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-600"}`}>
                    <input type="checkbox" className="w-4 h-4 accent-primary-600" checked={form[key]} onChange={set(key)} />
                    <span className="text-xs font-medium">{label}</span>
                  </label>
                ))}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">
                  {saving ? "Saving..." : editing ? "Update Room" : "Add Room"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
