import { useState, useEffect, useRef } from "react";
import {
  CalendarCheck, Search, RefreshCw, ChevronDown,
  X, FileText, ZoomIn, AlertCircle, MapPin
} from "lucide-react";
import { bookingsAPI, citiesAPI } from "../../../api";
import { formatETB, formatDate, statusBadge, buildImageUrl, getErrorMsg } from "../../../utils/helpers";
import LoadingSpinner from "../../../components/common/LoadingSpinner";
import Pagination from "../../../components/common/Pagination";
import toast from "react-hot-toast";

const STATUSES = ["", "pending", "confirmed", "checked_in", "checked_out", "cancelled", "rejected"];
const ID_TYPE_LABEL = {
  national_id:     "🪪 National ID",
  passport:        "📘 Passport",
  driving_license: "🚗 Driving License",
};

export default function SubBookingsPage() {
  const [bookings,   setBookings]  = useState([]);
  const [meta,       setMeta]      = useState(null);
  const [loading,    setLoading]   = useState(true);
  const [status,     setStatus]    = useState("");
  const [search,     setSearch]    = useState("");
  const [page,       setPage]      = useState(1);
  const [updating,   setUpdating]  = useState(null);

  // National ID viewer
  const [viewNatID,     setViewNatID]    = useState(null);
  const [viewNatIDTab,  setViewNatIDTab] = useState("front");
  const [fullImg,       setFullImg]      = useState(null);

  const searchRef = useRef(search);
  searchRef.current = search;

  const load = (pg = page) => {
    setLoading(true);
    bookingsAPI.adminList({ status, page: pg, per_page: 15, search })
      .then(({ data }) => { setBookings(data.data || []); setMeta(data.meta); })
      .catch(err => toast.error(getErrorMsg(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(1); setPage(1); }, [status]);
  useEffect(() => {
    const t = setTimeout(() => { load(1); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { load(page); }, [page]);

  const handleStatus = async (id, newStatus) => {
    setUpdating(id + newStatus);
    try {
      await bookingsAPI.updateStatus(id, { status: newStatus });
      toast.success(`Booking ${newStatus.replace("_", " ")}`);
      load();
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setUpdating(null); }
  };

  const loadNatID = async (booking) => {
    setViewNatIDTab("front");
    try {
      const { data } = await bookingsAPI.getNationalID(booking.id);
      setViewNatID({
        url:     data.data?.url      || "",
        backUrl: data.data?.back_url || "",
        type:    data.data?.type     || "national_id",
        tenant:  booking.user_name,
        email:   booking.user_email,
        code:    booking.booking_code,
      });
    } catch {
      setViewNatID({ url:"", backUrl:"", type:"national_id",
        tenant: booking.user_name, email: booking.user_email, code: booking.booking_code });
    }
  };

  const reset = () => { setSearch(""); setStatus(""); setPage(1); };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-gray-500 text-sm mt-0.5">All tenant bookings for properties in your city</p>
        </div>
        {meta && (
          <div className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full font-semibold">
            {meta.total} total
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
            placeholder="Search tenant, property, booking code…"
            value={search} onChange={e => setSearch(e.target.value)} />
          {search && (
            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => setSearch("")}><X size={13} /></button>
          )}
        </div>

        {/* Status filter */}
        <div className="relative">
          <select
            className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 w-40"
            value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
            {STATUSES.map(s => <option key={s} value={s}>{s || "All Statuses"}</option>)}
          </select>
          <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <button onClick={reset}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <RefreshCw size={13} /> Reset
        </button>
      </div>

      {/* Status pills */}
      <div className="flex gap-2 flex-wrap">
        {STATUSES.map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
            className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors ${
              status === s ? "bg-primary-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-primary-300"
            }`}>
            {s || "All"}
          </button>
        ))}
      </div>

      {/* Table */}
      {loading ? <LoadingSpinner text="Loading bookings…" /> : (
        <>
          {bookings.length === 0 ? (
            <div className="card py-16 text-center text-gray-400">
              <CalendarCheck size={40} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold">No bookings found</p>
              {(search || status) && (
                <button onClick={reset} className="text-sm text-primary-600 hover:underline mt-2">Clear filters</button>
              )}
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="table-header text-left">Code</th>
                      <th className="table-header text-left">Tenant</th>
                      <th className="table-header text-left">Property</th>
                      <th className="table-header text-left">City</th>
                      <th className="table-header text-left">Dates</th>
                      <th className="table-header text-left">Amount</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left">Payment</th>
                      <th className="table-header text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {bookings.map(b => (
                      <tr key={b.id} className={`hover:bg-gray-50 transition-colors ${
                        b.status === "pending" ? "bg-amber-50/40" : ""
                      }`}>
                        <td className="table-cell font-mono text-xs text-primary-600">{b.booking_code}</td>
                        <td className="table-cell">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs flex-shrink-0">
                              {b.user_name?.[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-800 truncate max-w-[100px]">{b.user_name}</p>
                              <p className="text-xs text-gray-400 truncate max-w-[100px]">{b.user_email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell">
                          <p className="font-medium truncate max-w-[120px]">{b.property_title}</p>
                          <p className="text-xs text-gray-400 capitalize">{b.property_type}</p>
                        </td>
                        <td className="table-cell text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <MapPin size={10} className="text-primary-400 flex-shrink-0" />{b.city_name}
                          </div>
                        </td>
                        <td className="table-cell text-xs text-gray-500">
                          <p>{formatDate(b.check_in_date)}</p>
                          <p className="text-gray-400">→ {formatDate(b.check_out_date)}</p>
                        </td>
                        <td className="table-cell font-bold text-primary-700 text-xs">{formatETB(b.total_amount)}</td>
                        <td className="table-cell">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(b.status)}`}>
                            {b.status?.replace("_"," ")}
                          </span>
                        </td>
                        <td className="table-cell">
                          {b.payment_status
                            ? <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusBadge(b.payment_status)}`}>{b.payment_status}</span>
                            : <span className="text-gray-300 text-xs">—</span>}
                        </td>
                        <td className="table-cell">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {/* View ID */}
                            <button onClick={() => loadNatID(b)}
                              className="flex items-center gap-1 text-xs text-blue-600 font-semibold bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-lg transition-colors">
                              <FileText size={11} /> ID
                            </button>

                            {/* Status actions */}
                            {b.status === "pending" && (
                              <>
                                <button
                                  onClick={() => handleStatus(b.id, "confirmed")}
                                  disabled={updating === b.id + "confirmed"}
                                  className="text-xs bg-green-100 text-green-700 hover:bg-green-200 font-semibold px-2 py-1 rounded-lg transition-colors disabled:opacity-50">
                                  Confirm
                                </button>
                                <button
                                  onClick={() => handleStatus(b.id, "rejected")}
                                  disabled={updating === b.id + "rejected"}
                                  className="text-xs bg-red-100 text-red-700 hover:bg-red-200 font-semibold px-2 py-1 rounded-lg transition-colors disabled:opacity-50">
                                  Reject
                                </button>
                              </>
                            )}
                            {b.status === "confirmed" && (
                              <button
                                onClick={() => handleStatus(b.id, "checked_in")}
                                disabled={updating === b.id + "checked_in"}
                                className="text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 font-semibold px-2 py-1 rounded-lg transition-colors disabled:opacity-50">
                                Check In
                              </button>
                            )}
                            {b.status === "checked_in" && (
                              <button
                                onClick={() => handleStatus(b.id, "checked_out")}
                                disabled={updating === b.id + "checked_out"}
                                className="text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 font-semibold px-2 py-1 rounded-lg transition-colors disabled:opacity-50">
                                Check Out
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <Pagination meta={meta} onPageChange={p => setPage(p)} />
        </>
      )}

      {/* ═══ National ID Viewer Modal ═══ */}
      {viewNatID && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                  🪪 Identity Document
                  {viewNatID.backUrl && (
                    <span className="text-xs bg-green-100 text-green-700 font-bold px-2 py-0.5 rounded-full">Both sides</span>
                  )}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">{viewNatID.tenant} · {viewNatID.code}</p>
              </div>
              <button onClick={() => setViewNatID(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Tenant info */}
              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold flex-shrink-0">
                  {viewNatID.tenant?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{viewNatID.tenant}</p>
                  <p className="text-xs text-gray-500">{viewNatID.email}</p>
                </div>
                <span className="text-xs bg-blue-50 text-blue-700 font-bold px-2.5 py-1 rounded-full border border-blue-200 flex-shrink-0">
                  {ID_TYPE_LABEL[viewNatID.type] || "ID Doc"}
                </span>
              </div>

              {!viewNatID.url ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2 text-sm text-amber-700">
                  <AlertCircle size={16} className="flex-shrink-0" /> No identity document uploaded for this booking.
                </div>
              ) : (
                <>
                  {/* Front / Back tabs */}
                  {viewNatID.backUrl && (
                    <div className="flex gap-2">
                      {[{ id:"front", icon:"🪪", label:"Front Side" }, { id:"back", icon:"🔄", label:"Back Side" }].map(({ id, icon, label }) => (
                        <button key={id} type="button" onClick={() => setViewNatIDTab(id)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${
                            viewNatIDTab === id ? "border-blue-500 bg-blue-50 text-blue-700 shadow-sm" : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                          }`}>
                          <span>{icon}</span> {label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Image */}
                  {(() => {
                    const url = viewNatIDTab === "back" && viewNatID.backUrl ? viewNatID.backUrl : viewNatID.url;
                    return (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-blue-200 bg-gray-50 cursor-zoom-in group min-h-[100px]"
                        onClick={() => setFullImg(buildImageUrl(url))}>
                        <img src={buildImageUrl(url)} alt="ID document"
                          className="w-full max-h-72 object-contain"
                          onError={e => { if (!e.target.dataset.tried) { e.target.dataset.tried="1"; e.target.src=url; }}} />
                        <div className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs">
                          <ZoomIn size={12} /> Zoom
                        </div>
                        <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                          {viewNatIDTab === "back" ? "🔄 Back" : "🪪 Front"}
                        </div>
                      </div>
                    );
                  })()}
                  <p className="text-xs text-gray-400 text-center">Click to enlarge · Confidential — verification only</p>
                </>
              )}
            </div>

            <div className="p-4 border-t border-gray-100">
              <button onClick={() => setViewNatID(null)} className="btn-secondary w-full">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Full-screen zoom */}
      {fullImg && (
        <div className="fixed inset-0 bg-black/95 z-[60] flex items-center justify-center p-4"
          onClick={() => setFullImg(null)}>
          <button className="absolute top-4 right-4 w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white hover:bg-white/30 z-10">
            <X size={20} />
          </button>
          <div onClick={e => e.stopPropagation()}>
            <img src={fullImg} alt="Full view"
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl"
              onError={e => { e.target.src = "https://via.placeholder.com/800x500?text=Image+not+available"; }} />
          </div>
        </div>
      )}
    </div>
  );
}
