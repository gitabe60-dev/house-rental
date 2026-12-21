import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import DashboardLayout from "./components/layout/DashboardLayout";

// Auth
import LoginPage    from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

// Public
import HomePage           from "./pages/home/HomePage";
import PropertyListPage   from "./pages/property/PropertyListPage";
import PropertyDetailPage from "./pages/property/PropertyDetailPage";

// Booking + Payment
import BookingFormPage    from "./pages/booking/BookingFormPage";
import PaymentPage        from "./pages/payment/PaymentPage";
import PaymentSuccessPage from "./pages/payment/PaymentSuccessPage";

// Shared Settings
import SettingsPage from "./pages/shared/SettingsPage";

// User Dashboard
import UserDashboardPage  from "./pages/user/UserDashboardPage";
import BookingsListPage   from "./pages/user/BookingsListPage";
import UserPaymentsPage   from "./pages/user/UserPaymentsPage";
import NotificationsPage  from "./pages/user/NotificationsPage";
import SupportPage        from "./pages/user/SupportPage";
import FavoritesPage      from "./pages/user/FavoritesPage";

// Super Admin
import SuperDashboardPage from "./pages/admin/superadmin/SuperDashboardPage";
import CitiesPage         from "./pages/admin/superadmin/CitiesPage";
import SubAdminsPage      from "./pages/admin/superadmin/SubAdminsPage";

// Sub Admin
import SubDashboardPage   from "./pages/admin/subadmin/SubDashboardPage";
import SubPropertiesPage  from "./pages/admin/subadmin/SubPropertiesPage";
import SubOwnersPage      from "./pages/admin/subadmin/SubOwnersPage";
import SubBookingsPage    from "./pages/admin/subadmin/SubBookingsPage";
import SubPaymentsPage    from "./pages/admin/subadmin/SubPaymentsPage";
import ApartmentRoomsPage from "./pages/admin/subadmin/ApartmentRoomsPage";

// Owner
import OwnerDashboardPage  from "./pages/admin/owner/OwnerDashboardPage";
import OwnerBookingsPage   from "./pages/admin/owner/OwnerBookingsPage";
import OwnerPaymentsPage   from "./pages/admin/owner/OwnerPaymentsPage";
import OwnerPropertiesPage from "./pages/admin/owner/OwnerPropertiesPage";

// ── Layouts ───────────────────────────────────────────────────────────────────

function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );
  if (user) {
    const map = { super_admin: "/admin/super", sub_admin: "/admin/sub", owner: "/admin/owner" };
    return <Navigate to={map[user.role] || "/dashboard"} replace />;
  }
  return children;
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: { borderRadius: "12px", fontSize: "14px" },
              success: { iconTheme: { primary: "#2563eb", secondary: "#fff" } },
            }}
          />
          <Routes>

            {/* ── Auth (no navbar) ──────────────────────────────────── */}
            <Route path="/login"    element={<GuestRoute><LoginPage /></GuestRoute>} />
            <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />

            {/* ── Public (Navbar + Footer) ──────────────────────────── */}
            <Route element={<PublicLayout />}>
              <Route path="/"               element={<HomePage />} />
              <Route path="/properties"     element={<PropertyListPage />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />
              <Route path="/booking/new"    element={<ProtectedRoute><BookingFormPage /></ProtectedRoute>} />
              <Route path="/payment/new"    element={<ProtectedRoute><PaymentPage /></ProtectedRoute>} />
              <Route path="/payment/success" element={<ProtectedRoute><PaymentSuccessPage /></ProtectedRoute>} />
            </Route>

            {/* ── User Dashboard ────────────────────────────────────── */}
            <Route element={<DashboardLayout allowedRoles={["user"]} />}>
              <Route path="/dashboard"           element={<UserDashboardPage />} />
              <Route path="/dashboard/bookings"  element={<BookingsListPage />} />
              <Route path="/dashboard/payments"  element={<UserPaymentsPage />} />
              <Route path="/notifications"       element={<NotificationsPage />} />
              <Route path="/support"             element={<SupportPage />} />
              <Route path="/favorites"           element={<FavoritesPage />} />
              <Route path="/dashboard/settings"  element={<SettingsPage />} />
            </Route>

            {/* ── Super Admin ───────────────────────────────────────── */}
            <Route element={<DashboardLayout allowedRoles={["super_admin"]} />}>
              <Route path="/admin/super"            element={<SuperDashboardPage />} />
              <Route path="/admin/super/cities"     element={<CitiesPage />} />
              <Route path="/admin/super/subadmins"  element={<SubAdminsPage />} />
              <Route path="/admin/super/settings"   element={<SettingsPage />} />
            </Route>

            {/* ── Sub Admin ─────────────────────────────────────────── */}
            <Route element={<DashboardLayout allowedRoles={["sub_admin"]} />}>
              <Route path="/admin/sub"                   element={<SubDashboardPage />} />
              <Route path="/admin/sub/properties"        element={<SubPropertiesPage />} />
              <Route path="/admin/sub/owners"            element={<SubOwnersPage />} />
              <Route path="/admin/sub/bookings"          element={<SubBookingsPage />} />
              <Route path="/admin/sub/payments"          element={<SubPaymentsPage />} />
              <Route path="/admin/sub/rooms/:propertyId" element={<ApartmentRoomsPage />} />
              <Route path="/admin/sub/settings"          element={<SettingsPage />} />
            </Route>

            {/* ── Owner ─────────────────────────────────────────────── */}
            <Route element={<DashboardLayout allowedRoles={["owner"]} />}>
              <Route path="/admin/owner"            element={<OwnerDashboardPage />} />
              <Route path="/admin/owner/bookings"   element={<OwnerBookingsPage />} />
              <Route path="/admin/owner/payments"   element={<OwnerPaymentsPage />} />
              <Route path="/admin/owner/properties" element={<OwnerPropertiesPage />} />
              <Route path="/admin/owner/settings"   element={<SettingsPage />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<Navigate to="/" replace />} />

          </Routes>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}
