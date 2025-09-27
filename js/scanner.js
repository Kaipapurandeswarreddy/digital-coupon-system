// Scanner Page JavaScript
// Handle QR code scanning and coupon validation

// Global variables
let html5QrCode = null;
let recentScans = [];
let currentCameraId = null;
let cameras = [];

// Initialize scanner page
document.addEventListener('DOMContentLoaded', function() {
    console.log('Scanner page loaded - starting initialization');
    
    // Check Firebase initialization
    checkFirebaseConnection();
    loadRecentScans();
    setupManualValidation();
    initializeScanner();
    
    // Add global error handler
    window.addEventListener('error', function(e) {
        console.error('=== GLOBAL ERROR CAUGHT ===');
        console.error('Error message:', e.message);
        console.error('Error filename:', e.filename);
        console.error('Error line:', e.lineno);
        console.error('Error column:', e.colno);
        console.error('Error object:', e.error);
        
        if (e.error && e.error.stack) {
            console.error('Error stack:', e.error.stack);
        }
        
        updateScannerStatus('⚠️ Global error detected. Check console for details.');
    });
    
    // Add unhandled promise rejection handler
    window.addEventListener('unhandledrejection', function(e) {
        console.error('=== UNHANDLED PROMISE REJECTION ===');
        console.error('Rejection reason:', e.reason);
        console.error('Promise:', e.promise);
        
        if (e.reason && e.reason.stack) {
            console.error('Rejection stack:', e.reason.stack);
        }
        
        updateScannerStatus('⚠️ Promise rejection detected. Check console for details.');
        
        // Prevent the default unhandled rejection behavior
        e.preventDefault();
    });
});

// Check Firebase connection
function checkFirebaseConnection() {
    // Wait a moment for Firebase to initialize
    setTimeout(() => {
        console.log('=== Firebase Connection Check ===');
        console.log('window.db:', typeof window.db, window.db);
        console.log('window.collection:', typeof window.collection);
        console.log('window.query:', typeof window.query);
        console.log('window.where:', typeof window.where);
        console.log('window.getDocs:', typeof window.getDocs);
        console.log('window.updateDoc:', typeof window.updateDoc);
        console.log('window.serverTimestamp:', typeof window.serverTimestamp);
        
        const missingFunctions = [];
        
        if (typeof window.db === 'undefined' || !window.db) {
            missingFunctions.push('database');
        }
        if (!window.collection) missingFunctions.push('collection');
        if (!window.query) missingFunctions.push('query');
        if (!window.where) missingFunctions.push('where');
        if (!window.getDocs) missingFunctions.push('getDocs');
        if (!window.updateDoc) missingFunctions.push('updateDoc');
        if (!window.serverTimestamp) missingFunctions.push('serverTimestamp');
        
        if (missingFunctions.length > 0) {
            const errorMsg = `⚠️ Firebase missing: ${missingFunctions.join(', ')}. Please refresh.`;
            updateScannerStatus(errorMsg);
            console.error('Missing Firebase functions:', missingFunctions);
        } else {
            console.log('✅ All Firebase functions available');
            updateScannerStatus('System ready. Click "Start Scanner" to begin scanning.');
            
            // Test basic Firebase connection
            testFirebaseConnection();
        }
    }, 2000);
}

// Test Firebase connection
async function testFirebaseConnection() {
    try {
        console.log('Testing Firebase connection...');
        
        // Try to create a simple query (don't execute it)
        const testQuery = window.collection(window.db, 'coupons');
        console.log('✅ Firebase query creation successful');
        
    } catch (error) {
        console.error('❌ Firebase connection test failed:', error);
        updateScannerStatus('⚠️ Firebase connection test failed. Check configuration.');
    }
}

