import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Building2, MapPin, Bed, Bath, Maximize, AlertCircle, CheckCircle, Wrench, X } from "lucide-react";
import { propertiesAPI } from "../../../api";
import { formatETB, buildImageUrl, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import toast from "react-hot-toast";

const STATUS_OPTIONS = [
  { value: "available",    label: "Available",    icon: "✅", cls: "bg-green-100 text-green-700 border-green-200",   desc: "Property is ready for booking" },
  { value: "maintenance",  label: "Maintenance",  icon: "🔧", cls: "bg-amber-100 text-amber-700 border-amber-200",   desc: "Under repair — not available for booking" },
  { value: "unavailable",  label: "Unavailable",  icon: "⛔", cls: "bg-red-100 text-red-700 border-red-200",         desc: "Temporarily not available" },
];

export default function OwnerPropertiesPage() {
  const [properties, setProperties] = useState([]);
  const [meta,       setMeta]        = useState(null);
  const [loading,    setLoading]     = useState(true);
  const [page,       setPage]        = useState(1);
  const [statusModal,setStatusModal] = useState(null); // property being edited
  const [newStatus,  setNewStatus]   = useState("");
  const [note,       setNote]        = useState("");
  const [saving,     setSaving]      = useState(false);

  const load = () => {
    setLoading(true);
    propertiesAPI.list({ page, per_page: 9 })
      .then(({ data }) => { setProperties(data.data || []); setMeta(data.meta); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const openStatus = (p) => {
    setStatusModal(p);
    setNewStatus(p.is_available ? "available" : "unavailable");
    setNote("");
  };

  const handleStatusSave = async () => {
    if (!statusModal) return;
    setSaving(true);
    try {
      const isAvailable = newStatus === "available";
      await propertiesAPI.updateStatus(statusModal.id, {
        is_available: isAvailable,
        maintenance_note: note,
      });
      toast.success(`Property status updated to "${newStatus}"`);
      setStatusModal(null);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSaving(false); }
  };

  const typeIcon = { house:"🏠", apartment:"🏢", office:"🏗️", other:"🏘️" };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Properties</h1>
        <p className="text-gray-500 text-sm mt-0.5">View and manage the status of your properties</p>
      </div>

      {loading ? <LoadingSpinner text="Loading properties..." /> : (
        <>
          {properties.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <Building2 size={48} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold text-lg">No properties assigned yet</p>
              <p className="text-sm mt-1">Contact your sub-admin to assign properties to your account</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {properties.map(p => (
                <div key={p.id} className="card overflow-hidden group">
                  {/* Image */}
                  <div className="relative h-48 bg-gray-100">
                    <img src={buildImageUrl(p.primary_image)} alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={e => { e.target.src = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80"; }} />

                    {/* Status badge */}
                    <div className={`absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
                      p.is_available ? "bg-green-100 text-green-800 border-green-200" : "bg-red-100 text-red-700 border-red-200"
                    }`}>
                      {p.is_available ? <><CheckCircle size={11} /> Available</> : <><AlertCircle size={11} /> Unavailable</>}
                    </div>

                    {/* Type */}
                    <span className="absolute top-3 right-3 bg-primary-600/90 text-white text-xs font-bold px-2.5 py-1 rounded-full capitalize">
                      {typeIcon[p.property_type]} {p.property_type}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-2">{p.title}</h3>
                    <div className="flex items-center gap-1 text-gray-400 text-xs mb-3">
                      <MapPin size={11} className="text-primary-500" /> {p.city_name}
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs text-gray-500 mb-3">
                      {p.bedrooms  != null && <span className="flex items-center gap-1"><Bed size={11} />{p.bedrooms} bed</span>}
                      {p.bathrooms != null && <span className="flex items-center gap-1"><Bath size={11} />{p.bathrooms} bath</span>}
                      {p.area_sqm  != null && <span className="flex items-center gap-1"><Maximize size={11} />{p.area_sqm}m²</span>}
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-lg font-bold text-primary-700">{formatETB(p.monthly_price)}</p>
                        <p className="text-xs text-gray-400">/month</p>
                      </div>
                      <span className={`badge ${p.is_verified ? "badge-green" : "badge-yellow"}`}>
                        {p.is_verified ? "✓ Verified" : "Pending"}
                      </span>
                    </div>

                    {/* Status Management Button */}
                    <button onClick={() => openStatus(p)}
                      className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors border-2 ${
                        p.is_available
                          ? "border-green-300 bg-green-50 text-green-700 hover:bg-green-100"
                          : "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
                      }`}>
                      <Wrench size={14} />
                      Manage Status
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}

      {/* ── Status Management Modal ── */}
      {statusModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 text-lg">Manage Property Status</h3>
                <p className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">{statusModal.title}</p>
              </div>
              <button onClick={() => setStatusModal(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>

            {/* Status options */}
            <div className="space-y-2.5 mb-5">
              <p className="text-sm font-bold text-gray-700 mb-2">Select Property Status:</p>
              {STATUS_OPTIONS.map(opt => (
                <button key={opt.value} type="button"
                  onClick={() => setNewStatus(opt.value)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all text-left ${
                    newStatus === opt.value ? `${opt.cls} border-current` : "border-gray-200 hover:border-gray-300"
                  }`}>
                  <span className="text-2xl">{opt.icon}</span>
                  <div>
                    <p className="font-bold text-sm">{opt.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
                  </div>
                  {newStatus === opt.value && (
                    <CheckCircle size={18} className="ml-auto text-current flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>

            {/* Note field */}
            <div className="mb-5">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Note <span className="text-gray-400 font-normal text-xs">(optional — shown to users)</span>
              </label>
              <textarea className="input-field resize-none" rows={2}
                placeholder="e.g. Under renovation until Jan 2027..."
                value={note} onChange={e => setNote(e.target.value)} />
            </div>

            {/* Warning for occupied bookings */}
            {newStatus !== "available" && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 flex items-start gap-2 text-xs text-amber-700">
                <AlertCircle size={13} className="flex-shrink-0 mt-0.5" />
                <span>Existing confirmed bookings will not be affected. New bookings will be blocked while status is "{newStatus}".</span>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStatusModal(null)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={handleStatusSave} disabled={saving} className="btn-primary flex-1">
                {saving ? "Saving..." : "Update Status"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
