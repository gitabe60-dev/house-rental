import { useState, useEffect } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { notificationsAPI } from "../../api";
import { formatDate, getErrorMsg } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import toast from "react-hot-toast";

const TYPE_ICONS = {
  booking_created:    "📋",
  booking_confirmed:  "✅",
  booking_cancelled:  "❌",
  payment_submitted:  "💳",
  payment_verified:   "✅",
  payment_rejected:   "❌",
  account_created:    "👤",
  password_reset:     "🔐",
  support_reply:      "💬",
  system:             "🔔",
};

export default function NotificationsPage() {
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const load = () => {
    setLoading(true);
    notificationsAPI.list({ unread: unreadOnly, per_page: 50 })
      .then(({ data }) => setNotifs(data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, [unreadOnly]);

  const markRead = async (id) => {
    await notificationsAPI.markRead(id);
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllRead = async () => {
    await notificationsAPI.markAllRead();
    setNotifs(prev => prev.map(n => ({ ...n, is_read: true })));
    toast.success("All notifications marked as read");
  };

  const deleteNotif = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifs(prev => prev.filter(n => n.id !== id));
    } catch (err) { toast.error(getErrorMsg(err)); }
  };

  const unreadCount = notifs.filter(n => !n.is_read).length;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bell size={24} className="text-primary-600" /> Notifications
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{unreadCount}</span>
            )}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Stay updated on your bookings and payments</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setUnreadOnly(!unreadOnly)}
            className={`text-sm px-3 py-1.5 rounded-xl border transition-colors font-medium
              ${unreadOnly ? "bg-primary-600 text-white border-primary-600" : "bg-white text-gray-600 border-gray-200 hover:border-primary-300"}`}>
            {unreadOnly ? "All" : "Unread only"}
          </button>
          {unreadCount > 0 && (
            <button onClick={markAllRead}
              className="text-sm px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-gray-600 hover:border-primary-300 transition-colors flex items-center gap-1">
              <CheckCheck size={14} /> Mark all read
            </button>
          )}
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <>
          {notifs.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <Bell size={48} className="mx-auto mb-3 opacity-20" />
              <p className="font-semibold text-lg">No notifications</p>
              <p className="text-sm mt-1">{unreadOnly ? "No unread notifications" : "You're all caught up!"}</p>
            </div>
          ) : (
            <div className="card overflow-hidden divide-y divide-gray-50">
              {notifs.map(n => (
                <div key={n.id}
                  className={`flex items-start gap-3 p-4 transition-colors ${!n.is_read ? "bg-primary-50" : "hover:bg-gray-50"}`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${!n.is_read ? "bg-primary-100" : "bg-gray-100"}`}>
                    {TYPE_ICONS[n.type] || "🔔"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-semibold ${!n.is_read ? "text-primary-900" : "text-gray-800"}`}>{n.title}</p>
                      <span className="text-xs text-gray-400 flex-shrink-0">{formatDate(n.created_at)}</span>
                    </div>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{n.message}</p>
                    {!n.is_read && (
                      <span className="inline-block w-2 h-2 bg-primary-600 rounded-full mt-1"></span>
                    )}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {!n.is_read && (
                      <button onClick={() => markRead(n.id)} title="Mark as read"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 transition-colors">
                        <Check size={14} />
                      </button>
                    )}
                    <button onClick={() => deleteNotif(n.id)} title="Delete"
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