// Initialize QR code scanner
async function initializeScanner() {
    try {
        // Get available cameras
        const devices = await Html5Qrcode.getCameras();
        
        if (devices && devices.length > 0) {
            cameras = devices;
            currentCameraId = devices[0].id;
            
            // Show switch camera button if multiple cameras available
            if (devices.length > 1) {
                document.getElementById('switchCameraBtn').style.display = 'inline-block';
            }
        } else {
            console.warn('No cameras found');
            updateScannerStatus('No cameras detected. Please use manual input below.');
        }
        
        html5QrCode = new Html5Qrcode("qr-reader");
        
    } catch (error) {
        console.error('Error initializing scanner:', error);
        updateScannerStatus('Error initializing camera. Please check permissions.');
    }
}

// Start QR code scanner
async function startScanner() {
    if (!html5QrCode) {
        await initializeScanner();
    }
    
    try {
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        };
        
        await html5QrCode.start(
            currentCameraId || { facingMode: "environment" },
            config,
            onScanSuccess,
            onScanFailure
        );
        
        // Update UI
        document.getElementById('startScanBtn').style.display = 'none';
        document.getElementById('stopScanBtn').style.display = 'inline-block';
        document.getElementById('switchCameraBtn').style.display = cameras.length > 1 ? 'inline-block' : 'none';
        
        updateScannerStatus('Scanner active. Point camera at QR code...');
        
    } catch (error) {
        console.error('Error starting scanner:', error);
        updateScannerStatus('Failed to start camera. Please check permissions and try again.');
        
        // Show permission help
        setTimeout(() => {
            if (confirm('Camera access denied. Would you like to see help on enabling camera permissions?')) {
                showCameraHelp();
            }
        }, 1000);
    }
}

// Stop QR code scanner
async function stopScanner() {
    if (html5QrCode) {
        try {
            await html5QrCode.stop();
            
            // Update UI
            document.getElementById('startScanBtn').style.display = 'inline-block';
            document.getElementById('stopScanBtn').style.display = 'none';
            document.getElementById('switchCameraBtn').style.display = 'none';
            
            updateScannerStatus('Scanner stopped. Click "Start Scanner" to begin scanning.');
            
        } catch (error) {
            console.error('Error stopping scanner:', error);
        }
    }
}

// Switch camera (front/back)
async function switchCamera() {
    if (cameras.length <= 1) return;
    
    try {
        // Stop current scanner
        await html5QrCode.stop();
        
        // Find next camera
        const currentIndex = cameras.findIndex(camera => camera.id === currentCameraId);
        const nextIndex = (currentIndex + 1) % cameras.length;
        currentCameraId = cameras[nextIndex].id;
        
        // Start with new camera
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
        };
        
        await html5QrCode.start(
            currentCameraId,
            config,
            onScanSuccess,
            onScanFailure
        );
        
        updateScannerStatus(`Switched to ${cameras[nextIndex].label || 'camera ' + (nextIndex + 1)}`);
        
    } catch (error) {
        console.error('Error switching camera:', error);
        updateScannerStatus('Error switching camera. Please restart scanner.');
    }
}

// Handle successful QR code scan
function onScanSuccess(decodedText, decodedResult) {
    console.log('QR Code scanned:', decodedText);
    
    // Validate the scanned coupon
    validateCoupon(decodedText.trim());
}

// Handle scan failure (called continuously when no QR code is detected)
function onScanFailure(error) {
    // Don't log every failure - too noisy
    // This is called very frequently when no QR code is in view
}

// Update scanner status message
function updateScannerStatus(message) {
    const statusDiv = document.getElementById('scannerStatus');
    statusDiv.innerHTML = `<p><i class="fas fa-info-circle"></i> ${message}</p>`;
}

// Setup manual validation
function setupManualValidation() {
    const input = document.getElementById('manualCouponId');
    
    // Allow Enter key to trigger validation
    input.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            validateManualCoupon();
        }
    });
}

// Validate manually entered coupon
async function validateManualCoupon() {
    const couponId = document.getElementById('manualCouponId').value.trim().toUpperCase();
    
    if (!couponId) {
        showScanResult('invalid', '', null, 'Please enter a coupon ID');
        return;
    }
    
    if (couponId.length < 5 || couponId.length > 20) {
        showScanResult('invalid', couponId, null, 'Invalid coupon ID format (should be 5-20 characters)');
        return;
    }
    
    // Clear the input
    document.getElementById('manualCouponId').value = '';
    
    await validateCoupon(couponId);
}

