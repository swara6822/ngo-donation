import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Heart, ArrowLeft, Loader2 } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DonatePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [amount, setAmount] = useState("");
  const [donorName, setDonorName] = useState(user?.name || "");
  const [donorEmail, setDonorEmail] = useState(user?.email || "");
  const [donorPhone, setDonorPhone] = useState(user?.phone || "");
  const [loading, setLoading] = useState(false);
  const [currentDonationId, setCurrentDonationId] = useState(null);
  
  const handleDonation = async (e) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) < 1) {
      toast.error("Please enter a valid amount (minimum ₹1)");
      return;
    }
    
    setLoading(true);
    
    try {
      const token = localStorage.getItem("token");
      const amountInPaise = Math.round(parseFloat(amount) * 100);
      
      const response = await axios.post(
        `${API}/donations/create-order`,
        { amount: amountInPaise },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const { razorpay_order_id, key_id } = response.data;
      
      // Check if Razorpay is configured
      if (key_id && window.Razorpay) {
        const options = {
          key: key_id,
          amount: amountInPaise,
          currency: "INR",
          name: "NSS IITR NGO",
          description: "Donation",
          order_id: razorpay_order_id,
          handler: async function (response) {
            try {
              await axios.post(
                `${API}/donations/verify`,
                {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature
                },
                { headers: { Authorization: `Bearer ${token}` } }
              );
              toast.success("Donation successful! Thank you for your generosity!");
              navigate("/donor/dashboard");
            } catch (error) {
              toast.error("Payment verification failed");
            }
          },
          prefill: {
            name: user?.name,
            email: user?.email,
            contact: user?.phone
          },
          theme: {
            color: "#FF6B35"
          }
        };
        
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async function (response) {
          await axios.post(
            `${API}/donations/update-status/${response.metadata.order_id}`,
            null,
            { 
              params: { status: "failed" },
              headers: { Authorization: `Bearer ${token}` }
            }
          );
          toast.error("Payment failed. Please try again.");
        });
        rzp.open();
      } else {
        // Sandbox mode - simulate payment
        toast.info("Sandbox Mode: Simulating payment...");
        
        setTimeout(async () => {
          try {
            await axios.post(
              `${API}/donations/update-status/${response.data.donation_id}?status=success`,
              {},
              { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success("Donation successful (Sandbox Mode)! Thank you!");
            navigate("/donor/dashboard");
          } catch (error) {
            toast.error("Something went wrong");
          }
        }, 2000);
      }
    } catch (error) {
      toast.error("Failed to initiate donation");
    } finally {
      setLoading(false);
    }
  };
  
  const quickAmounts = [100, 500, 1000, 2000, 5000];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <Button
          data-testid="back-to-dashboard-btn"
          variant="ghost"
          onClick={() => navigate("/donor/dashboard")}
          className="mb-6 text-orange-600 hover:text-orange-700"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
        
        <Card className="warm-card" data-testid="donation-form-card">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-red-400 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <Heart className="w-10 h-10 text-white" fill="white" />
              </div>
            </div>
            <CardTitle className="text-4xl font-bold text-gray-800">Make a Donation</CardTitle>
            <CardDescription className="text-lg mt-2">
              Your generosity transforms lives. Every contribution matters.
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleDonation} className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Select or Enter Amount (₹)
                </label>
                <div className="grid grid-cols-5 gap-3 mb-4">
                  {quickAmounts.map((amt) => (
                    <Button
                      key={amt}
                      data-testid={`quick-amount-${amt}`}
                      type="button"
                      onClick={() => setAmount(amt.toString())}
                      variant={amount === amt.toString() ? "default" : "outline"}
                      className={amount === amt.toString() 
                        ? "warm-button text-white" 
                        : "border-2 border-orange-300 text-orange-600 hover:bg-orange-50"}
                    >
                      ₹{amt}
                    </Button>
                  ))}
                </div>
                
                <Input
                  data-testid="custom-amount-input"
                  type="number"
                  placeholder="Enter custom amount"
                  className="warm-input text-lg py-6"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="1"
                  step="0.01"
                  required
                />
              </div>
              
              {amount && parseFloat(amount) > 0 && (
                <div className="bg-orange-100 border-2 border-orange-300 rounded-xl p-6 text-center">
                  <p className="text-sm text-gray-600 mb-1">You are donating</p>
                  <p className="text-4xl font-bold text-orange-600" data-testid="donation-amount-display">
                    ₹{parseFloat(amount).toFixed(2)}
                  </p>
                </div>
              )}
              
              <Button
                data-testid="donate-now-btn"
                type="submit"
                className="warm-button w-full text-white font-bold py-6 rounded-xl text-lg"
                disabled={loading || !amount || parseFloat(amount) < 1}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Heart className="mr-2 h-5 w-5" fill="white" />
                    Donate Now
                  </>
                )}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Note:</strong> This platform uses Razorpay payment gateway in {!process.env.REACT_APP_RAZORPAY_KEY_ID ? "sandbox" : "test"} mode.
                {!process.env.REACT_APP_RAZORPAY_KEY_ID && " Payment simulation is enabled for testing purposes."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DonatePage;