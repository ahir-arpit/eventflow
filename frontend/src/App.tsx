import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { HomePage } from "@/pages/HomePage";
import { SignupPage } from "@/pages/SignupPage";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { CreateEventPage } from "@/pages/CreateEventPage";
import { EventDetailPage } from "@/pages/EventDetailPage";
import { LandingBuilderPage } from "@/pages/LandingBuilderPage";
import { FormBuilderPage } from "@/pages/FormBuilderPage";
import { TicketSettingsPage } from "@/pages/TicketSettingsPage";
import { EventManagePage } from "@/pages/EventManagePage";
import { EventPreviewPage } from "@/pages/EventPreviewPage";
import { PublicEventPage } from "@/pages/PublicEventPage";
import { RegistrationConfirmationPage } from "@/pages/RegistrationConfirmationPage";
import { AdminLoginPage } from "@/pages/AdminLoginPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/event/:slug" element={<PublicEventPage />} />
          <Route
            path="/event/:slug/confirmation/:code"
            element={<RegistrationConfirmationPage />}
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/new"
            element={
              <ProtectedRoute>
                <CreateEventPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id"
            element={
              <ProtectedRoute>
                <EventDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/landing"
            element={
              <ProtectedRoute>
                <LandingBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/form"
            element={
              <ProtectedRoute>
                <FormBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/tickets"
            element={
              <ProtectedRoute>
                <TicketSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/manage"
            element={
              <ProtectedRoute>
                <EventManagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/events/:id/preview"
            element={
              <ProtectedRoute>
                <EventPreviewPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
