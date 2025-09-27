// Admin Dashboard JavaScript
// Handle admin dashboard functionality

// Global variables
let allCoupons = [];
let filteredCoupons = [];
let allTransactions = [];
let filteredTransactions = [];
let currentUser = null;
let html5QrCode = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAuthState();
    setupTabs();
    setupFilters();
    setupIssueCouponForm();
});

// Check authentication state
function checkAuthState() {
    console.log('Checking auth state in dashboard...');
    
    firebase.auth().onAuthStateChanged((user) => {
        console.log('Auth state changed:', user ? user.email : 'No user');
        
        if (user) {
            console.log('User found:', user.email);
            console.log('Checking if authorized admin...');
            
            if (isAuthorizedAdmin(user.email)) {
                console.log('User is authorized admin');
                currentUser = user;
                document.getElementById('adminEmail').textContent = user.email;
                loadDashboardData();
            } else {
                console.log('User is NOT authorized admin');
                console.log('User email:', user.email);
                console.log('Authorized admins:', getAuthorizedAdmins());
                alert(`Access denied. Email ${user.email} is not in the authorized admin list.`);
                logout();
            }
        } else {
            console.log('No authenticated user, redirecting to login');
            window.location.href = 'admin-login.html';
        }
    });
}

// Get authorized admins list (for debugging)
function getAuthorizedAdmins() {
    return [
        'purandeswarreddykaipa@gmail.com',  // Your admin email
        'admin2@college-fest-547a7.com',
        'admin3@college-fest-547a7.com',
        'admin4@college-fest-547a7.com',
        'admin5@college-fest-547a7.com'
    ];
}

// Check if user is authorized admin
function isAuthorizedAdmin(email) {
    const authorizedAdmins = getAuthorizedAdmins();
    const isAuthorized = authorizedAdmins.includes(email.toLowerCase());
    console.log(`Checking authorization for ${email}: ${isAuthorized}`);
    return isAuthorized;
}

// Logout function
function logout() {
    firebase.auth().signOut().then(() => {
        window.location.href = 'admin-login.html';
    }).catch((error) => {
        console.error('Logout error:', error);
    });
}

// Load dashboard data
async function loadDashboardData() {
    try {
        await loadCoupons();
        await loadTransactions();
        updateStats();
        displayCoupons();
        displayTransactions();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        alert('Error loading data. Please refresh the page.');
    }
}

// Load all coupons from Firebase
async function loadCoupons() {
    try {
        // Use traditional Firebase syntax
        const couponsRef = firebase.firestore().collection('coupons');
        const querySnapshot = await couponsRef.orderBy('timestamp', 'desc').get();
        
        allCoupons = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            allCoupons.push({
                id: doc.id,
                ...data,
                timestamp: data.timestamp?.toDate() || new Date()
            });
        });
        
        filteredCoupons = [...allCoupons];
        
    } catch (error) {
        console.error('Error loading coupons:', error);
        throw error;
    }
}

// Update dashboard statistics
function updateStats() {
    const totalCoupons = allCoupons.length;
    const usedCoupons = allCoupons.filter(c => c.status === 'used').length;
    const unusedCoupons = totalCoupons - usedCoupons;
    const totalRevenue = totalCoupons * 50; // Assuming ₹50 per coupon
    
    document.getElementById('totalCoupons').textContent = totalCoupons;
    document.getElementById('usedCoupons').textContent = usedCoupons;
    document.getElementById('unusedCoupons').textContent = unusedCoupons;
    document.getElementById('totalRevenue').textContent = `₹${totalRevenue}`;
}