// Validate coupon (main validation function)
async function validateCoupon(couponId) {
    console.log('=== Starting Validation ===');
    console.log('Coupon ID:', couponId);
    
    // Show loading overlay
    showLoadingOverlay();
    
    try {
        // Step 1: Basic validation
        console.log('Step 1: Basic validation');
        if (!couponId || couponId.length < 5) {
            throw new Error('INVALID_FORMAT: Coupon ID too short or empty');
        }
        
        if (couponId.length > 20) {
            throw new Error('INVALID_FORMAT: Coupon ID too long');
        }
        
        // Step 2: Firebase validation
        console.log('Step 2: Firebase validation');
        if (!window.db) {
            throw new Error('FIREBASE_NOT_INITIALIZED: Database not available');
        }
        
        if (!window.collection || !window.query || !window.where || !window.getDocs) {
            throw new Error('FIREBASE_FUNCTIONS_MISSING: Required Firebase functions not loaded');
        }
        
        console.log('Step 3: Searching for coupon');
        const couponRef = await findCouponInFirestore(couponId);
        
        if (!couponRef) {
            console.log('Coupon not found in database');
            showScanResult('invalid', couponId, null, 'Coupon not found in system');
            addRecentScan('invalid', couponId, 'Not found');
            return;
        }
        
        console.log('Step 4: Checking coupon data');
        const couponData = couponRef.data();
        console.log('Coupon data:', couponData);
        
        if (couponData.status === 'used') {
            console.log('Coupon already used');
            showScanResult('used', couponId, couponData, 'Coupon already redeemed');
            addRecentScan('used', couponId, couponData.name || 'Unknown');
            return;
        }
        
        console.log('Step 5: Marking coupon as used');
        await markCouponAsUsed(couponRef.ref, couponData);
        
        console.log('Step 6: Validation successful');
        showScanResult('valid', couponId, couponData, 'Coupon validated successfully');
        addRecentScan('valid', couponId, couponData.name || 'Unknown');
        
    } catch (error) {
        console.error('=== Validation Error ===');
        console.error('Error details:', error);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        
        let errorMessage = 'System error during validation';
        let errorCode = 'UNKNOWN_ERROR';
        
        // Parse error codes for specific messages
        if (error.message.includes('INVALID_FORMAT')) {
            errorMessage = 'Invalid coupon ID format (must be 5-20 characters)';
            errorCode = 'INVALID_FORMAT';
        } else if (error.message.includes('FIREBASE_NOT_INITIALIZED')) {
            errorMessage = 'Database connection error. Please refresh the page.';
            errorCode = 'FIREBASE_ERROR';
        } else if (error.message.includes('FIREBASE_FUNCTIONS_MISSING')) {
            errorMessage = 'System initialization error. Please refresh the page.';
            errorCode = 'SYSTEM_ERROR';
        } else if (error.message.includes('permission')) {
            errorMessage = 'Permission denied. Check database configuration.';
            errorCode = 'PERMISSION_ERROR';
        } else if (error.message.includes('network') || error.code === 'unavailable') {
            errorMessage = 'Network error. Check your internet connection.';
            errorCode = 'NETWORK_ERROR';
        } else if (error.code === 'permission-denied') {
            errorMessage = 'Access denied. Check Firestore security rules.';
            errorCode = 'ACCESS_DENIED';
        } else if (error.code === 'failed-precondition') {
            errorMessage = 'Firestore operation failed. Check database configuration.';
            errorCode = 'FIRESTORE_CONFIG_ERROR';
        } else if (error.code === 'not-found') {
            errorMessage = 'Database collection not found. Check Firebase setup.';
            errorCode = 'COLLECTION_NOT_FOUND';
        } else if (error.code === 'unauthenticated') {
            errorMessage = 'Authentication required for this operation.';
            errorCode = 'AUTH_REQUIRED';
        } else if (error.name === 'TypeError' && error.message.includes('Cannot read')) {
            errorMessage = 'Firebase function missing. Please refresh the page.';
            errorCode = 'FUNCTION_MISSING';
        } else if (error.message.includes('fetch')) {
            errorMessage = 'Network connection error. Check your internet.';
            errorCode = 'FETCH_ERROR';
        } else {
            // Log full error details for unknown errors
            console.error('UNKNOWN ERROR DETAILS:');
            console.error('- Error name:', error.name);
            console.error('- Error code:', error.code);
            console.error('- Error cause:', error.cause);
            console.error('- Error constructor:', error.constructor.name);
            console.error('- Error keys:', Object.keys(error));
            
            errorMessage = `Unknown error: ${error.message}`;
            errorCode = `UNKNOWN_ERROR:${error.name || 'NoName'}`;
        }
        
        console.log('Error code assigned:', errorCode);
        console.log('Error message:', errorMessage);
        
        showScanResult('invalid', couponId, null, `${errorMessage} (${errorCode})`);
        addRecentScan('invalid', couponId, `Error: ${errorCode}`);
    } finally {
        hideLoadingOverlay();
    }
}

