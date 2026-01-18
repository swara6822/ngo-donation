import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Users, DollarSign, TrendingUp, LogOut, Database, FileText } from "lucide-react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchStats();
    
    // Auto-refresh every 5 seconds for real-time updates
    const interval = setInterval(() => {
      fetchStats();
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      toast.error("Failed to fetch dashboard stats");
    } finally {
      setLoading(false);
    }
  };
  
  const handleLogout = () => {
    logout();
    navigate("/");
    toast.success("Logged out successfully");
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }
  
  // Chart data
  const donationStatusData = [
    { name: "Success", value: stats?.successful_donations || 0, color: "#32CD32" },
    { name: "Pending", value: stats?.pending_donations || 0, color: "#FFA500" },
    { name: "Failed", value: stats?.failed_donations || 0, color: "#EE5A6F" }
  ];
  
  const amountData = [
    { name: "Success", amount: (stats?.success_amount || 0) / 100, color: "#32CD32" },
    { name: "Pending", amount: (stats?.pending_amount || 0) / 100, color: "#FFA500" },
    { name: "Failed", amount: (stats?.failed_amount || 0) / 100, color: "#EE5A6F" }
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-slate-50 to-zinc-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-700 to-gray-900 shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md">
                <Shield className="w-6 h-6 text-gray-800" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
                <p className="text-white/80 text-sm">Real-time monitoring & analytics</p>
              </div>
            </div>
            <Button
              data-testid="admin-logout-btn"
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
        {/* Navigation Buttons */}
        <div className="flex gap-4 mb-8">
          <Button
            data-testid="view-users-btn"
            onClick={() => navigate("/admin/users")}
            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:shadow-lg"
          >
            <Users className="mr-2 h-4 w-4" />
            View All Users
          </Button>
          <Button
            data-testid="view-donations-btn"
            onClick={() => navigate("/admin/donations")}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg"
          >
            <Database className="mr-2 h-4 w-4" />
            View All Donations
          </Button>
        </div>
        
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="stats-card bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200" data-testid="total-registrations-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-1">Total Registrations</p>
                  <p className="text-3xl font-bold text-blue-800" data-testid="total-registrations">
                    {stats?.total_registrations || 0}
                  </p>
                </div>
                <Users className="w-12 h-12 text-blue-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="stats-card bg-gradient-to-br from-green-50 to-green-100 border-green-200" data-testid="total-donations-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">Total Donations</p>
                  <p className="text-3xl font-bold text-green-800" data-testid="total-donations">
                    {stats?.total_donations || 0}
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="stats-card bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200" data-testid="total-amount-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600 mb-1">Total Amount Raised</p>
                  <p className="text-3xl font-bold text-orange-800" data-testid="total-amount">
                    ₹{((stats?.total_amount || 0) / 100).toLocaleString()}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-orange-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="stats-card bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200" data-testid="success-rate-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-1">Success Rate</p>
                  <p className="text-3xl font-bold text-purple-800" data-testid="success-rate">
                    {stats?.total_donations > 0 
                      ? Math.round((stats.successful_donations / stats.total_donations) * 100)
                      : 0}%
                  </p>
                </div>
                <Shield className="w-12 h-12 text-purple-500 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Status Breakdown */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-2" data-testid="successful-donations-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-3">
                  <TrendingUp className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">Successful Donations</p>
                <p className="text-2xl font-bold text-green-600" data-testid="successful-count">
                  {stats?.successful_donations || 0}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  ₹{((stats?.success_amount || 0) / 100).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-2" data-testid="pending-donations-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-3">
                  <FileText className="w-8 h-8 text-yellow-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">Pending Donations</p>
                <p className="text-2xl font-bold text-yellow-600" data-testid="pending-count">
                  {stats?.pending_donations || 0}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  ₹{((stats?.pending_amount || 0) / 100).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-2" data-testid="failed-donations-card">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-3">
                  <FileText className="w-8 h-8 text-red-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">Failed Donations</p>
                <p className="text-2xl font-bold text-red-600" data-testid="failed-count">
                  {stats?.failed_donations || 0}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  ₹{((stats?.failed_amount || 0) / 100).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-2" data-testid="donation-status-chart">
            <CardHeader>
              <CardTitle>Donation Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={donationStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {donationStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          
          <Card className="border-2" data-testid="amount-by-status-chart">
            <CardHeader>
              <CardTitle>Amount by Status (₹)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={amountData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="amount" fill="#FF8B57" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
        
        {/* Auto-refresh indicator */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
            Dashboard auto-refreshes every 5 seconds
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;