// Display coupons in table
function displayCoupons() {
    const tbody = document.getElementById('couponsTableBody');
    const noCoupons = document.getElementById('noCoupons');
    
    if (filteredCoupons.length === 0) {
        tbody.innerHTML = '';
        noCoupons.style.display = 'block';
        return;
    }
    
    noCoupons.style.display = 'none';
    
    tbody.innerHTML = filteredCoupons.map(coupon => `
        <tr>
            <td><strong>${coupon.couponId}</strong></td>
            <td>${coupon.name}</td>
            <td>${coupon.rollNo}</td>
            <td>${coupon.phone}</td>
            <td>
                <span class="badge ${coupon.paymentType.toLowerCase()}">${coupon.paymentType}</span>
            </td>
            <td>
                <span class="status-${coupon.status}">${coupon.status.toUpperCase()}</span>
            </td>
            <td>${formatDate(coupon.timestamp)}</td>
            <td>
                ${coupon.status === 'unused' ? 
                    `<button onclick="markAsUsed('${coupon.couponId}')" class="action-btn">Mark Used</button>` :
                    '<span class="text-muted">Used</span>'
                }
            </td>
        </tr>
    `).join('');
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

// Mark coupon as used
async function markAsUsed(couponId) {
    if (!confirm(`Mark coupon ${couponId} as used?`)) {
        return;
    }
    
    try {
        // Find the coupon in Firebase
        const couponIndex = allCoupons.findIndex(c => c.couponId === couponId);
        if (couponIndex === -1) {
            alert('Coupon not found!');
            return;
        }
        
        const coupon = allCoupons[couponIndex];
        
        // Update in Firebase using traditional syntax
        await firebase.firestore().collection('coupons').doc(coupon.id).update({
            status: 'used',
            usedAt: firebase.firestore.FieldValue.serverTimestamp(),
            usedBy: currentUser.email
        });
        
        // Update local data
        allCoupons[couponIndex].status = 'used';
        allCoupons[couponIndex].usedAt = new Date();
        allCoupons[couponIndex].usedBy = currentUser.email;
        
        // Refresh display
        applyFilters();
        updateStats();
        
        alert(`Coupon ${couponId} marked as used successfully!`);
        
    } catch (error) {
        console.error('Error marking coupon as used:', error);
        alert('Error updating coupon. Please try again.');
    }
}

// Setup tabs functionality
function setupTabs() {
    // Tab switching is handled by showTab function
}

// Show specific tab
function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected tab content
    document.getElementById(tabName + 'Tab').classList.add('active');
    
    // Add active class to clicked tab
    event.target.classList.add('active');
    
    // Initialize scanner if scanner tab is selected
    if (tabName === 'scanner') {
        initializeScanner();
    } else if (tabName === 'verification') {
        // Load verification data when verification tab is selected
        loadVerificationData();
    } else if (html5QrCode) {
        // Stop scanner if switching away from scanner tab
        stopScanner();
    }
}

// Setup filters
function setupFilters() {
    // Filter event listeners are set up in HTML onchange attributes
}

// Apply filters
function applyFilters() {
    const paymentFilter = document.getElementById('paymentFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    filteredCoupons = allCoupons.filter(coupon => {
        // Payment type filter
        if (paymentFilter && coupon.paymentType !== paymentFilter) {
            return false;
        }
        
        // Status filter
        if (statusFilter && coupon.status !== statusFilter) {
            return false;
        }
        
        // Date filter
        if (dateFilter) {
            const couponDate = coupon.timestamp.toISOString().split('T')[0];
            if (couponDate !== dateFilter) {
                return false;
            }
        }
        
        // Search filter
        if (searchTerm) {
            const searchableText = `${coupon.name} ${coupon.rollNo} ${coupon.couponId} ${coupon.phone}`.toLowerCase();
            if (!searchableText.includes(searchTerm)) {
                return false;
            }
        }
        
        return true;
    });
    
    displayCoupons();
}

// Clear all filters
function clearFilters() {
    document.getElementById('paymentFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('dateFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    filteredCoupons = [...allCoupons];
    displayCoupons();
}

// Setup issue coupon form
function setupIssueCouponForm() {
    const form = document.getElementById('issueCouponForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await issueCoupon();
    });
}

