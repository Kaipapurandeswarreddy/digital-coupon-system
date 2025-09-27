// Admin Login Page JavaScript
// Handle admin authentication using traditional Firebase syntax

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    setupLoginForm();
    checkAuthState();
});

// Check if user is already logged in
function checkAuthState() {
    console.log('Checking existing auth state...');
    
    firebase.auth().onAuthStateChanged((user) => {
        console.log('Auth state in login page:', user ? user.email : 'No user');
        
        if (user && isAuthorizedAdmin(user.email)) {
            console.log('User already logged in and authorized, redirecting to dashboard');
            // User is already logged in and authorized, redirect to dashboard
            window.location.href = 'admin-dashboard.html';
        } else if (user && !isAuthorizedAdmin(user.email)) {
            console.log('User logged in but not authorized, signing out');
            // User is logged in but not authorized, sign them out
            firebase.auth().signOut();
        }
        // If no user, stay on login page
    });
}

// Setup login form
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        if (!email || !password) {
            showError('Please enter both email and password.');
            return;
        }
        
        // Show loading state
        showLoadingState();
        
        try {
            // Sign in with Firebase Auth using traditional syntax
            console.log('Attempting to sign in with:', email);
            
            firebase.auth().signInWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    const user = userCredential.user;
                    console.log('Login successful for user:', user.email);
                    
                    // Check if user is authorized admin
                    if (!isAuthorizedAdmin(user.email)) {
                        console.log('User not authorized, signing out');
                        console.log('Logged in email:', user.email);
                        console.log('Email type:', typeof user.email);
                        console.log('Email length:', user.email.length);
                        
                        // Show detailed error with the actual email
                        const actualEmail = user.email;
                        const authorizedEmails = [
                            'purandeswarreddykaipa@gmail.com',  // Your admin email
                            'admin2@college-fest-547a7.com',
                            'admin3@college-fest-547a7.com',
                            'admin4@college-fest-547a7.com',
                            'admin5@college-fest-547a7.com'
                        ];
                        
                        alert(`Access denied. Your email "${actualEmail}" is not in the authorized list.\n\nAuthorized emails:\n${authorizedEmails.join('\n')}\n\nPlease update the code with your actual email address.`);
                        
                        // Sign out unauthorized user
                        firebase.auth().signOut();
                        showError('Access denied. You are not authorized to access the admin panel.');
                        return;
                    }
                    
                    console.log('User is authorized, redirecting to dashboard');
                    // Successful login - redirect to dashboard
                    window.location.href = 'admin-dashboard.html';
                })
                .catch((error) => {
                    console.error('Firebase authentication error:', error);
                    
                    let errorMessage = 'Login failed. Please try again.';
                    
                    switch (error.code) {
                        case 'auth/user-not-found':
                            errorMessage = 'No account found with this email address.';
                            break;
                        case 'auth/wrong-password':
                            errorMessage = 'Incorrect password. Please try again.';
                            break;
                        case 'auth/invalid-email':
                            errorMessage = 'Invalid email address format.';
                            break;
                        case 'auth/user-disabled':
                            errorMessage = 'This account has been disabled.';
                            break;
                        case 'auth/too-many-requests':
                            errorMessage = 'Too many failed attempts. Please try again later.';
                            break;
                        case 'auth/network-request-failed':
                            errorMessage = 'Network error. Please check your connection.';
                            break;
                    }
                    
                    showError(errorMessage);
                });
                
        } catch (error) {
            console.error('Unexpected error:', error);
            showError('An unexpected error occurred. Please try again.');
        } finally {
            hideLoadingState();
        }
    });
}

// Check if email is in authorized admins list
function isAuthorizedAdmin(email) {
    // Authorized admin emails for your Firebase project
    const authorizedAdmins = [
        'purandeswarreddykaipa@gmail.com',  // Your admin email
        'admin2@college-fest-547a7.com',
        'admin3@college-fest-547a7.com',
        'admin4@college-fest-547a7.com',
        'admin5@college-fest-547a7.com'
    ];
    
    const isAuthorized = authorizedAdmins.includes(email.toLowerCase());
    console.log(`Authorization check for ${email}: ${isAuthorized}`);
    console.log('Authorized admins list:', authorizedAdmins);
    
    return isAuthorized;
}

// Quick fix function to add your email (development only)
window.addMyEmailToAuthorized = function(email) {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.warn('Debug functions disabled in production');
        return;
    }
    
    console.log('=== ADDING EMAIL TO AUTHORIZED LIST ===');
    console.log('Email to add:', email);
    
    // This is a temporary fix - you should update the actual code files
    const tempAuthorizedEmails = [
        email.toLowerCase(),
        'purandeswarreddykaipa@gmail.com',  // Your admin email
        'admin2@college-fest-547a7.com',
        'admin3@college-fest-547a7.com', 
        'admin4@college-fest-547a7.com',
        'admin5@college-fest-547a7.com'
    ];
    
    // Override the isAuthorizedAdmin function temporarily
    window.tempIsAuthorizedAdmin = function(userEmail) {
        return tempAuthorizedEmails.includes(userEmail.toLowerCase());
    };
    
    console.log('Temporary authorized emails:', tempAuthorizedEmails);
    console.log('Please update the code files with your actual email!');
    
    return true;
};

// Debug function to check admin authorization (development only)
window.checkAdminAuthorization = function(email) {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.warn('Debug functions disabled in production');
        return;
    }
    
    console.log('=== ADMIN AUTHORIZATION CHECK ===');
    console.log('Email to check:', email);
    const result = isAuthorizedAdmin(email);
    console.log('Authorization result:', result);
    console.log('=== END CHECK ===');
    return result;
};

// Show loading state
function showLoadingState() {
    document.getElementById('loadingState').style.display = 'block';
    document.getElementById('loginForm').style.display = 'none';
    hideError();
}

// Hide loading state
function hideLoadingState() {
    document.getElementById('loadingState').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
}

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    
    errorText.textContent = message;
    errorDiv.style.display = 'flex';
    
    // Auto hide after 8 seconds
    setTimeout(() => {
        hideError();
    }, 8000);
    
    // Scroll to error
    errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Hide error message
function hideError() {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.style.display = 'none';
}

// Handle Enter key in password field
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('password').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('loginForm').dispatchEvent(new Event('submit'));
        }
    });
});