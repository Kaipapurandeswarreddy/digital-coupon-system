# Digital Coupon System for College Fest

A complete web-based digital coupon system built with HTML, CSS, JavaScript, and Firebase. Perfect for college fests, events, and similar scenarios where you need secure, trackable digital coupons.

## 🚀 Features

### Student Features
- **Easy Coupon Generation**: Simple form to create digital coupons
- **Multiple Payment Options**: UPI and Hand Cash support
- **Instant QR Code**: Generated immediately after submission
- **Download QR Code**: Save coupon QR code as image
- **Unique Coupon IDs**: Secure, random alphanumeric IDs

### Admin Features
- **Secure Login**: Firebase Authentication with authorized admin emails only
- **Dashboard Overview**: Real-time statistics and coupon management
- **Coupon Management**: View, filter, and manage all coupons
- **Manual Coupon Issuance**: Create coupons for hand cash payments
- **Advanced Filtering**: Filter by payment type, status, date, or search
- **Bulk Operations**: Mark coupons as used efficiently

### Scanner Features
- **Camera QR Scanning**: Use phone camera to scan coupon QR codes
- **Manual Validation**: Enter coupon IDs manually if needed
- **Real-time Validation**: Instant coupon verification against Firebase
- **Recent Scans History**: Track recent scan activity
- **Audio Feedback**: Sound alerts for scan results
- **Multi-camera Support**: Switch between front/back cameras

### Security Features
- **Authorized Admin Access**: Only 5 pre-defined admin accounts can access admin panel
- **Unique Coupon IDs**: Random alphanumeric IDs prevent guessing
- **Server-side Validation**: All validation happens in Firebase Firestore
- **Status Tracking**: Prevents double redemption of coupons
- **HTTPS Compatible**: Ready for secure hosting

## 📁 Project Structure

```
d:\cupon\
├── index.html              # Student coupon submission page
├── admin-login.html         # Admin login page
├── admin-dashboard.html     # Admin dashboard and management
├── scanner.html             # QR scanner page
├── css/
│   └── style.css           # All styling and responsive design
├── js/
│   ├── firebase-config.js  # Firebase configuration
│   ├── student-coupon.js   # Student page functionality
│   ├── admin-login.js      # Admin authentication
│   ├── admin-dashboard.js  # Dashboard functionality
│   └── scanner.js          # QR scanner functionality
├── images/
│   └── upi-qr.png         # UPI payment QR code (to be added)
├── README.md              # This file
├── firebase.json          # Firebase hosting configuration
└── .firebaserc           # Firebase project configuration
```

## 🛠️ Setup Instructions

### 1. Firebase Setup

1. **Create Firebase Project**:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project or use existing one
   - Note down your project ID

2. **Enable Firestore Database**:
   - Go to Firestore Database in Firebase Console
   - Create database in production mode
   - Set up security rules (see below)

3. **Enable Authentication**:
   - Go to Authentication > Sign-in method
   - Enable Email/Password authentication
   - Add 5 admin users in Authentication > Users tab

4. **Get Firebase Config**:
   - Go to Project Settings > General
   - Scroll down to "Your apps" section
   - Add a web app if not already added
   - Copy the Firebase configuration object

### 2. Configure the Project

1. **Update Firebase Configuration**:
   ```javascript
   // In js/firebase-config.js, replace with your config:
   export const firebaseConfig = {
       apiKey: "your-api-key",
       authDomain: "your-project.firebaseapp.com",
       projectId: "your-project-id",
       storageBucket: "your-project.appspot.com",
       messagingSenderId: "your-sender-id",
       appId: "your-app-id"
   };
   ```

2. **Update Admin Emails**:
   ```javascript
   // In js/firebase-config.js, update authorized admins:
   export const authorizedAdmins = [
       "admin1@yourcollegefest.com",
       "admin2@yourcollegefest.com",
       "admin3@yourcollegefest.com",
       "admin4@yourcollegefest.com",
       "admin5@yourcollegefest.com"
   ];
   ```

3. **Add UPI QR Code**:
   - Create a UPI payment QR code image
   - Save it as `images/upi-qr.png`
   - Update UPI details in `js/firebase-config.js`

### 3. Firestore Security Rules

Set up these security rules in Firebase Console > Firestore Database > Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow unauthenticated users to create coupons (student submissions)
    match /coupons/{couponId} {
      allow create: if true;
    }
    
    // Allow authenticated users to read and update coupons (admin operations)
    match /coupons/{couponId} {
      allow read, update: if request.auth != null;
    }
  }
}
```

### 4. Local Development

1. **Serve the files**:
   ```bash
   # Using Python 3
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using Live Server (VS Code extension)
   # Right-click index.html > Open with Live Server
   ```

2. **Access the application**:
   - Student page: `http://localhost:8000/index.html`
   - Admin login: `http://localhost:8000/admin-login.html`
   - Scanner: `http://localhost:8000/scanner.html`