// Issue manual coupon
async function issueCoupon() {
    const name = document.getElementById('issueName').value.trim();
    const rollNo = document.getElementById('issueRollNo').value.trim();
    const phone = document.getElementById('issuePhone').value.trim();
    const amount = document.getElementById('issueAmount').value;
    
    if (!name || !rollNo || !phone || !amount) {
        alert('Please fill in all fields.');
        return;
    }
    
    // Generate coupon ID
    const couponId = generateCouponId();
    
    const couponData = {
        couponId: couponId,
        name: name,
        rollNo: rollNo,
        phone: phone,
        paymentType: 'Handcash',
        status: 'unused',
        amount: parseInt(amount),
        createdBy: currentUser.email,
        issuedManually: true
    };
    
    try {
        // Save to Firebase using traditional syntax
        const docRef = await firebase.firestore().collection('coupons').add({
            ...couponData,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Add to local array
        allCoupons.unshift({
            id: docRef.id,
            ...couponData,
            timestamp: new Date()
        });
        
        // Show success result
        showIssueResult(couponData);
        
        // Generate QR code
        generateIssueQRCode(couponId);
        
        // Reset form
        document.getElementById('issueCouponForm').reset();
        document.getElementById('issueAmount').value = '50';
        
        // Update displays
        applyFilters();
        updateStats();
        
    } catch (error) {
        console.error('Error issuing coupon:', error);
        alert('Error issuing coupon. Please try again.');
    }
}

// Generate coupon ID
function generateCouponId() {
    const prefix = 'CF2024';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}${timestamp}${random}`;
}

// Show issue result
function showIssueResult(couponData) {
    document.getElementById('issuedCouponId').textContent = couponData.couponId;
    document.getElementById('issuedStudentName').textContent = couponData.name;
    document.getElementById('issuedAmount').textContent = `₹${couponData.amount}`;
    
    document.getElementById('issueResult').style.display = 'block';
}

// Generate QR code for issued coupon
function generateIssueQRCode(couponId) {
    const qrContainer = document.getElementById('issuedQRCode');
    qrContainer.innerHTML = '';
    
    try {
        const qr = new QRious({
            element: document.createElement('canvas'),
            value: couponId,
            size: 150,
            level: 'M',
            foreground: '#333',
            background: '#fff'
        });
        
        qrContainer.appendChild(qr.element);
        
    } catch (error) {
        console.error('Error generating QR code:', error);
        qrContainer.innerHTML = '<p>Error generating QR code</p>';
    }
}

// Print coupon
function printCoupon() {
    const printWindow = window.open('', '', 'height=600,width=800');
    const couponId = document.getElementById('issuedCouponId').textContent;
    const studentName = document.getElementById('issuedStudentName').textContent;
    const amount = document.getElementById('issuedAmount').textContent;
    const qrCode = document.querySelector('#issuedQRCode canvas');
    
    printWindow.document.write(`
        <html>
        <head>
            <title>Coupon - ${couponId}</title>
            <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
                .coupon { border: 2px dashed #333; padding: 20px; margin: 20px auto; max-width: 400px; }
                .qr-code { margin: 20px 0; }
            </style>
        </head>
        <body>
            <div class="coupon">
                <h2>College Fest Digital Coupon</h2>
                <p><strong>Coupon ID:</strong> ${couponId}</p>
                <p><strong>Student:</strong> ${studentName}</p>
                <p><strong>Amount:</strong> ${amount}</p>
                <div class="qr-code">
                    ${qrCode ? qrCode.outerHTML : '<p>QR Code not available</p>'}
                </div>
                <p><small>Show this QR code at the stall to redeem</small></p>
            </div>
        </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

// Initialize scanner in dashboard
function initializeScanner() {
    if (html5QrCode) {
        return; // Already initialized
    }
    
    html5QrCode = new Html5Qrcode("qr-reader");
}

// Start scanner
async function startScanner() {
    if (!html5QrCode) {
        initializeScanner();
    }
    
    try {
        await html5QrCode.start(
            { facingMode: "environment" },
            {
                fps: 10,
                qrbox: { width: 250, height: 250 }
            },
            onScanSuccess,
            onScanFailure
        );
        
        document.getElementById('startScanBtn').style.display = 'none';
        document.getElementById('stopScanBtn').style.display = 'inline-block';
        
    } catch (error) {
        console.error('Error starting scanner:', error);
        alert('Error starting camera. Please ensure camera permissions are granted.');
    }
}

// Stop scanner
async function stopScanner() {
    if (html5QrCode) {
        try {
            await html5QrCode.stop();
            document.getElementById('startScanBtn').style.display = 'inline-block';
            document.getElementById('stopScanBtn').style.display = 'none';
        } catch (error) {
            console.error('Error stopping scanner:', error);
        }
    }
}

// Handle successful scan
function onScanSuccess(decodedText) {
    console.log('Scanned:', decodedText);
    validateCoupon(decodedText);
}

// Handle scan failure (no QR code detected)
function onScanFailure(error) {
    // Do nothing, this is called continuously when no QR code is detected
}

// Validate scanned coupon
async function validateCoupon(couponId) {
    await validateManualCoupon(couponId);
}

// Validate manual coupon entry
async function validateManualCoupon(couponIdInput = null) {
    const couponId = couponIdInput || document.getElementById('manualCouponId').value.trim();
    
    if (!couponId) {
        alert('Please enter a coupon ID');
        return;
    }
    
    // Clear manual input
    if (!couponIdInput) {
        document.getElementById('manualCouponId').value = '';
    }
    
    try {
        // Find coupon in local data first
        const coupon = allCoupons.find(c => c.couponId === couponId);
        
        if (!coupon) {
            showScanResult('invalid', couponId, null, 'Coupon not found');
            return;
        }
        
        if (coupon.status === 'used') {
            showScanResult('used', couponId, coupon, 'Coupon already redeemed');
            return;
        }
        
        // Mark as used
        await markAsUsed(couponId);
        showScanResult('valid', couponId, coupon, 'Coupon validated successfully');
        
    } catch (error) {
        console.error('Error validating coupon:', error);
        showScanResult('invalid', couponId, null, 'Error validating coupon');
    }
}

// Show scan result
function showScanResult(type, couponId, coupon, message) {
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
    
    const couponDetails = coupon ? `
        <div class="result-details">
            <div class="result-item">
                <span class="label">Name:</span>
                <span class="value">${coupon.name}</span>
            </div>
            <div class="result-item">
                <span class="label">Roll No:</span>
                <span class="value">${coupon.rollNo}</span>
            </div>
            <div class="result-item">
                <span class="label">Payment:</span>
                <span class="value">${coupon.paymentType}</span>
            </div>
        </div>
    ` : '';
    
    resultDiv.innerHTML = `
        <div class="result-header ${headerClass}">
            <i class="${iconClass}"></i>
            <h3>${message}</h3>
            <p>Coupon ID: ${couponId}</p>
        </div>
        ${couponDetails}
    `;
    
    resultDiv.className = `scan-result ${bgClass}`;
    resultDiv.style.display = 'block';
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        resultDiv.style.display = 'none';
    }, 5000);
}

// =================== VERIFICATION MODULE ===================

// Load all pending transactions from Firebase
async function loadTransactions() {
    try {
        console.log('Loading pending transactions for admin review...');
        
        // Load from pending_coupons collection (new architecture)
        const pendingRef = firebase.firestore().collection('pending_coupons');
        const pendingSnapshot = await pendingRef.orderBy('timestamp', 'desc').get();
        
        allTransactions = [];
        pendingSnapshot.forEach((doc) => {
            const data = doc.data();
            const transaction = {
                id: doc.id,
                ...data,
                timestamp: data.timestamp?.toDate() || new Date(),
                submittedForReview: data.submittedForReview?.toDate() || new Date(),
                verificationStatus: data.approvalStatus || 'pending',
                source: 'pending_collection'
            };
            allTransactions.push(transaction);
        });
        
        console.log(`Loaded ${allTransactions.length} pending transactions`);
        filteredTransactions = [...allTransactions];
        
    } catch (error) {
        console.error('Error loading pending transactions:', error);
        throw error;
    }
}

// Load verification data when tab is selected
async function loadVerificationData() {
    const loadingDiv = document.getElementById('verificationLoading');
    
    try {
        loadingDiv.style.display = 'block';
        await loadTransactions();
        applyVerificationFilters();
    } catch (error) {
        console.error('Error loading verification data:', error);
        alert('Error loading verification data. Please try again.');
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Display transactions in verification table
function displayTransactions() {
    const tbody = document.getElementById('verificationTableBody');
    const noTransactions = document.getElementById('noTransactions');
    
    if (filteredTransactions.length === 0) {
        tbody.innerHTML = '';
        noTransactions.style.display = 'block';
        return;
    }
    
    noTransactions.style.display = 'none';
    
    tbody.innerHTML = filteredTransactions.map(transaction => {
        const transactionId = transaction.transactionId || transaction.couponId;
        const statusClass = getStatusClass(transaction.verificationStatus);
        const actionButtons = getActionButtons(transaction);
        const submissionTime = transaction.submittedForReview || transaction.timestamp;
        
        return `
            <tr>
                <td><strong>${transactionId}</strong></td>
                <td>${transaction.name}</td>
                <td>${transaction.rollNo}</td>
                <td>${transaction.phone}</td>
                <td>
                    <span class="badge ${transaction.paymentType.toLowerCase()}">${transaction.paymentType}</span>
                </td>
                <td>₹${transaction.totalAmount || (transaction.amount || 50)}</td>
                <td>${formatDate(submissionTime)}</td>
                <td>
                    <span class="verification-status ${statusClass}">${transaction.verificationStatus.toUpperCase()}</span>
                </td>
                <td class="action-buttons">
                    ${actionButtons}
                </td>
            </tr>
        `;
    }).join('');
}

// Get status class for styling
function getStatusClass(status) {
    switch (status) {
        case 'approved': return 'status-approved';
        case 'rejected': return 'status-rejected';
        case 'pending': return 'status-pending';
        default: return 'status-pending';
    }
}

// Get action buttons based on transaction status (updated for pending approval workflow)
function getActionButtons(transaction) {
    // For pending approval system, only pending transactions should have action buttons
    if (transaction.verificationStatus === 'pending') {
        return `
            <button onclick="approveTransaction('${transaction.id}')" class="action-btn approve-btn" title="Approve and move to main database">
                <i class="fas fa-check"></i> Approve
            </button>
            <button onclick="rejectTransaction('${transaction.id}')" class="action-btn reject-btn" title="Reject and delete permanently">
                <i class="fas fa-times"></i> Reject
            </button>
        `;
    } else {
        // For this new system, approved/rejected items are not shown here
        // Approved items are in main collection, rejected items are deleted
        return '<span class="text-muted">Processed</span>';
    }
}

// Apply verification filters (updated for pending-only system)
function applyVerificationFilters() {
    const statusFilter = document.getElementById('verificationStatusFilter').value;
    const paymentFilter = document.getElementById('verificationPaymentFilter').value;
    const dateFilter = document.getElementById('verificationDateFilter').value;
    
    filteredTransactions = allTransactions.filter(transaction => {
        // In the new system, we only show pending transactions
        // Status filter (for now only 'pending' makes sense, but keep for future)
        if (statusFilter && statusFilter !== 'pending') {
            return false; // Only pending transactions are available in this collection
        }
        
        // Payment type filter
        if (paymentFilter && transaction.paymentType !== paymentFilter) {
            return false;
        }
        
        // Date filter (use submission date)
        if (dateFilter) {
            const submissionDate = transaction.submittedForReview || transaction.timestamp;
            const transactionDate = submissionDate.toISOString().split('T')[0];
            if (transactionDate !== dateFilter) {
                return false;
            }
        }
        
        return true;
    });
    
    displayTransactions();
}

// Refresh verification data
async function refreshVerificationData() {
    await loadVerificationData();
    alert('Verification data refreshed successfully!');
}

// Approve transaction - Move from pending to main collection
async function approveTransaction(transactionId) {
    if (!confirm('Are you sure you want to approve this transaction? This will move the coupon to the main database.')) {
        return;
    }
    
    try {
        console.log('Approving transaction:', transactionId);
        
        // Find the pending transaction
        const pendingTransaction = allTransactions.find(t => t.id === transactionId);
        if (!pendingTransaction) {
            alert('Transaction not found!');
            return;
        }
        
        // Prepare approved coupon data for main collection
        const approvedCouponData = {
            couponId: pendingTransaction.couponId,
            name: pendingTransaction.name,
            rollNo: pendingTransaction.rollNo,
            phone: pendingTransaction.phone,
            paymentType: pendingTransaction.paymentType,
            transactionId: pendingTransaction.transactionId,
            amount: pendingTransaction.amount || 50,
            totalAmount: pendingTransaction.totalAmount,
            couponCount: pendingTransaction.couponCount,
            status: 'unused',
            paymentStatus: 'confirmed',
            createdBy: pendingTransaction.createdBy || 'student',
            approvedBy: currentUser.email,
            approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
            originalSubmissionTime: pendingTransaction.timestamp,
            verificationStatus: 'approved',
            adminApproved: true
        };
        
        // Step 1: Add to main coupons collection
        console.log('Adding approved coupon to main collection...');
        await firebase.firestore().collection('coupons').add({
            ...approvedCouponData,
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        // Step 2: Remove from pending collection
        console.log('Removing from pending collection...');
        await firebase.firestore().collection('pending_coupons').doc(transactionId).delete();
        
        // Step 3: Update local data
        const transactionIndex = allTransactions.findIndex(t => t.id === transactionId);
        if (transactionIndex !== -1) {
            allTransactions.splice(transactionIndex, 1); // Remove from pending list
        }
        
        // Step 4: Refresh displays
        applyVerificationFilters();
        await loadCoupons(); // Refresh main coupons list
        updateStats();
        
        alert(`Transaction approved successfully! Coupon ${pendingTransaction.couponId} is now active in the main database.`);
        
    } catch (error) {
        console.error('Error approving transaction:', error);
        alert('Error approving transaction. Please try again.');
    }
}

// Reject transaction - Delete from pending collection (not stored in main DB)
async function rejectTransaction(transactionId) {
    const reason = prompt('Please enter a reason for rejection (optional):');
    
    if (!confirm('Are you sure you want to reject this transaction? This will permanently delete it and it will NOT be stored in the main database.')) {
        return;
    }
    
    try {
        console.log('Rejecting transaction:', transactionId);
        
        // Find the pending transaction
        const pendingTransaction = allTransactions.find(t => t.id === transactionId);
        if (!pendingTransaction) {
            alert('Transaction not found!');
            return;
        }
        
        // Optional: Save rejection log for audit purposes (but not the coupon data)
        if (reason && reason.trim()) {
            console.log('Logging rejection reason for audit...');
            await firebase.firestore().collection('rejection_logs').add({
                originalTransactionId: transactionId,
                couponId: pendingTransaction.couponId,
                studentName: pendingTransaction.name,
                rollNo: pendingTransaction.rollNo,
                rejectedBy: currentUser.email,
                rejectedAt: firebase.firestore.FieldValue.serverTimestamp(),
                rejectionReason: reason.trim(),
                originalSubmissionTime: pendingTransaction.timestamp
            });
        }
        
        // Step 1: Delete from pending collection (coupon data NOT stored in main DB)
        console.log('Deleting rejected transaction from pending collection...');
        await firebase.firestore().collection('pending_coupons').doc(transactionId).delete();
        
        // Step 2: Update local data
        const transactionIndex = allTransactions.findIndex(t => t.id === transactionId);
        if (transactionIndex !== -1) {
            allTransactions.splice(transactionIndex, 1); // Remove from pending list
        }
        
        // Step 3: Refresh display
        applyVerificationFilters();
        
        alert(`Transaction rejected and deleted. Coupon ${pendingTransaction.couponId} was NOT stored in the main database.`);
        
    } catch (error) {
        console.error('Error rejecting transaction:', error);
        alert('Error rejecting transaction. Please try again.');
    }
}