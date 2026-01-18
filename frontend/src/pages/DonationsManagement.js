import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Download, Search, Shield } from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DonationsManagement = () => {
  const navigate = useNavigate();
  const [donations, setDonations] = useState([]);
  const [filteredDonations, setFilteredDonations] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchDonations();
    
    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      fetchDonations();
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);
  
  useEffect(() => {
    let filtered = donations;
    
    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((donation) => donation.status === statusFilter);
    }
    
    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter((donation) =>
        donation.donor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donation.donor_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        donation.donor_phone.includes(searchTerm)
      );
    }
    
    setFilteredDonations(filtered);
  }, [searchTerm, statusFilter, donations]);
  
  const fetchDonations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/admin/donations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDonations(response.data);
      if (!searchTerm && statusFilter === "all") {
        setFilteredDonations(response.data);
      }
    } catch (error) {
      toast.error("Failed to fetch donations");
    } finally {
      setLoading(false);
    }
  };
  
  const exportDonations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API}/admin/export/donations`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "blob"
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "donations_export.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Donations exported successfully!");
    } catch (error) {
      toast.error("Failed to export donations");
    }
  };
  
  const getStatusBadge = (status) => {
    if (status === "success") return <span className="badge-success">Success</span>;
    if (status === "pending") return <span className="badge-pending">Pending</span>;
    return <span className="badge-failed">Failed</span>;
  };
  
  const totalAmount = filteredDonations
    .filter(d => d.status === "success")
    .reduce((sum, d) => sum + d.amount, 0);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-slate-50 to-zinc-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-700 to-gray-900 shadow-lg">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-md">
              <Shield className="w-6 h-6 text-gray-800" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Donations Management</h1>
              <p className="text-white/80 text-sm">View and track all donation records</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <Button
            data-testid="back-to-dashboard-btn"
            variant="outline"
            onClick={() => navigate("/admin/dashboard")}
            className="border-2"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          
          <Button
            data-testid="export-donations-btn"
            onClick={exportDonations}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg"
          >
            <Download className="mr-2 h-4 w-4" />
            Export Donations (CSV)
          </Button>
        </div>
        
        {/* Summary Card */}
        <Card className="border-2 shadow-lg mb-6 bg-gradient-to-br from-green-50 to-green-100" data-testid="donations-summary-card">
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">Total Filtered Donations</p>
                <p className="text-4xl font-bold text-green-700" data-testid="filtered-count">{filteredDonations.length}</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">Total Successful Amount</p>
                <p className="text-4xl font-bold text-green-700" data-testid="filtered-amount">
                  ₹{(totalAmount / 100).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-2 shadow-xl" data-testid="donations-table-card">
          <CardHeader>
            <CardTitle>
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <span>All Donations</span>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger data-testid="status-filter" className="w-full sm:w-40 border-2">
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="success">Success</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      data-testid="search-donations-input"
                      type="text"
                      placeholder="Search donations..."
                      className="pl-10 border-2"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          
          <CardContent>
            {loading ? (
              <p className="text-center text-gray-600 py-8">Loading donations...</p>
            ) : filteredDonations.length === 0 ? (
              <p className="text-center text-gray-600 py-8" data-testid="no-donations-message">
                {searchTerm || statusFilter !== "all" 
                  ? "No donations found matching your filters." 
                  : "No donations recorded yet."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-gray-300 bg-gray-50">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Donor Name</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Phone</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Amount</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDonations.map((donation) => (
                      <tr key={donation.id} className="border-b border-gray-200 hover:bg-gray-50" data-testid={`donation-row-${donation.id}`}>
                        <td className="py-3 px-4 font-medium text-gray-800">{donation.donor_name}</td>
                        <td className="py-3 px-4 text-gray-700">{donation.donor_email}</td>
                        <td className="py-3 px-4 text-gray-700">{donation.donor_phone}</td>
                        <td className="py-3 px-4 font-bold text-gray-800">
                          ₹{(donation.amount / 100).toFixed(2)}
                        </td>
                        <td className="py-3 px-4">{getStatusBadge(donation.status)}</td>
                        <td className="py-3 px-4 text-gray-700">
                          {new Date(donation.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
            Auto-refreshing every 5 seconds
          </p>
        </div>
      </div>
    </div>
  );
};

export default DonationsManagement;