// Find coupon in Firestore using traditional syntax
async function findCouponInFirestore(couponId) {
    try {
        console.log('Searching for coupon in Firestore:', couponId);
        
        // Check if database is available
        if (!window.db) {
            throw new Error('FIREBASE_NOT_INITIALIZED: Firestore database not available');
        }
        
        console.log('Creating Firestore query...');
        
        // Query Firestore for coupon with matching couponId using traditional syntax
        const querySnapshot = await window.db.collection('coupons')
            .where('couponId', '==', couponId)
            .get();
        
        console.log('Query executed, checking results...');
        
        if (querySnapshot.empty) {
            console.log('No coupon found with ID:', couponId);
            return null;
        }
        
        console.log('Coupon found:', couponId);
        console.log('Number of documents found:', querySnapshot.docs.length);
        
        // Return first matching document
        const doc = querySnapshot.docs[0];
        return {
            ref: doc.ref,
            data: () => doc.data()
        };
        
    } catch (error) {
        console.error('=== FIRESTORE QUERY ERROR ===');
        console.error('Error object:', error);
        console.error('Error name:', error.name);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        
        // Re-throw with more context
        if (error.message.includes('FIREBASE_NOT_INITIALIZED')) {
            throw new Error('FIREBASE_NOT_INITIALIZED: Firebase database not properly initialized');
        } else if (error.code === 'permission-denied') {
            throw new Error('PERMISSION_DENIED: Access denied to Firestore database');
        } else if (error.code === 'unavailable') {
            throw new Error('FIRESTORE_UNAVAILABLE: Firestore service temporarily unavailable');
        } else if (error.code === 'failed-precondition') {
            throw new Error('FIRESTORE_PRECONDITION: Database operation precondition failed');
        } else if (error.name === 'TypeError') {
            throw new Error(`TYPE_ERROR: ${error.message}`);
        } else {
            throw new Error(`FIRESTORE_UNKNOWN: ${error.message} (Code: ${error.code || 'none'})`);
        }
    }
}

// Mark coupon as used in Firestore
async function markCouponAsUsed(couponRef, couponData) {
    try {
        await window.updateDoc(couponRef, {
            status: 'used',
            usedAt: window.serverTimestamp(),
            usedBy: 'scanner',
            redeemedAt: new Date().toISOString()
        });
        
        console.log('Coupon marked as used:', couponData.couponId);
        
    } catch (error) {
        console.error('Error marking coupon as used:', error);
        throw error;
    }
}

