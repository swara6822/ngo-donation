import requests
import sys
import json
from datetime import datetime

class NGODonationAPITester:
    def __init__(self, base_url="https://charitypulse-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.donor_token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "status": "PASSED" if success else "FAILED",
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'No error details')}"
                except:
                    details += f" - Response: {response.text[:200]}"

            self.log_test(name, success, details)
            return success, response.json() if success and response.content else {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_donor_registration(self):
        """Test donor registration"""
        test_user = f"test_donor_{datetime.now().strftime('%H%M%S')}"
        success, response = self.run_test(
            "Donor Registration",
            "POST",
            "auth/register",
            200,
            data={
                "name": f"Test Donor {test_user}",
                "email": f"{test_user}@test.com",
                "phone": "9876543210",
                "password": "TestPass123!",
                "role": "donor"
            }
        )
        if success and 'token' in response:
            self.donor_token = response['token']
            return True, response['user']
        return False, {}

    def test_donor_login(self, email, password):
        """Test donor login"""
        success, response = self.run_test(
            "Donor Login",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'token' in response:
            self.donor_token = response['token']
            return True, response['user']
        return False, {}

    def test_admin_login(self):
        """Test admin login with default credentials"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@gmail.com", "password": "Admin@123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            return True, response['user']
        return False, {}

    def test_auth_me(self, token, role):
        """Test current user endpoint"""
        success, response = self.run_test(
            f"Get Current User ({role})",
            "GET",
            "auth/me",
            200,
            headers={"Authorization": f"Bearer {token}"}
        )
        return success, response

    def test_create_donation(self):
        """Test donation creation"""
        if not self.donor_token:
            self.log_test("Create Donation", False, "No donor token available")
            return False, {}

        success, response = self.run_test(
            "Create Donation Order",
            "POST",
            "donations/create-order",
            200,
            data={"amount": 50000},  # ₹500 in paise
            headers={"Authorization": f"Bearer {self.donor_token}"}
        )
        return success, response

    def test_donation_status_update(self, donation_id):
        """Test manual donation status update"""
        success, response = self.run_test(
            "Update Donation Status",
            "POST",
            f"donations/update-status/{donation_id}?status=success",
            200
        )
        return success, response

    def test_user_donations(self):
        """Test getting user donations"""
        if not self.donor_token:
            self.log_test("Get User Donations", False, "No donor token available")
            return False, {}

        success, response = self.run_test(
            "Get User Donations",
            "GET",
            "donations/user",
            200,
            headers={"Authorization": f"Bearer {self.donor_token}"}
        )
        return success, response

    def test_admin_dashboard(self):
        """Test admin dashboard stats"""
        if not self.admin_token:
            self.log_test("Admin Dashboard", False, "No admin token available")
            return False, {}

        success, response = self.run_test(
            "Admin Dashboard Stats",
            "GET",
            "admin/dashboard",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success, response

    def test_admin_users(self):
        """Test admin users endpoint"""
        if not self.admin_token:
            self.log_test("Admin Users List", False, "No admin token available")
            return False, {}

        success, response = self.run_test(
            "Admin Users List",
            "GET",
            "admin/users",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success, response

    def test_admin_donations(self):
        """Test admin donations endpoint"""
        if not self.admin_token:
            self.log_test("Admin Donations List", False, "No admin token available")
            return False, {}

        success, response = self.run_test(
            "Admin Donations List",
            "GET",
            "admin/donations",
            200,
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        return success, response

    def test_export_users(self):
        """Test users export"""
        if not self.admin_token:
            self.log_test("Export Users CSV", False, "No admin token available")
            return False

        try:
            url = f"{self.base_url}/api/admin/export/users"
            response = requests.get(url, headers={"Authorization": f"Bearer {self.admin_token}"})
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            self.log_test("Export Users CSV", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Export Users CSV", False, f"Exception: {str(e)}")
            return False

    def test_export_donations(self):
        """Test donations export"""
        if not self.admin_token:
            self.log_test("Export Donations CSV", False, "No admin token available")
            return False

        try:
            url = f"{self.base_url}/api/admin/export/donations"
            response = requests.get(url, headers={"Authorization": f"Bearer {self.admin_token}"})
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            self.log_test("Export Donations CSV", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Export Donations CSV", False, f"Exception: {str(e)}")
            return False

    def test_receipt_generation(self, donation_id):
        """Test receipt generation for successful donation"""
        try:
            url = f"{self.base_url}/api/donations/{donation_id}/receipt"
            response = requests.get(url)
            success = response.status_code == 200 and 'application/pdf' in response.headers.get('content-type', '')
            self.log_test("Receipt Generation", success, f"Status: {response.status_code}")
            return success
        except Exception as e:
            self.log_test("Receipt Generation", False, f"Exception: {str(e)}")
            return False

def main():
    print("🚀 Starting NGO Donation Management System API Tests")
    print("=" * 60)
    
    tester = NGODonationAPITester()
    
    # Test 1: Admin Login
    print("\n📋 AUTHENTICATION TESTS")
    admin_success, admin_user = tester.test_admin_login()
    
    # Test 2: Donor Registration
    donor_success, donor_user = tester.test_donor_registration()
    
    # Test 3: Auth Me endpoints
    if admin_success:
        tester.test_auth_me(tester.admin_token, "admin")
    if donor_success:
        tester.test_auth_me(tester.donor_token, "donor")
    
    # Test 4: Donation Flow
    print("\n💰 DONATION TESTS")
    donation_success, donation_data = tester.test_create_donation()
    donation_id = None
    
    if donation_success and 'donation_id' in donation_data:
        donation_id = donation_data['donation_id']
        # Update donation to success status
        tester.test_donation_status_update(donation_id)
        
        # Test receipt generation
        tester.test_receipt_generation(donation_id)
    
    # Test 5: User Donations
    tester.test_user_donations()
    
    # Test 6: Admin Endpoints
    print("\n👨‍💼 ADMIN TESTS")
    tester.test_admin_dashboard()
    tester.test_admin_users()
    tester.test_admin_donations()
    
    # Test 7: Export Functions
    print("\n📊 EXPORT TESTS")
    tester.test_export_users()
    tester.test_export_donations()
    
    # Print Summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"Total Tests: {tester.tests_run}")
    print(f"Passed: {tester.tests_passed}")
    print(f"Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "summary": {
            "total_tests": tester.tests_run,
            "passed": tester.tests_passed,
            "failed": tester.tests_run - tester.tests_passed,
            "success_rate": round(tester.tests_passed / tester.tests_run * 100, 1)
        },
        "test_results": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print(f"\n📄 Detailed results saved to: /app/backend_test_results.json")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())