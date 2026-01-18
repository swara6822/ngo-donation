import { useNavigate } from "react-router-dom";
import { Heart, Users, TrendingUp, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const LandingPage = () => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50">
      {/* Hero Section */}
      <div className="hero-pattern relative overflow-hidden">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-block mb-6">
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-400 to-red-400 rounded-full shadow-lg">
                <Heart className="w-10 h-10 text-white" fill="white" />
              </div>
            </div>
            
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-800 mb-6 leading-tight" data-testid="landing-page-title">
              Make a Difference
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-500">
                One Donation at a Time
              </span>
            </h1>
            
            <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto">
              Join our community of generous donors supporting meaningful causes.
              Your contribution creates lasting impact and transforms lives.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button
                data-testid="donor-login-btn"
                onClick={() => navigate("/auth/donor")}
                className="warm-button text-white px-8 py-6 rounded-full text-lg font-semibold shadow-lg hover:shadow-xl"
                size="lg"
              >
                <Users className="mr-2 h-5 w-5" />
                I'm a Donor
              </Button>
              
              <Button
                data-testid="admin-login-btn"
                onClick={() => navigate("/auth/admin")}
                className="bg-gradient-to-r from-gray-700 to-gray-900 text-white px-8 py-6 rounded-full text-lg font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-transform"
                size="lg"
              >
                <Shield className="mr-2 h-5 w-5" />
                Admin Access
              </Button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Features Section */}
      <div className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-bold text-center text-gray-800 mb-16">
          Why Choose Us?
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="stats-card text-center" data-testid="feature-transparent">
            <div className="feature-icon mx-auto">
              <TrendingUp className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-3">100% Transparent</h3>
            <p className="text-gray-600">
              Track every donation with real-time updates and complete transparency.
            </p>
          </div>
          
          <div className="stats-card text-center" data-testid="feature-secure">
            <div className="feature-icon mx-auto">
              <Shield className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-3">Secure Payments</h3>
            <p className="text-gray-600">
              Bank-grade security for all your donations through trusted payment gateways.
            </p>
          </div>
          
          <div className="stats-card text-center" data-testid="feature-impact">
            <div className="feature-icon mx-auto">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-3">Real Impact</h3>
            <p className="text-gray-600">
              See the direct impact of your generosity on communities in need.
            </p>
          </div>
        </div>
      </div>
      
      {/* CTA Section */}
      <div className="warm-gradient py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Make a Difference?
          </h2>
          <p className="text-xl text-white/90 mb-8">
            Join thousands of donors who are changing lives every day
          </p>
          <Button
            data-testid="get-started-btn"
            onClick={() => navigate("/auth/donor")}
            className="bg-white text-orange-600 hover:bg-gray-50 px-10 py-6 rounded-full text-lg font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
            size="lg"
          >
            Get Started Today
          </Button>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">
            © 2026 NSS IITR NGO Donation Platform. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;