// Show scan result
function showScanResult(type, couponId, couponData, message) {
    const resultDiv = document.getElementById('scanResult');
    
    let iconClass, headerClass, bgClass;
    
    switch (type) {
        case 'valid':
            iconClass = 'fas fa-check-circle';
            headerClass = 'valid';
            bgClass = 'valid';
            break;
        case 'used':
            iconClass = 'fas fa-exclamation-triangle';
            headerClass = 'used';
            bgClass = 'used';
            break;
        case 'invalid':
        default:
            iconClass = 'fas fa-times-circle';
            headerClass = 'invalid';
            bgClass = 'invalid';
            break;
    }
    
    const couponDetails = couponData ? `
        <div class="result-details">
            <div class="result-item">
                <span class="label">Name:</span>
                <span class="value">${couponData.name || 'N/A'}</span>
            </div>
            <div class="result-item">
                <span class="label">Roll No:</span>
                <span class="value">${couponData.rollNo || 'N/A'}</span>
            </div>
            <div class="result-item">
                <span class="label">Phone:</span>
                <span class="value">${couponData.phone || 'N/A'}</span>
            </div>
            <div class="result-item">
                <span class="label">Payment:</span>
                <span class="value">${couponData.paymentType || 'N/A'}</span>
            </div>
            <div class="result-item">
                <span class="label">Created:</span>
                <span class="value">${formatDate(couponData.timestamp?.toDate())}</span>
            </div>
        </div>
    ` : '';
    
    resultDiv.innerHTML = `
        <div class="result-header ${headerClass}">
            <i class="${iconClass}"></i>
            <h3>${message}</h3>
            <p><strong>Coupon ID:</strong> ${couponId}</p>
        </div>
        ${couponDetails}
    `;
    
    resultDiv.className = `scan-result ${bgClass}`;
    resultDiv.style.display = 'block';
    
    // Auto hide after 10 seconds
    setTimeout(() => {
        resultDiv.style.display = 'none';
    }, 10000);
    
    // Scroll to result
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Play sound feedback
    playFeedbackSound(type);
}

// Play sound feedback for scan result
function playFeedbackSound(type) {
    // Create audio context for sound feedback
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Different frequencies for different results
    switch (type) {
        case 'valid':
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // High success tone
            break;
        case 'used':
            oscillator.frequency.setValueAtTime(400, audioContext.currentTime); // Medium warning tone
            break;
        case 'invalid':
            oscillator.frequency.setValueAtTime(200, audioContext.currentTime); // Low error tone
            break;
    }
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
}

// Add scan to recent scans
function addRecentScan(type, couponId, name) {
    const scan = {
        type: type,
        couponId: couponId,
        name: name,
        timestamp: new Date()
    };
    
    recentScans.unshift(scan);
    
    // Keep only last 10 scans
    if (recentScans.length > 10) {
        recentScans = recentScans.slice(0, 10);
    }
    
    // Save to localStorage
    localStorage.setItem('recentScans', JSON.stringify(recentScans));
    
    // Update display
    updateRecentScansDisplay();
}

// Load recent scans from localStorage
function loadRecentScans() {
    const stored = localStorage.getItem('recentScans');
    if (stored) {
        try {
            recentScans = JSON.parse(stored);
            // Convert timestamp strings back to Date objects
            recentScans.forEach(scan => {
                scan.timestamp = new Date(scan.timestamp);
            });
        } catch (error) {
            console.error('Error loading recent scans:', error);
            recentScans = [];
        }
    }
    updateRecentScansDisplay();
}