## 🚀 Deployment Options

### Option 1: Firebase Hosting (Recommended)

1. **Install Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   ```

2. **Login and Initialize**:
   ```bash
   firebase login
   firebase init hosting
   ```

3. **Deploy**:
   ```bash
   firebase deploy
   ```

### Option 2: Netlify

1. Connect your GitHub repository to Netlify
2. Set build command: `# (none needed)`
3. Set publish directory: `./`
4. Deploy

### Option 3: Any Web Host

Upload all files to your web hosting service. Ensure:
- HTTPS is enabled (required for camera access)
- All file paths are correctly maintained

## 📱 Usage Guide

### For Students

1. **Visit the main page** (`index.html`)
2. **Fill in details**: Name, Roll No, Phone Number
3. **Select payment type**:
   - **UPI**: Scan the displayed QR code to pay, then submit
   - **Hand Cash**: Submit form (admin will issue coupon manually)
4. **Get your coupon**: QR code generated instantly
5. **Save QR code**: Download the image for later use
6. **Redeem at stall**: Show QR code to staff for scanning

### For Admins

1. **Login** at `/admin-login.html` with authorized email
2. **Dashboard Overview**:
   - View total coupons, used/unused counts
   - See revenue statistics
3. **Manage Coupons**:
   - View all coupons with filtering options
   - Mark coupons as used
   - Search by name, roll no, or coupon ID
4. **Issue Manual Coupons**:
   - For hand cash payments
   - Generates QR code instantly
   - Can print coupon for student
5. **Built-in Scanner**:
   - Scan QR codes directly from dashboard
   - Validate and mark coupons as used

### For Staff at Stalls

1. **Use Scanner Page** (`scanner.html`)
2. **Scan QR Codes**:
   - Click "Start Scanner"
   - Point camera at student's QR code
   - Get instant validation result
3. **Manual Validation**:
   - If camera doesn't work, enter coupon ID manually
   - Same validation as QR scanning
4. **Recent Scans**:
   - View history of recent scans
   - Track activity during event

## ⚙️ Configuration Options

### Coupon Settings
```javascript
// In js/firebase-config.js
export const couponConfig = {
    price: 50,                    // Price in rupees
    prefix: "CF2024",            // Coupon ID prefix
    upiId: "yourfest@paytm",     // UPI ID for payments
    upiQRPath: "images/upi-qr.png" // Path to UPI QR image
};
```

### Admin Settings
- Modify authorized admin emails in `firebase-config.js`
- Add/remove admin users in Firebase Authentication

### Styling
- All styles in `css/style.css`
- Fully responsive design
- Easy to customize colors and branding

## 🔧 Troubleshooting

### Common Issues

1. **Firebase not connecting**:
   - Check firebase-config.js has correct values
   - Ensure Firestore is enabled
   - Verify security rules are set

2. **Camera not working**:
   - Ensure HTTPS is enabled
   - Check camera permissions in browser
   - Try different browsers/devices

3. **Admin login failing**:
   - Verify email is in authorizedAdmins array
   - Check Authentication is enabled in Firebase
   - Ensure user exists in Firebase Auth

4. **QR codes not generating**:
   - Check QRious library is loading
   - Verify JavaScript console for errors
   - Ensure canvas is supported

### Performance Tips

- Keep Firestore queries optimized
- Use indexes for frequent queries
- Monitor Firebase usage in console
- Implement pagination for large datasets

## 📊 Analytics and Monitoring

### Built-in Statistics
- Total coupons generated
- Used vs unused coupons
- Revenue tracking
- Payment type breakdown

### Firebase Analytics
- Add Firebase Analytics for detailed insights
- Track user behavior and popular features
- Monitor performance and errors

## 🔐 Security Best Practices

1. **Admin Access**: Only authorized emails can access admin panel
2. **Unique IDs**: Coupons use cryptographically random IDs
3. **Server Validation**: All validation happens server-side
4. **HTTPS**: Required for camera access and security
5. **Firebase Rules**: Proper Firestore security rules

## 🆘 Support

### Getting Help
- Check browser console for error messages
- Verify Firebase configuration is correct
- Test with different browsers/devices
- Check network connectivity

### Documentation Links
- [Firebase Documentation](https://firebase.google.com/docs)
- [HTML5 QR Code Scanner](https://github.com/mebjas/html5-qrcode)
- [QRious Library](https://github.com/neocotic/qrious)

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Feel free to fork this project and submit pull requests for improvements!

---

**Made with ❤️ for College Fest Digital Coupon System**