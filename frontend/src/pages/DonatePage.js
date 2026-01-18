import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Heart, ArrowLeft, Loader2, CreditCard, X } from "lucide-react";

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
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  
  const handleDonation = async (e) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) < 1) {
      toast.error("Please enter a valid amount (minimum ₹1)");
      return;
    }
    
    if (!donorName.trim() || !donorEmail.trim() || !donorPhone.trim()) {
      toast.error("Please fill in all donor details");
      return;
    }
    
    setLoading(true);
    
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
      
      const { donation_id, razorpay_order_id, key_id } = response.data;
      setCurrentDonationId(donation_id);
      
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
                { headers: token ? { Authorization: `Bearer ${token}` } : {} }
              );
              toast.success("Donation successful! Thank you for your generosity!");
              setTimeout(() => {
                navigate(user ? "/donor/dashboard" : "/");
              }, 1000);
            } catch (error) {
              toast.error("Payment verification failed");
              setLoading(false);
            }
          },
          prefill: {
            name: donorName,
            email: donorEmail,
            contact: donorPhone
          },
          theme: {
            color: "#FF6B35"
          },
          modal: {
            ondismiss: async function() {
              // User closed the payment modal - mark as FAILED
              try {
                await axios.post(
                  `${API}/donations/update-status/${donation_id}?status=failed`,
                  {},
                  { headers: token ? { Authorization: `Bearer ${token}` } : {} }
                );
                toast.error("Payment cancelled. You can try again anytime.");
                setLoading(false);
                setCurrentDonationId(null);
              } catch (error) {
                console.error("Error updating status:", error);
                setLoading(false);
              }
            }
          }
        };
        
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async function (response) {
          // Payment explicitly failed
          await axios.post(
            `${API}/donations/update-status/${donation_id}?status=failed`,
            {},
            { headers: token ? { Authorization: `Bearer ${token}` } : {} }
          );
          toast.error("Payment failed. Please try again.");
          setLoading(false);
          setCurrentDonationId(null);
        });
        rzp.open();
        setLoading(false);
      } else {
        // Sandbox mode - open simulated payment modal
        setLoading(false);
        setShowPaymentModal(true);
      }
    } catch (error) {
      toast.error("Failed to initiate donation");
      setLoading(false);
    }
  };
  
  const handleSandboxPaymentSuccess = async () => {
    if (!currentDonationId) return;
    
    setPaymentProcessing(true);
    try {
      const token = localStorage.getItem("token");
      
      // Simulate payment processing delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      await axios.post(
        `${API}/donations/update-status/${currentDonationId}?status=success`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      
      setShowPaymentModal(false);
      toast.success("Payment successful! Thank you for your generosity!");
      setTimeout(() => {
        navigate(user ? "/donor/dashboard" : "/");
      }, 1000);
    } catch (error) {
      toast.error("Failed to process payment");
      setPaymentProcessing(false);
    }
  };
  
  const handleSandboxPaymentCancel = async () => {
    if (!currentDonationId) return;
    
    setShowPaymentModal(false);
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${API}/donations/update-status/${currentDonationId}?status=failed`,
        {},
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      toast.error("Payment cancelled.");
      setCurrentDonationId(null);
    } catch (error) {
      console.error("Error updating status:", error);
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
              {/* Donor Details Section */}
              <div className="space-y-4 p-4 bg-orange-50 rounded-lg border-2 border-orange-200">
                <h3 className="font-semibold text-gray-800 mb-3">Donor Information</h3>
                
                <div>
                  <Label htmlFor="donor-name" className="text-gray-700 mb-2 block">Full Name *</Label>
                  <Input
                    id="donor-name"
                    data-testid="donor-name-input"
                    type="text"
                    placeholder="Enter your full name"
                    className="warm-input"
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="donor-email" className="text-gray-700 mb-2 block">Email Address *</Label>
                  <Input
                    id="donor-email"
                    data-testid="donor-email-input"
                    type="email"
                    placeholder="Enter your email"
                    className="warm-input"
                    value={donorEmail}
                    onChange={(e) => setDonorEmail(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="donor-phone" className="text-gray-700 mb-2 block">Phone Number *</Label>
                  <Input
                    id="donor-phone"
                    data-testid="donor-phone-input"
                    type="tel"
                    placeholder="Enter your phone number"
                    className="warm-input"
                    value={donorPhone}
                    onChange={(e) => setDonorPhone(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              {/* Amount Selection */}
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
                disabled={loading || !amount || parseFloat(amount) < 1 || !donorName || !donorEmail || !donorPhone}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Heart className="mr-2 h-5 w-5" fill="white" />
                    Proceed to Payment
                  </>
                )}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Payment Status Guide:</strong><br/>
                • <strong>Success:</strong> Payment completed and confirmed<br/>
                • <strong>Pending:</strong> Payment initiated but not finalized (UPI pending, bank processing)<br/>
                • <strong>Failed:</strong> Payment cancelled or rejected
              </p>
            </div>
          </CardContent>
        </Card>
        
        {/* Payment Modal (Sandbox Simulator) */}
        <Dialog open={showPaymentModal} onOpenChange={(open) => {
          if (!open) {
            handleSandboxPaymentCancel();
          }
        }}>
          <DialogContent className="sm:max-w-md" data-testid="payment-modal">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-orange-500" />
                Complete Payment
              </DialogTitle>
              <DialogDescription>
                Sandbox Mode - Simulated Payment Gateway
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <div className="bg-orange-50 p-4 rounded-lg border-2 border-orange-200">
                <div className="text-center mb-4">
                  <p className="text-sm text-gray-600 mb-1">Amount to Pay</p>
                  <p className="text-3xl font-bold text-orange-600">
                    ₹{parseFloat(amount).toFixed(2)}
                  </p>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Donor:</span>
                    <span className="font-medium">{donorName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Email:</span>
                    <span className="font-medium">{donorEmail}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Phone:</span>
                    <span className="font-medium">{donorPhone}</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <Button
                  data-testid="complete-payment-btn"
                  onClick={handleSandboxPaymentSuccess}
                  disabled={paymentProcessing}
                  className="w-full warm-button text-white py-6 text-base font-semibold"
                >
                  {paymentProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Complete Payment
                    </>
                  )}
                </Button>
                
                <Button
                  data-testid="cancel-payment-btn"
                  onClick={handleSandboxPaymentCancel}
                  disabled={paymentProcessing}
                  variant="outline"
                  className="w-full border-2 border-red-300 text-red-600 hover:bg-red-50 py-6 text-base font-semibold"
                >
                  <X className="mr-2 h-4 w-4" />
                  Cancel Payment
                </Button>
              </div>
              
              <div className="text-xs text-center text-gray-500 pt-2">
                🧪 This is a sandbox environment.<br/>
                Clicking "Complete Payment" = SUCCESS<br/>
                Clicking "Cancel" or closing = FAILED
              </div>
            </div>
          </DialogContent>
        </Dialog>
        </Card>
      </div>
    </div>
  );
};

export default DonatePage;