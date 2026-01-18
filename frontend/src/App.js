import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import LandingPage from "./pages/LandingPage";
import DonorAuth from "./pages/DonorAuth";
import AdminAuth from "./pages/AdminAuth";
import DonorDashboard from "./pages/DonorDashboard";
import DonatePage from "./pages/DonatePage";
import DonationConfirmation from "./pages/DonationConfirmation";
import AdminDashboard from "./pages/AdminDashboard";
import UsersManagement from "./pages/UsersManagement";
import DonationsManagement from "./pages/DonationsManagement";
import "@/App.css";

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/" />;
  }
  
  if (requireAdmin && user.role !== "admin") {
    return <Navigate to="/donor/dashboard" />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth/donor" element={<DonorAuth />} />
          <Route path="/auth/admin" element={<AdminAuth />} />
          
          <Route path="/donor/dashboard" element={
            <ProtectedRoute>
              <DonorDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/donor/donate" element={
            <ProtectedRoute>
              <DonatePage />
            </ProtectedRoute>
          } />
          
          <Route path="/donor/donation-confirm" element={
            <ProtectedRoute>
              <DonationConfirmation />
            </ProtectedRoute>
          } />
          
          <Route path="/admin/dashboard" element={
            <ProtectedRoute requireAdmin={true}>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/admin/users" element={
            <ProtectedRoute requireAdmin={true}>
              <UsersManagement />
            </ProtectedRoute>
          } />
          
          <Route path="/admin/donations" element={
            <ProtectedRoute requireAdmin={true}>
              <DonationsManagement />
            </ProtectedRoute>
          } />
        </Routes>
        <Toaster position="top-right" />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;