export const formatETB = (amount) =>
  new Intl.NumberFormat("en-ET", { style: "currency", currency: "ETB", minimumFractionDigits: 0 })
    .format(amount ?? 0);

export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-ET", {
    year: "numeric", month: "short", day: "numeric",
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-ET", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

export const statusBadge = (status) => {
  const map = {
    pending:      "badge-yellow",
    confirmed:    "badge-green",
    checked_in:   "badge-blue",
    checked_out:  "badge-gray",
    cancelled:    "badge-red",
    rejected:     "badge-red",
    expired:      "badge-gray",
    verified:     "badge-green",
    under_review: "badge-yellow",
    refunded:     "badge-purple",
    open:         "badge-blue",
    in_progress:  "badge-yellow",
    resolved:     "badge-green",
    closed:       "badge-gray",
  };
  return map[status] || "badge-gray";
};

export const propertyTypeIcon = (type) => {
  const map = { house: "🏠", apartment: "🏢", office: "🏗️", other: "🏘️" };
  return map[type] || "🏘️";
};

export const propertyTypeLabel = (type) => {
  const map = { house: "House", apartment: "Apartment", office: "Office", other: "Other" };
  return map[type] || type;
};

export const truncate = (str, n = 80) =>
  str?.length > n ? str.slice(0, n) + "…" : str || "";

export const getErrorMsg = (err) =>
  err?.response?.data?.error ||
  err?.response?.data?.message ||
  err?.message ||
  "Something went wrong";

export const buildImageUrl = (url) => {
  if (!url) return "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&q=80";
  if (url.startsWith("http")) return url;
  // Works both in dev (proxy) and production
  return url;
};