// Update recent scans display
function updateRecentScansDisplay() {
    const container = document.getElementById('recentScansList');
    
    if (recentScans.length === 0) {
        container.innerHTML = `
            <div class="no-recent-scans">
                <i class="fas fa-clock"></i>
                <p>No recent scans</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = recentScans.map(scan => `
        <div class="recent-scan-item ${scan.type}">
            <div class="scan-time">${formatTime(scan.timestamp)}</div>
            <div class="scan-info">
                <strong>${scan.couponId}</strong> - ${scan.name}
                <span class="scan-status ${scan.type}">${scan.type.toUpperCase()}</span>
            </div>
        </div>
    `).join('');
}

// Clear recent scans
function clearRecentScans() {
    if (confirm('Clear all recent scans?')) {
        recentScans = [];
        localStorage.removeItem('recentScans');
        updateRecentScansDisplay();
    }
}

// Format date for display
function formatDate(date) {
    if (!date) return 'N/A';
    return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

// Format time for recent scans
function formatTime(date) {
    return new Intl.DateTimeFormat('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    }).format(date);
}

// Show loading overlay
function showLoadingOverlay() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

// Hide loading overlay
function hideLoadingOverlay() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

// Show camera help
function showCameraHelp() {
    alert(`Camera Permission Help:

1. Make sure your browser allows camera access
2. Check if camera is not being used by another app
3. Try refreshing the page and clicking "Allow" when prompted
4. For mobile: ensure you're using HTTPS (required for camera access)
5. Try switching between cameras if available

If problems persist, use the manual coupon ID input below the scanner.`);
}

// Clean up on page unload
window.addEventListener('beforeunload', function() {
    if (html5QrCode) {
        html5QrCode.stop().catch(console.error);
    }
});

// Handle visibility change (pause scanner when tab is hidden)
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        // Page is hidden, could pause scanner to save resources
    } else {
        // Page is visible again
    }
});

// Debug function - can be called from console (development only)
window.debugValidation = async function(testCouponId = 'CF2024TEST123') {
    // Security check: Only enable in development environment
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.warn('Debug functions disabled in production');
        return;
    }
    
    console.log('=== DEBUG VALIDATION TEST ===');
    console.log('Testing with coupon ID:', testCouponId);
    console.log('Environment:', window.location.hostname);
    
    try {
        await validateCoupon(testCouponId);
    } catch (error) {
        console.error('Debug validation failed:', error);
    }
};

// Debug Firebase connection - can be called from console (development only)
window.debugFirebase = function() {
    // Security check: Only enable in development environment
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.warn('Debug functions disabled in production');
        return;
    }
    
    console.log('=== FIREBASE DEBUG INFO ===');
    console.log('Environment:', window.location.hostname);
    console.log('Available window properties:');
    console.log('- db:', !!window.db, typeof window.db);
    console.log('- collection:', !!window.collection, typeof window.collection);
    console.log('- query:', !!window.query, typeof window.query);
    console.log('- where:', !!window.where, typeof window.where);
    console.log('- getDocs:', !!window.getDocs, typeof window.getDocs);
    console.log('- updateDoc:', !!window.updateDoc, typeof window.updateDoc);
    console.log('- serverTimestamp:', !!window.serverTimestamp, typeof window.serverTimestamp);
    
    if (window.db) {
        console.log('Database app:', window.db.app);
        console.log('Database type:', window.db.type);
        
        // Test basic Firebase operations
        try {
            const testCol = window.collection(window.db, 'test');
            console.log('✅ Collection creation test passed');
        } catch (err) {
            console.error('❌ Collection creation test failed:', err);
        }
    }
    
    console.log('=== END DEBUG INFO ===');
};

// Enhanced error test function (development only)
window.testFirebaseConnection = async function() {
    // Security check: Only enable in development environment
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        console.warn('Debug functions disabled in production');
        return;
    }
    
    console.log('=== FIREBASE CONNECTION TEST ===');
    
    try {
        console.log('1. Testing collection access...');
        const testCollection = window.collection(window.db, 'coupons');
        console.log('✅ Collection access successful');
        
        console.log('2. Testing query construction...');
        const testQuery = window.query(testCollection, window.where('couponId', '==', 'TEST'));
        console.log('✅ Query construction successful');
        
        console.log('3. Testing query execution...');
        const snapshot = await window.getDocs(testQuery);
        console.log('✅ Query execution successful');
        console.log('Query result size:', snapshot.size);
        
        console.log('🎉 All Firebase tests passed!');
        
    } catch (error) {
        console.error('❌ Firebase test failed:');
        console.error('Error name:', error.name);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Full error:', error);
    }
};