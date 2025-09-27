# Digital Coupon System - Setup Guide

## Quick Start Checklist

### 1. Firebase Project Setup ✅

1. **Create Firebase Project**:
   - Visit [Firebase Console](https://console.firebase.google.com/)
   - Click "Add project" or use existing project
   - Follow the setup wizard

2. **Enable Required Services**:
   - **Firestore Database**: Go to Firestore Database → Create database → Start in production mode
   - **Authentication**: Go to Authentication → Sign-in method → Enable Email/Password

3. **Add Admin Users**:
   - Go to Authentication → Users tab
   - Click "Add user" for each admin
   - Add these 5 admin accounts (or replace with your own):
     ```
     admin1@collegefest.com
     admin2@collegefest.com
     admin3@collegefest.com
     admin4@collegefest.com
     admin5@collegefest.com
     ```

4. **Get Firebase Configuration**:
   - Go to Project Settings (gear icon) → General tab
   - Scroll to "Your apps" section
   - If no web app exists, click "Add app" → Web app
   - Copy the configuration object that looks like:
   ```javascript
   const firebaseConfig = {
     apiKey: "your-api-key-here",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "123456789",
     appId: "your-app-id"
   };
   ```

### 2. Update Project Configuration ✅

1. **Update Firebase Config**:
   - Open `js/firebase-config.js`
   - Replace the placeholder values with your actual Firebase config
   - Update the admin email addresses if needed

2. **Create UPI QR Code**:
   - Create a UPI payment QR code for your college fest payments
   - Save it as `images/upi-qr.png`
   - Update the UPI ID in `js/firebase-config.js`

3. **Set Firestore Security Rules**:
   - Go to Firestore Database → Rules tab
   - Replace the existing rules with:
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
   - Click "Publish"

### 3. Test Locally ✅

1. **Start Local Server**:
   ```bash
   # Option 1: Python 3
   python -m http.server 8000
   
   # Option 2: Node.js
   npx serve .
   
   # Option 3: PHP
   php -S localhost:8000
   ```

2. **Test Each Page**:
   - **Student Page**: `http://localhost:8000/` - Test coupon generation
   - **Admin Login**: `http://localhost:8000/admin-login.html` - Test admin login
   - **Scanner**: `http://localhost:8000/scanner.html` - Test QR scanning

3. **Verify Features**:
   - ✅ Student can create coupon with form
   - ✅ QR code generates after submission
   - ✅ Admin can login with authorized email
   - ✅ Dashboard shows coupon statistics
   - ✅ Scanner can validate QR codes

### 4. Deploy to Production ✅

#### Option A: Firebase Hosting (Recommended)

1. **Install Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   ```

2. **Login and Configure**:
   ```bash
   firebase login
   cd /path/to/your/project
   firebase init hosting
   ```
   - Select your Firebase project
   - Choose current directory as public directory
   - Configure as single-page app: No
   - Don't overwrite existing files

3. **Update Firebase Project ID**:
   - Edit `.firebaserc` file
   - Replace "your-firebase-project-id" with your actual project ID

4. **Deploy**:
   ```bash
   firebase deploy
   ```

#### Option B: Netlify

1. **Connect Repository** (if using Git):
   - Push code to GitHub/GitLab
   - Connect repository to Netlify
   - Set build directory: `.` (current directory)
   - Deploy

2. **Manual Upload**:
   - Zip all project files
   - Upload to Netlify dashboard
   - Deploy

#### Option C: Any Web Host

1. **Upload Files**:
   - Upload all files to your web hosting service
   - Ensure HTTPS is enabled (required for camera access)
   - Maintain file structure

### 5. Final Verification ✅

1. **Test Production URLs**:
   - Visit your deployed site
   - Test student coupon creation
   - Test admin login and dashboard
   - Test QR scanner functionality

2. **Mobile Testing**:
   - Test on mobile devices
   - Verify camera permissions work
   - Check responsive design

3. **Security Check**:
   - Verify only authorized admins can login
   - Test coupon validation prevents double usage
   - Ensure HTTPS is working

## Common Issues and Solutions

### Issue: Firebase not connecting
**Solution**: 
- Double-check firebase-config.js has correct values
- Ensure Firestore and Authentication are enabled
- Verify security rules are published

### Issue: Camera not working on mobile
**Solution**:
- Ensure site is served over HTTPS
- Check browser camera permissions
- Try different browsers (Chrome, Safari, Firefox)

### Issue: Admin login not working
**Solution**:
- Verify admin email is added to Firebase Authentication
- Check email is in authorizedAdmins array in firebase-config.js
- Ensure Authentication is enabled with Email/Password method

### Issue: QR codes not scanning
**Solution**:
- Ensure QR codes are clear and well-lit
- Try manual coupon ID entry as backup
- Check camera focus and distance

## Support and Maintenance

### Monitoring Your System
- Check Firebase Console regularly for usage
- Monitor authentication logs
- Review Firestore usage and costs

### Backup and Recovery
- Firebase automatically backs up your data
- Export Firestore data periodically for local backup
- Keep admin account credentials secure

### Scaling for Large Events
- Monitor Firebase quotas (reads/writes per day)
- Consider Firebase Blaze plan for large events
- Implement batch operations for bulk data processing

---

**Your digital coupon system is now ready for your college fest! 🎉**

For additional help, check the README.md file or Firebase documentation.