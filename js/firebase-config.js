// Firebase Configuration
// Updated with your actual Firebase project configuration
export const firebaseConfig = {
    apiKey: "AIzaSyDJ146eBRZpb9Nay9TbQFXER_0dB9PO6E4",
    authDomain: "college-fest-547a7.firebaseapp.com",
    projectId: "college-fest-547a7",
    storageBucket: "college-fest-547a7.firebasestorage.app",
    messagingSenderId: "264989879029",
    appId: "1:264989879029:web:c7635eb1826b7780a733bc"
};

// Authorized admin emails (only these 5 accounts can access admin panel)
// Updated with your actual admin email address
export const authorizedAdmins = [
    "purandeswarreddykaipa@gmail.com",  // Your admin email
    "admin2@college-fest-547a7.com", 
    "admin3@college-fest-547a7.com",
    "admin4@college-fest-547a7.com",
    "admin5@college-fest-547a7.com"
];

// Coupon configuration
export const couponConfig = {
    price: 50, // Price in rupees
    prefix: "CF2024", // Coupon ID prefix
    upiId: "venkataswaramma@ybl", // UPI ID for payments
    upiQRPath: "images/upi-qr.png" // Path to UPI QR code image
};

/*
To set up Firebase:
1. Go to https://console.firebase.google.com/
2. Create a new project or use existing one
3. Enable Firestore Database
4. Enable Authentication with Email/Password
5. Add 5 admin users in Authentication tab
6. Replace the firebaseConfig values above with your project's config
7. Update the authorizedAdmins array with actual admin emails
8. Create a UPI QR code image and place it in images/upi-qr.png

Firestore Security Rules:
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write to coupons collection for authenticated users
    match /coupons/{couponId} {
      allow read, write: if request.auth != null;
    }
    
    // Allow unauthenticated users to create coupons (for student submissions)
    match /coupons/{couponId} {
      allow create: if true;
    }
  }
}
*/