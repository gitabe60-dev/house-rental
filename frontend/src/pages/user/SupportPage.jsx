import { useState, useEffect } from "react";
import { Plus, Send, X, ChevronDown, ChevronUp } from "lucide-react";
import { supportAPI } from "../../api";
import { formatDate, statusBadge, getErrorMsg } from "../../utils/helpers";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";

export default function SupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showNew, setShowNew]   = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [reply, setReply]       = useState("");
  const [sending, setSending]   = useState(false);
  const [newForm, setNewForm]   = useState({ subject: "", category: "booking", priority: "medium", message: "" });

  const load = () => {
    setLoading(true);
    supportAPI.list({ per_page: 20 })
      .then(({ data }) => setTickets(data.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const loadTicket = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    const { data } = await supportAPI.getOne(id);
    setTickets(prev => prev.map(t => t.id === id ? data.data : t));
    setExpanded(id);
  };

  const createTicket = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await supportAPI.create(newForm);
      setTickets(prev => [data.data, ...prev]);
      setShowNew(false);
      setNewForm({ subject: "", category: "booking", priority: "medium", message: "" });
      toast.success("Support ticket created");
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSending(false); }
  };

  const sendReply = async (ticketId) => {
    if (!reply.trim()) return;
    setSending(true);
    try {
      await supportAPI.reply(ticketId, { message: reply });
      setReply("");
      await loadTicket(ticketId);
      toast.success("Reply sent");
    } catch (err) { toast.error(getErrorMsg(err)); }
    finally { setSending(false); }
  };

  const CATEGORIES = ["booking", "payment", "property", "account", "technical", "other"];
  const PRIORITIES = ["low", "medium", "high", "urgent"];
  const STATUS_BADGE_MAP = { open: "badge-blue", in_progress: "badge-yellow", resolved: "badge-green", closed: "badge-gray" };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Support</h1>
          <p className="text-gray-500 text-sm mt-0.5">Get help with bookings, payments, or any issue</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary">
          <Plus size={16} /> New Ticket
        </button>
      </div>

      {/* New Ticket Modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Create Support Ticket</h3>
              <button onClick={() => setShowNew(false)} className="p-2 rounded-lg text-gray-400 hover:bg-gray-100"><X size={18} /></button>
            </div>
            <form onSubmit={createTicket} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Subject <span className="text-red-500">*</span></label>
                <input className="input-field" placeholder="Brief description of your issue"
                  value={newForm.subject} onChange={e => setNewForm({ ...newForm, subject: e.target.value })} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
                  <select className="input-field" value={newForm.category}
                    onChange={e => setNewForm({ ...newForm, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Priority</label>
                  <select className="input-field" value={newForm.priority}
                    onChange={e => setNewForm({ ...newForm, priority: e.target.value })}>
                    {PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Message <span className="text-red-500">*</span></label>
                <textarea className="input-field resize-none" rows={4}
                  placeholder="Describe your issue in detail..."
                  value={newForm.message} onChange={e => setNewForm({ ...newForm, message: e.target.value })} required />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowNew(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={sending} className="btn-primary flex-1">
                  {sending ? "Submitting..." : "Submit Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? <LoadingSpinner /> : (
        <>
          {tickets.length === 0 ? (
            <div className="card p-16 text-center text-gray-400">
              <div className="text-5xl mb-3">🎧</div>
              <p className="font-semibold text-lg">No support tickets</p>
              <p className="text-sm mt-1">Click "New Ticket" if you need help</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map(ticket => (
                <div key={ticket.id} className="card overflow-hidden">
                  <button onClick={() => loadTicket(ticket.id)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm">🎧</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800 truncate">{ticket.subject}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-xs text-gray-400">{ticket.ticket_code}</span>
                          <span className="text-xs text-gray-400">·</span>
                          <span className="text-xs text-gray-400 capitalize">{ticket.category}</span>
                          <span className="text-xs text-gray-400">·</span>
                          <span className="text-xs text-gray-400">{formatDate(ticket.created_at)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`badge ${STATUS_BADGE_MAP[ticket.status] || "badge-gray"}`}>{ticket.status?.replace("_", " ")}</span>
                      {expanded === ticket.id ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                    </div>
                  </button>

                  {/* Expanded Messages */}
                  {expanded === ticket.id && ticket.messages && (
                    <div className="border-t border-gray-100 bg-gray-50">
                      <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                        {ticket.messages.map(msg => (
                          <div key={msg.id}
                            className={`flex gap-2 ${msg.sender_id === user?.id ? "flex-row-reverse" : ""}`}>
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${msg.sender_role === "user" ? "bg-primary-100 text-primary-700" : "bg-gray-200 text-gray-600"}`}>
                              {msg.sender_name?.[0]?.toUpperCase()}
                            </div>
                            <div className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${msg.sender_id === user?.id ? "bg-primary-600 text-white rounded-tr-sm" : "bg-white text-gray-800 border border-gray-200 rounded-tl-sm"}`}>
                              <p className={`text-xs font-semibold mb-0.5 ${msg.sender_id === user?.id ? "text-primary-100" : "text-gray-500"}`}>
                                {msg.sender_name} · {formatDate(msg.created_at)}
                              </p>
                              {msg.message}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Reply box */}
                      {ticket.status !== "closed" && (
                        <div className="border-t border-gray-200 p-3 flex gap-2">
                          <input className="input-field flex-1 text-sm" placeholder="Type your reply..."
                            value={reply} onChange={e => setReply(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(ticket.id); } }} />
                          <button onClick={() => sendReply(ticket.id)} disabled={sending || !reply.trim()}
                            className="btn-primary px-3 py-2 disabled:opacity-40">
                            <Send size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
