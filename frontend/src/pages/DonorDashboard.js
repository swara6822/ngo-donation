import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, Download, LogOut, User } from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DonorDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchDonations();
  }, []);
  
  const fetchDonations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/donations/user`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDonations(response.data);
    } catch (error) {
      toast.error("Failed to fetch donations");
    } finally {
      setLoading(false);
    }
  };
  
  const downloadReceipt = async (donationId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/donations/${donationId}/receipt`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob"
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `receipt_${donationId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Receipt downloaded!");
    } catch (error) {
      toast.error("Failed to download receipt");
    }
  };
  
  const handleLogout = () => {
    logout();
    navigate("/");
    toast.success("Logged out successfully");
  };
  
  const getStatusBadge = (status) => {
    if (status === "success") return <span className="badge-success">Success</span>;
    if (status === "pending") return <span className="badge-pending">Pending</span>;
    return <span className="badge-failed">Failed</span>;
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      {/* Header */}
      <div className="warm-gradient shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md">
                <Heart className="w-6 h-6 text-orange-500" fill="currentColor" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Donor Dashboard</h1>
                <p className="text-white/80 text-sm">Welcome back, {user?.name}!</p>
              </div>
            </div>
            <Button
              data-testid="logout-btn"
              onClick={handleLogout}
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-white/40"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8">
        {/* Profile Card */}
        <Card className="warm-card mb-8" data-testid="profile-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-800">
              <User className="w-5 h-5" />
              My Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Name</p>
                <p className="font-semibold text-gray-800" data-testid="user-name">{user?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Email</p>
                <p className="font-semibold text-gray-800" data-testid="user-email">{user?.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Phone</p>
                <p className="font-semibold text-gray-800" data-testid="user-phone">{user?.phone}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Donate Button */}
        <div className="mb-8 text-center">
          <Button
            data-testid="make-donation-btn"
            onClick={() => navigate("/donor/donate")}
            className="warm-button text-white px-10 py-6 rounded-full text-lg font-bold shadow-xl hover:shadow-2xl"
            size="lg"
          >
            <Heart className="mr-2 h-5 w-5" fill="white" />
            Make a Donation
          </Button>
        </div>
        
        {/* Donations History */}
        <Card className="warm-card" data-testid="donations-history-card">
          <CardHeader>
            <CardTitle className="text-gray-800">My Donation History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-600 py-8">Loading donations...</p>
            ) : donations.length === 0 ? (
              <p className="text-center text-gray-600 py-8" data-testid="no-donations-message">No donations yet. Start making a difference today!</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-orange-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {donations.map((donation) => (
                      <tr key={donation.id} className="border-b border-orange-100 hover:bg-orange-50/50" data-testid={`donation-row-${donation.id}`}>
                        <td className="py-3 px-4 text-gray-700">
                          {new Date(donation.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 font-semibold text-gray-800">
                          ₹{(donation.amount / 100).toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          {getStatusBadge(donation.status)}
                        </td>
                        <td className="py-3 px-4">
                          {donation.status === "success" ? (
                            <Button
                              data-testid={`download-receipt-${donation.id}`}
                              onClick={() => downloadReceipt(donation.id)}
                              variant="outline"
                              size="sm"
                              className="border-orange-300 text-orange-600 hover:bg-orange-50"
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                          ) : (
                            <span className="text-gray-400 text-sm">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DonorDashboard;