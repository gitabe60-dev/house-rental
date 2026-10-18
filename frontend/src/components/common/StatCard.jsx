export default function StatCard({ icon: Icon, label, value, color = "primary", sub }) {
  const colors = {
    primary: "bg-primary-50 text-primary-600",
    green:   "bg-green-50 text-green-600",
    amber:   "bg-amber-50 text-amber-600",
    red:     "bg-red-50 text-red-600",
    purple:  "bg-purple-50 text-purple-600",
    blue:    "bg-blue-50 text-blue-600",
  };
  return (
    <div className="stat-card">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
