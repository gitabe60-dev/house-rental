import api from "./axios";

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login:    (data) => api.post("/auth/login", data),   // kept for compatibility
  refresh:  (data) => api.post("/auth/refresh", data),
  logout:   (data) => api.post("/auth/logout", data),
  me:       ()     => api.get("/auth/me"),
  changePassword: (data) => api.put("/auth/change-password", data),
};

// ─── Cities ───────────────────────────────────────────────────────────────────
export const citiesAPI = {
  list:   (params) => api.get("/cities", { params }),
  getOne: (id)     => api.get(`/cities/${id}`),
  create: (data)   => api.post("/admin/cities", data),
  update: (id, d)  => api.put(`/admin/cities/${id}`, d),
  delete: (id)     => api.delete(`/admin/cities/${id}`),
};

// ─── Properties ───────────────────────────────────────────────────────────────
export const propertiesAPI = {
  grouped:      (params)      => api.get("/properties/grouped", { params }),
  list:         (params)      => api.get("/properties", { params }),
  getOne:       (id)          => api.get(`/properties/${id}`),
  create:       (data)        => api.post("/properties", data),
  update:       (id, data)    => api.put(`/properties/${id}`, data),
  delete:       (id)          => api.delete(`/properties/${id}`),
  verify:       (id)          => api.patch(`/properties/${id}/verify`),
  updateStatus: (id, d)       => api.patch(`/properties/${id}/status`, d),
  uploadImage:  (id, form)    => api.post(`/properties/${id}/images`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  addImageUrl:  (id, data)    => api.post(`/properties/${id}/images/url`, data),
  setPrimary:   (id, imgId)   => api.patch(`/properties/${id}/images/${imgId}/primary`),
  deleteImage:  (id, imgId)   => api.delete(`/properties/${id}/images/${imgId}`),
  amenities:    ()            => api.get("/amenities"),
};

// ─── Bookings ─────────────────────────────────────────────────────────────────
export const bookingsAPI = {
  calcPrice:    (p)    => api.get("/bookings/calculate-price", { params: p }),
  create:       (d)    => api.post("/bookings", d),
  getOne:       (id)   => api.get(`/bookings/${id}`),
  my:           (p)    => api.get("/bookings/my", { params: p }),
  owner:        (p)    => api.get("/bookings/owner", { params: p }),
  adminList:    (p)    => api.get("/admin/bookings", { params: p }),
  updateStatus: (id,d) => api.patch(`/bookings/${id}/status`, d),
  cancel:       (id,d) => api.post(`/bookings/${id}/cancel`, d),
  history:      (id)   => api.get(`/bookings/${id}/history`),
  uploadNationalID: (bookingId, form) => api.post(`/bookings/${bookingId}/national-id`, form, {
    // form must contain: "national_id" (front, required), "national_id_back" (back, optional), "id_type"
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getNationalID: (id)  => api.get(`/bookings/${id}/national-id`),
};

// ─── Payments ─────────────────────────────────────────────────────────────────
export const paymentsAPI = {
  methods:          ()      => api.get("/payments/methods"),
  submit:           (form)  => api.post("/payments", form, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  my:               (p)     => api.get("/payments/my", { params: p }),
  owner:            (p)     => api.get("/payments/owner", { params: p }),
  ownerPendingCount:()      => api.get("/payments/owner/pending-count"),
  adminList:        (p)     => api.get("/admin/payments", { params: p }),
  getOne:           (id)    => api.get(`/payments/${id}`),
  verify:           (id, d) => api.patch(`/payments/${id}/verify`, d),
  ownerVerify:      (id, d) => api.patch(`/payments/${id}/owner-verify`, d),
  // form must contain: "national_id" (front, required), "national_id_back" (back, optional), "id_type"
  uploadNationalID: (bookingId, form) => api.post(`/bookings/${bookingId}/national-id`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
};

// ─── Pricing ──────────────────────────────────────────────────────────────────
export const pricingAPI = {
  list:       (p)   => api.get("/pricing", { params: p }),
  current:    (p)   => api.get("/pricing/current", { params: p }),
  set:        (d)   => api.post("/admin/pricing", d),
  delete:     (id)  => api.delete(`/admin/pricing/${id}`),
  fees:       ()    => api.get("/admin/service-fees"),
  createFee:  (d)   => api.post("/admin/service-fees", d),
};

// ─── Users / Admin ────────────────────────────────────────────────────────────
export const usersAPI = {
  list:           (p)     => api.get("/admin/users", { params: p }),
  getOne:         (id)    => api.get(`/users/${id}`),
  updateProfile:  (d)     => api.put("/users/profile", d),
  createSubAdmin: (d)     => api.post("/admin/sub-admins", d),
  createOwner:    (d)     => api.post("/admin/owners", d),
  setStatus:      (id, d) => api.patch(`/admin/users/${id}/status`, d),
  resetPassword:  (id, d) => api.post(`/admin/users/${id}/reset-password`, d),
  delete:         (id)    => api.delete(`/admin/users/${id}`),
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationsAPI = {
  list:        (p)  => api.get("/notifications", { params: p }),
  unreadCount: ()   => api.get("/notifications/unread-count"),
  markRead:    (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: ()   => api.post("/notifications/mark-all-read"),
  delete:      (id) => api.delete(`/notifications/${id}`),
};

// ─── Support ──────────────────────────────────────────────────────────────────
export const supportAPI = {
  create:       (d)     => api.post("/support/tickets", d),
  list:         (p)     => api.get("/support/tickets", { params: p }),
  getOne:       (id)    => api.get(`/support/tickets/${id}`),
  reply:        (id, d) => api.post(`/support/tickets/${id}/reply`, d),
  updateStatus: (id, d) => api.patch(`/support/tickets/${id}/status`, d),
};

// ─── Reviews ──────────────────────────────────────────────────────────────────
export const reviewsAPI = {
  listByProperty: (propId, p) => api.get(`/reviews/by-property/${propId}`, { params: p }),
  create:         (d)         => api.post("/reviews", d),
  delete:         (id)        => api.delete(`/reviews/${id}`),
  favorites:      ()          => api.get("/favorites"),
  toggleFavorite: (propId)    => api.post(`/favorites/${propId}`),
};

// ─── Rooms (Apartment) ───────────────────────────────────────────────────────
export const roomsAPI = {
  listByProperty: (propId)       => api.get(`/properties/${propId}/rooms`),
  summary:        (propId)       => api.get(`/properties/${propId}/rooms/summary`),
  getOne:         (roomId)       => api.get(`/rooms/${roomId}`),
  create:         (propId, d)    => api.post(`/properties/${propId}/rooms`, d),
  update:         (roomId, d)    => api.put(`/rooms/${roomId}`, d),
  updateStatus:   (roomId, status) => api.patch(`/rooms/${roomId}/status`, { status }),
  delete:         (roomId)       => api.delete(`/rooms/${roomId}`),
  uploadImage:    (propId, form) => api.post(`/properties/${propId}/rooms/upload-image`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  setImageUrl:    (roomId, d)    => api.post(`/rooms/${roomId}/image-url`, d),
};

// ─── Dashboard Stats ──────────────────────────────────────────────────────────
export const dashboardAPI = {
  stats:     () => api.get("/admin/stats"),
  auditLogs: (p) => api.get("/admin/audit-logs", { params: p }),
};
