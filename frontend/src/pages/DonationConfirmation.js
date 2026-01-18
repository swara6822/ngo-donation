import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Heart, X, CreditCard, Loader2 } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DonationConfirmation = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { amount, donorName, donorEmail, donorPhone } = location.state || {};
  
  const [donationId, setDonationId] = useState(null);
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    // If no data, redirect back
    if (!amount || !donorName || !donorEmail || !donorPhone) {
      toast.error("Invalid donation data");
      navigate("/donor/donate");
      return;
    }
    
    // Create donation with PENDING status when page loads
    createPendingDonation();
  }, []);
  
  const createPendingDonation = async () => {
    try {
      const token = localStorage.getItem("token");
      const amountInPaise = Math.round(parseFloat(amount) * 100);
      
      const response = await axios.post(
        `${API}/donations/create-order`,
        { 
          amount: amountInPaise,
          donor_name: donorName,
          donor_email: donorEmail,
          donor_phone: donorPhone
        },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      
      setDonationId(response.data.donation_id);
      console.log("Donation created with PENDING status:", response.data.donation_id);
    } catch (error) {
      toast.error("Failed to create donation");
      navigate("/donor/donate");
    }
  };
  
  const handleCancel = async () => {
    if (!donationId) return;
    
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${API}/donations/update-status/${donationId}?status=failed`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      
      toast.error("Payment cancelled");
      navigate("/donor/dashboard");
    } catch (error) {
      toast.error("Failed to cancel donation");
      setLoading(false);
    }
  };
  
  const handleDoPayment = async () => {
    if (!donationId) return;
    
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      await axios.post(
        `${API}/donations/update-status/${donationId}?status=success`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      
      toast.success("Payment successful! Thank you for your generosity!");
      navigate("/donor/dashboard");
    } catch (error) {
      toast.error("Payment failed");
      setLoading(false);
    }
  };
  
  if (!amount) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <Card className="warm-card shadow-2xl" data-testid="confirmation-card">
          <CardHeader className="text-center bg-gradient-to-r from-orange-400 to-red-400 text-white rounded-t-xl">
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg">
                <Heart className="w-10 h-10 text-orange-500" fill="currentColor" />
              </div>
            </div>
            <CardTitle className="text-3xl font-bold">Confirm Your Donation</CardTitle>
            <p className="text-white/90 mt-2">Please review and confirm your donation details</p>
          </CardHeader>
          
          <CardContent className="p-8">
            {/* Donation Amount */}
            <div className="bg-gradient-to-br from-orange-100 to-orange-200 border-2 border-orange-300 rounded-xl p-6 text-center mb-6">
              <p className="text-sm text-gray-700 mb-2 font-semibold">Donation Amount</p>
              <p className="text-5xl font-bold text-orange-700" data-testid="confirm-amount">
                ₹{parseFloat(amount).toFixed(2)}
              </p>
            </div>
            
            {/* Donor Details */}
            <div className="space-y-4 mb-8 p-6 bg-gray-50 rounded-lg border-2 border-gray-200">
              <h3 className="font-bold text-gray-800 text-lg mb-4">Your Information</h3>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-300">
                <span className="text-gray-600 font-medium">Name:</span>
                <span className="font-semibold text-gray-800" data-testid="confirm-name">{donorName}</span>
              </div>
              
              <div className="flex justify-between items-center py-2 border-b border-gray-300">
                <span className="text-gray-600 font-medium">Email:</span>
                <span className="font-semibold text-gray-800" data-testid="confirm-email">{donorEmail}</span>
              </div>
              
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600 font-medium">Phone:</span>
                <span className="font-semibold text-gray-800" data-testid="confirm-phone">{donorPhone}</span>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                data-testid="do-payment-btn"
                onClick={handleDoPayment}
                disabled={loading || !donationId}
                className="w-full warm-button text-white py-6 text-lg font-bold rounded-xl hover:shadow-xl"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <CreditCard className="mr-2 h-5 w-5" />
                    💳 Do Payment
                  </>
                )}
              </Button>
              
              <Button
                data-testid="cancel-payment-btn"
                onClick={handleCancel}
                disabled={loading || !donationId}
                variant="outline"
                className="w-full border-2 border-red-400 text-red-600 hover:bg-red-50 py-6 text-lg font-bold rounded-xl"
              >
                <X className="mr-2 h-5 w-5" />
                ❌ Cancel
              </Button>
            </div>
            
            {/* Info Box */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-xs text-blue-800 text-center">
                🧪 <strong>Sandbox Mode:</strong> This is a demo payment system.<br/>
                Click "Do Payment" to simulate successful payment or "Cancel" to abort.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DonationConfirmation;
