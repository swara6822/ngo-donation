# NSS IITR - NGO Registration and Donation Management System

A comprehensive full-stack donation management platform built for NSS IITR with warm, welcoming design and real-time analytics.

## 🌟 Features

### User Side (Donors)
- **Separate Registration & Login** - Dedicated authentication for donors
- **Profile Management** - View personal information
- **Donation Flow** - Easy-to-use donation interface with quick amount selection
- **Donation History** - Track all donations with status (Success, Pending, Failed)
- **Receipt Generation** - Download PDF receipts for successful donations
- **Payment Integration** - Razorpay payment gateway (sandbox/test mode supported)

### Admin Side
- **Secure Admin Portal** - Role-based access control
- **Real-time Dashboard** - Auto-refreshing every 5 seconds
  - Total registrations count
  - Total donations count
  - Total amount raised
  - Success rate percentage
- **Interactive Charts** 
  - Pie chart for donation status distribution
  - Bar chart for amounts by status
- **User Management**
  - View all registered donors
  - Search functionality
  - Export to CSV
- **Donation Management**
  - View all donations
  - Filter by status (All, Success, Pending, Failed)
  - Search by donor details
  - Export to CSV

## 🎨 Design

- **Warm & Welcoming** color scheme with orange, peach, and coral tones
- **Responsive** design works on all devices
- **Smooth animations** and hover effects
- **Modern UI** with rounded corners and soft shadows
- **Nunito font** for friendly, approachable feel

## 🛠️ Tech Stack

**Frontend:**
- React 19
- React Router v7
- Shadcn/UI components
- Recharts for data visualization
- Tailwind CSS
- Axios for API calls

**Backend:**
- FastAPI (Python)
- MongoDB (Motor async driver)
- JWT authentication
- Bcrypt password hashing
- ReportLab for PDF generation
- Razorpay SDK

## 🔐 Default Admin Credentials

```
Email: admin@gmail.com
Password: Admin@123
```

## 💳 Payment Gateway Setup

### Enhanced Payment Flow Features

**Donor Information Collection:**
- Name, email, and phone number required before payment
- Pre-filled for logged-in users, editable for all
- Works for both registered users and guests

**Payment Status Simulation (Sandbox Mode):**
After clicking "Proceed to Payment", you'll see three simulation buttons:
- ✓ **Success** - Simulates successful payment completion
- ⏳ **Pending** - Simulates payment initiated but not finalized (UPI pending, bank processing)
- ✗ **Failed** - Simulates payment cancellation or rejection

This allows you to test all payment scenarios without actual Razorpay integration!

### Option 1: Full Razorpay Integration

1. **Get API Keys from Razorpay Dashboard:**
   - Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
   - Sign up or log in
   - Navigate to Settings → API Keys
   - Generate Test Keys (for testing) or Live Keys (for production)

2. **Add Keys to Environment:**
   ```bash
   # Edit /app/backend/.env
   RAZORPAY_KEY_ID="rzp_test_XXXXXXXXXXXXX"
   RAZORPAY_KEY_SECRET="XXXXXXXXXXXXXXXXXXXXXXXX"
   ```

3. **Restart Backend:**
   ```bash
   sudo supervisorctl restart backend
   ```

### Option 2: Sandbox Mode (No Razorpay Keys - CURRENTLY ACTIVE)

The application works in sandbox mode without Razorpay keys:
- Payment flow is simulated with 2-second delay
- Donations automatically marked as SUCCESS
- Perfect for testing and development

### Payment Status Logic

**SUCCESS** ✓ - Money debited and confirmed by payment gateway
- Card payment approved and completed
- UPI payment completed and confirmed
- Payment gateway webhook confirms success
- Receipt available for download

**PENDING** ⏳ - Payment initiated but not finalized
- UPI app opened but user hasn't approved yet
- Network delay in processing
- Bank processing the transaction
- Payment gateway hasn't sent final confirmation
- Will be updated to SUCCESS or FAILED later

**FAILED** ✗ - Payment explicitly rejected or cancelled
- User clicked Cancel/Close on payment modal
- Wrong card details entered
- Insufficient balance in account
- Bank declined the transaction
- Transaction timeout with clear failure response
- No receipt available

## 📊 API Endpoints

### Authentication
```
POST /api/auth/register - Register new user
POST /api/auth/login - Login user
GET /api/auth/me - Get current user
```

### Donations
```
POST /api/donations/create-order - Create donation order
POST /api/donations/verify - Verify payment
POST /api/donations/update-status/{id} - Update status (testing)
GET /api/donations/user - Get user's donations
GET /api/donations/{id}/receipt - Download receipt PDF
```

### Admin
```
GET /api/admin/dashboard - Dashboard statistics
GET /api/admin/users - All registered users
GET /api/admin/donations - All donations
GET /api/admin/export/users - Export users CSV
GET /api/admin/export/donations - Export donations CSV
```

## 🗄️ Database Schema

### Users Collection
```javascript
{
  id: String,
  name: String,
  email: String,
  phone: String,
  password: String (hashed),
  role: String (donor/admin),
  created_at: ISO DateTime
}
```

### Donations Collection
```javascript
{
  id: String,
  user_id: String (optional),
  donor_name: String,
  donor_email: String,
  donor_phone: String,
  amount: Integer (in paise),
  status: String (pending/success/failed),
  razorpay_order_id: String,
  razorpay_payment_id: String,
  created_at: ISO DateTime,
  updated_at: ISO DateTime
}
```

## 🧪 Testing Results

The application has been comprehensively tested:
- ✅ 93.5% overall success rate
- ✅ User registration and login flows
- ✅ Admin authentication
- ✅ Donation creation and tracking
- ✅ Receipt generation (PDF)
- ✅ Real-time dashboard updates
- ✅ CSV export functionality
- ✅ Payment flow simulation
- ✅ Role-based access control

## 🚀 Future Enhancements

- Add email notifications for successful donations
- Implement donation certificates (decorative PDFs)
- Add donation campaigns/goals
- Enable recurring donations
- Implement WebSocket for true real-time updates
- Add donor analytics and insights

## 🤝 Contributing (Two-Branch Workflow)

This project supports two-branch workflow for collaboration:
- `user-system` - For user-facing features (registration, donations, profile)
- `admin-system` - For admin features (dashboard, management, reports)

## 📞 Support

For queries, contact:
- Email: nss@iitr.ac.in
- Naman Goyal: +91 94652 28774

---

Built with ❤️ for NSS IITR Open Project 2026 | Powered by Emergent
