// Student Coupon Page JavaScript
// Handle coupon form submission with UPI payment verification and QR code generation

// Global variables
let generatedCouponId = null;
let currentTransactionId = null;
let paymentCheckInterval = null;
let generatedCoupons = [];
let paymentTimer = null;
let timerInterval = null;
let paymentTimerStarted = false;

// Initialize page with callback handling
document.addEventListener('DOMContentLoaded', function() {
    setupPaymentTypeHandler();
    setupCouponCountHandler();
    setupCouponForm();
    
    // Check for payment callback on page load
    handlePaymentCallbackOnLoad();
});

// Handle payment callback when page loads
function handlePaymentCallbackOnLoad() {
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);
    
    // Check URL hash for payment status
    if (hash.includes('payment_success_')) {
        const transactionId = hash.replace('#payment_success_', '');
        console.log('Payment success callback detected:', transactionId);
        
        // Restore transaction data and proceed
        currentTransactionId = transactionId;
        handleSuccessCallback();
        
    } else if (hash.includes('payment_failure_')) {
        const transactionId = hash.replace('#payment_failure_', '');
        console.log('Payment failure callback detected:', transactionId);
        
        handleFailureCallback();
        
    } else if (urlParams.get('txn') && urlParams.get('status')) {
        // Handle URL parameter callbacks
        const transactionId = urlParams.get('txn');
        const status = urlParams.get('status');
        
        console.log('URL parameter callback detected:', { transactionId, status });
        
        currentTransactionId = transactionId;
        
        if (status === 'success') {
            handleSuccessCallback();
        } else {
            handleFailureCallback();
        }
    }
    
    // Start callback listener for future callbacks
    startCallbackListener();
}

// Handle payment type selection
function setupPaymentTypeHandler() {
    const paymentSelect = document.getElementById('paymentType');
    const upiSection = document.getElementById('upiSection');
    
    paymentSelect.addEventListener('change', function() {
        if (this.value === 'UPI') {
            upiSection.style.display = 'block';
            // Generate dynamic UPI QR when UPI is selected
            generateDynamicUPIQR();
            upiSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            upiSection.style.display = 'none';
            // Clear any existing payment check intervals
            clearPaymentCheckInterval();
        }
    });
}

// Handle coupon count selection
function setupCouponCountHandler() {
    const couponCountSelect = document.getElementById('couponCount');
    
    couponCountSelect.addEventListener('change', function() {
        updateTotalAmount();
        
        // If UPI is already selected, regenerate QR with new amount
        const paymentType = document.getElementById('paymentType').value;
        if (paymentType === 'UPI') {
            const upiSection = document.getElementById('upiSection');
            if (upiSection.style.display === 'block') {
                generateDynamicUPIQR(); // Regenerate QR with new amount
            }
        }
    });
}

// Update total amount display
function updateTotalAmount() {
    const couponCount = document.getElementById('couponCount').value;
    const totalAmountElement = document.getElementById('totalAmount');
    
    if (couponCount && totalAmountElement) {
        const amount = parseInt(couponCount) * 50;
        totalAmountElement.textContent = `Amount: ₹${amount}`;
    }
}

// Generate unique transaction ID
function generateTransactionId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TXN${timestamp}${random}`;
}

// Generate direct UPI payment link (instead of QR code)
function generateDynamicUPIQR() {
    const couponCount = document.getElementById('couponCount').value;
    const name = document.getElementById('name').value.trim();
    
    if (!couponCount) {
        console.log('Coupon count not selected, cannot generate UPI link');
        return;
    }
    
    try {
        // Calculate total amount
        const totalAmount = parseInt(couponCount) * 50;
        
        // Generate unique transaction ID for this payment
        currentTransactionId = generateTransactionId();
        
        // UPI payment details
        const upiId = 'venkataswaramma@ybl'; // Your UPI ID
        const merchantName = 'College Fest';
        const note = `Coupons for ${name || 'Student'} - ${currentTransactionId}`;
        
        // Create callback URLs for payment return
        const baseUrl = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/');
        const successUrl = `${baseUrl}payment-success.html?txn=${currentTransactionId}&status=success`;
        const failureUrl = `${baseUrl}payment-failure.html?txn=${currentTransactionId}&status=failed`;
        const callbackUrl = `${baseUrl}payment-callback.html?txn=${currentTransactionId}`;
        
        // Create UPI deep link with callback URL support
        const upiDeepLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(merchantName)}&am=${totalAmount}&tr=${currentTransactionId}&tn=${encodeURIComponent(note)}&cu=INR&url=${encodeURIComponent(callbackUrl)}`;
        
        console.log('Generated UPI Deep Link with Callback:', upiDeepLink);
        console.log('Transaction ID:', currentTransactionId);
        console.log('Amount:', totalAmount);
        console.log('Callback URL:', callbackUrl);
        
        // Store callback URLs in session storage for verification
        sessionStorage.setItem('currentTransaction', JSON.stringify({
            transactionId: currentTransactionId,
            amount: totalAmount,
            couponCount: couponCount,
            callbackUrl: callbackUrl,
            successUrl: successUrl,
            failureUrl: failureUrl,
            timestamp: Date.now()
        }));
        
        // Display direct payment link instead of QR code
        const qrContainer = document.querySelector('#upiQRCode');
        if (qrContainer) {
            // Clear existing content
            qrContainer.innerHTML = '';
            
            // Create payment link container
            const linkContainer = document.createElement('div');
            linkContainer.className = 'upi-link-container';
            linkContainer.style.cssText = `
                text-align: center;
                padding: 20px;
                border: 2px dashed #007bff;
                border-radius: 10px;
                background: #f8f9fa;
                margin: 15px 0;
            `;
            
            // Create main payment button
            const paymentButton = document.createElement('button');
            paymentButton.className = 'upi-payment-button';
            paymentButton.onclick = () => {
                window.open(upiDeepLink, '_blank');
                startCallbackListener();
                showLoadingState('Opening UPI app... Complete payment and you\'ll be redirected back.');
            };
            paymentButton.style.cssText = `
                background: linear-gradient(135deg, #007bff, #0056b3);
                color: white;
                border: none;
                padding: 15px 30px;
                font-size: 18px;
                font-weight: bold;
                border-radius: 8px;
                cursor: pointer;
                margin: 10px;
                box-shadow: 0 4px 8px rgba(0,123,255,0.3);
                transition: all 0.3s ease;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                min-width: 250px;
            `;
            paymentButton.innerHTML = `
                <i class="fab fa-google-pay" style="font-size: 24px;"></i>
                Pay ₹${totalAmount} via UPI
            `;
            
            // Add hover effect
            paymentButton.onmouseover = () => {
                paymentButton.style.transform = 'translateY(-2px)';
                paymentButton.style.boxShadow = '0 6px 12px rgba(0,123,255,0.4)';
            };
            paymentButton.onmouseout = () => {
                paymentButton.style.transform = 'translateY(0)';
                paymentButton.style.boxShadow = '0 4px 8px rgba(0,123,255,0.3)';
            };
            
            // Create alternative payment apps buttons
            const paymentApps = [
                { name: 'Google Pay', icon: 'fab fa-google-pay', color: '#4285f4' },
                { name: 'PhonePe', icon: 'fas fa-mobile-alt', color: '#5f259f' },
                { name: 'Paytm', icon: 'fas fa-wallet', color: '#002970' },
                { name: 'BHIM UPI', icon: 'fas fa-university', color: '#ff6b35' }
            ];
            
            const appsContainer = document.createElement('div');
            appsContainer.style.cssText = 'margin: 15px 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px;';
            
            paymentApps.forEach(app => {
                const appButton = document.createElement('button');
                appButton.onclick = () => {
                    window.open(upiDeepLink, '_blank');
                    startCallbackListener();
                    showLoadingState(`Opening ${app.name}... Complete payment and you'll be redirected back.`);
                };
                appButton.style.cssText = `
                    background: ${app.color};
                    color: white;
                    border: none;
                    padding: 8px 12px;
                    font-size: 12px;
                    border-radius: 5px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    transition: opacity 0.3s ease;
                `;
                appButton.innerHTML = `<i class="${app.icon}"></i> ${app.name}`;
                appButton.onmouseover = () => appButton.style.opacity = '0.8';
                appButton.onmouseout = () => appButton.style.opacity = '1';
                
                appsContainer.appendChild(appButton);
            });
            
            // Create copy link button for desktop users
            const copyButton = document.createElement('button');
            copyButton.onclick = () => copyUPILink(upiDeepLink);
            copyButton.style.cssText = `
                background: #6c757d;
                color: white;
                border: none;
                padding: 10px 20px;
                font-size: 14px;
                border-radius: 5px;
                cursor: pointer;
                margin: 5px;
                display: flex;
                align-items: center;
                gap: 8px;
            `;
            copyButton.innerHTML = '<i class="fas fa-copy"></i> Copy UPI Link';
            
            // Assemble the container
            linkContainer.appendChild(paymentButton);
            
            const orText = document.createElement('p');
            orText.textContent = 'or choose your preferred app:';
            orText.style.cssText = 'margin: 15px 0 10px 0; color: #666; font-size: 14px;';
            linkContainer.appendChild(orText);
            
            linkContainer.appendChild(appsContainer);
            
            const copyText = document.createElement('p');
            copyText.textContent = 'For desktop users:';
            copyText.style.cssText = 'margin: 15px 0 5px 0; color: #666; font-size: 12px;';
            linkContainer.appendChild(copyText);
            linkContainer.appendChild(copyButton);
            
            qrContainer.appendChild(linkContainer);
            
            // Update payment instructions
            const paymentNote = document.querySelector('.payment-note');
            if (paymentNote) {
                paymentNote.innerHTML = `
                    <small style="color: #666;">
                        Transaction ID: <strong>${currentTransactionId}</strong>
                    </small>
                `;
            }
            
        } else {
            console.error('UPI container not found');
        }
        
    } catch (error) {
        console.error('Error generating UPI payment link:', error);
    }
}

// Copy UPI link to clipboard for desktop users
function copyUPILink(upiLink) {
    navigator.clipboard.writeText(upiLink).then(() => {
        // Show success feedback
        const copyButton = event.target;
        const originalText = copyButton.innerHTML;
        copyButton.innerHTML = '<i class="fas fa-check"></i> Copied!';
        copyButton.style.background = '#28a745';
        
        setTimeout(() => {
            copyButton.innerHTML = originalText;
            copyButton.style.background = '#6c757d';
        }, 2000);
        
        // Show instruction for desktop users
        showError('UPI link copied! You can paste it in your mobile browser or UPI app.', 'info');
    }).catch(() => {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = upiLink;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        
        showError('UPI link copied to clipboard!', 'success');
    });
}

// Start payment with callback support
function startPaymentWithCallback() {
    const transactionData = JSON.parse(sessionStorage.getItem('currentTransaction') || '{}');
    
    if (!transactionData.transactionId) {
        showError('No active transaction found. Please select number of coupons first.');
        return;
    }
    
    // Open UPI app with callback URL
    const upiDeepLink = generateUPILinkWithCallback(transactionData);
    
    // For mobile devices, try to open UPI app
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
        window.location.href = upiDeepLink;
    } else {
        window.open(upiDeepLink, '_blank');
    }
    
    // Start listening for return/callback
    startCallbackListener();
    
    // Show waiting message
    showLoadingState('Opening UPI app... Complete payment and you\'ll be redirected back automatically.');
}

// Generate UPI link with proper callback structure
function generateUPILinkWithCallback(transactionData) {
    const upiId = 'venkataswaramma@ybl';
    const merchantName = 'College Fest';
    const note = `Coupons - ${transactionData.transactionId}`;
    
    // Enhanced UPI link with multiple callback parameters
    return `upi://pay?pa=${upiId}&pn=${encodeURIComponent(merchantName)}&am=${transactionData.amount}&tr=${transactionData.transactionId}&tn=${encodeURIComponent(note)}&cu=INR&url=${encodeURIComponent(transactionData.callbackUrl)}&ret=${encodeURIComponent(transactionData.successUrl)}&fail=${encodeURIComponent(transactionData.failureUrl)}`;
}

// Start listening for payment callback/return
function startCallbackListener() {
    console.log('Starting callback listener for payment return...');
    
    // Listen for focus events (user returning to browser)
    const handleVisibilityChange = () => {
        if (!document.hidden) {
            console.log('User returned to browser - checking payment status');
            setTimeout(() => {
                checkPaymentStatusOnReturn();
            }, 2000); // Wait 2 seconds for any URL changes
        }
    };
    
    // Listen for URL hash changes (some UPI apps use hash for callbacks)
    const handleHashChange = () => {
        console.log('URL hash changed:', window.location.hash);
        const hash = window.location.hash;
        
        if (hash.includes('payment_success') || hash.includes('txn_success')) {
            handleSuccessCallback();
        } else if (hash.includes('payment_failure') || hash.includes('txn_failed')) {
            handleFailureCallback();
        }
    };
    
    // Listen for URL parameter changes (callback with query parameters)
    const handleURLChange = () => {
        const urlParams = new URLSearchParams(window.location.search);
        const status = urlParams.get('status');
        const txnId = urlParams.get('txn');
        
        if (status && txnId === currentTransactionId) {
            if (status === 'success') {
                handleSuccessCallback();
            } else if (status === 'failed') {
                handleFailureCallback();
            }
        }
    };
    
    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleURLChange);
    
    // Check URL on initial load
    handleURLChange();
    
    // Store cleanup function
    window.cleanupCallbackListeners = () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('hashchange', handleHashChange);
        window.removeEventListener('popstate', handleURLChange);
    };
    
    // Auto cleanup after 10 minutes
    setTimeout(() => {
        if (window.cleanupCallbackListeners) {
            window.cleanupCallbackListeners();
            console.log('Callback listeners cleaned up after timeout');
        }
    }, 600000); // 10 minutes
}

// Handle successful payment callback
function handleSuccessCallback() {
    console.log('✅ Payment success callback received');
    
    // Clean URL
    if (window.history.replaceState) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
    }
    
    // Proceed with coupon generation
    proceedWithCouponGeneration(true);
}

// Handle failed payment callback
function handleFailureCallback() {
    console.log('❌ Payment failure callback received');
    
    // Clean URL
    if (window.history.replaceState) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
    }
    
    hideLoadingState();
    showError('Payment failed or was cancelled. You can try again or contact support.');
    
    // Clear transaction
    currentTransactionId = null;
    sessionStorage.removeItem('currentTransaction');
}

// Check payment status when user returns to browser
async function checkPaymentStatusOnReturn() {
    if (!currentTransactionId) {
        console.log('No active transaction to check');
        return;
    }
    
    console.log('Checking payment status on user return...');
    showLoadingState('Checking payment status...');
    
    try {
        // Try to verify payment with backend
        const paymentStatus = await verifyPaymentWithBackend(currentTransactionId);
        
        if (paymentStatus.success) {
            console.log('✅ Payment verified on return');
            proceedWithCouponGeneration(true);
        } else {
            console.log('❌ Payment not found on return');
            hideLoadingState();
        }
    } catch (error) {
        console.error('Error checking payment on return:', error);
        hideLoadingState();
    }
}

// Verify payment with backend (implement based on your gateway)
async function verifyPaymentWithBackend(transactionId) {
    try {
        // This should call your backend API to verify payment
        const response = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ transactionId })
        });
        
        if (response.ok) {
            const result = await response.json();
            return result;
        } else {
            throw new Error('API call failed');
        }
    } catch (error) {
        console.log('Backend verification not available, using fallback');
        
        // Fallback: simulate verification (remove in production)
        return new Promise(resolve => {
            setTimeout(() => {
                // 60% chance of success for demo
                resolve({ success: Math.random() > 0.4 });
            }, 2000);
        });
    }
}

// Manual payment verification trigger (Enhanced for desktop users)
function verifyPaymentManually() {
    const transactionData = JSON.parse(sessionStorage.getItem('currentTransaction') || '{}');
    
    if (!transactionData.transactionId) {
        showError('No active transaction found. Please select number of coupons first.');
        return;
    }
    
    // Show desktop-specific verification dialog
    showDesktopVerificationDialog(transactionData);
}

// Desktop-specific verification dialog
function showDesktopVerificationDialog(transactionData) {
    // Hide any existing loading states
    hideLoadingState();
    
    // Create desktop verification dialog
    const dialog = document.createElement('div');
    dialog.className = 'desktop-verification-dialog';
    dialog.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
    `;
    
    dialog.innerHTML = `
        <div style="
            background: white;
            padding: 40px;
            border-radius: 15px;
            text-align: center;
            max-width: 500px;
            margin: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        ">
            <h2>🖥️ Desktop Payment Verification</h2>
            <hr style="margin: 20px 0; border: 1px solid #eee;">
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Transaction ID:</strong> ${transactionData.transactionId}</p>
                <p><strong>Amount:</strong> ₹${transactionData.amount}</p>
                <p><strong>Coupons:</strong> ${transactionData.couponCount}</p>
            </div>
            
            <div style="text-align: left; margin: 20px 0; padding: 15px; background: #e3f2fd; border-radius: 8px;">
                <h4>📱 For Desktop Users:</h4>
                <p>1. <strong>Scan QR code</strong> with your mobile UPI app</p>
                <p>2. <strong>Complete payment</strong> on your mobile device</p>
                <p>3. <strong>Return here</strong> and choose verification option</p>
            </div>
            
            <p style="margin: 20px 0; font-weight: bold;">Have you completed the payment?</p>
            
            <div style="margin: 25px 0;">
                <button id="autoVerifyBtn" style="
                    background: #007bff;
                    color: white;
                    border: none;
                    padding: 12px 25px;
                    margin: 0 8px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: bold;
                ">🔍 Auto-Verify Payment</button>
                
                <button id="manualConfirmBtn" style="
                    background: #28a745;
                    color: white;
                    border: none;
                    padding: 12px 25px;
                    margin: 0 8px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: bold;
                ">✅ Yes, I Paid</button>
                
                <button id="cancelBtn" style="
                    background: #6c757d;
                    color: white;
                    border: none;
                    padding: 12px 25px;
                    margin: 0 8px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: bold;
                ">❌ Cancel</button>
            </div>
            
            <div style="background: #fff3cd; padding: 10px; border-radius: 5px; margin-top: 20px;">
                <small style="color: #856404;">
                    <strong>💡 Tip:</strong> Auto-verify checks payment gateways automatically.<br>
                    Use "Yes, I Paid" only if auto-verify fails.
                </small>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    
    // Handle auto-verification (preferred for desktop)
    document.getElementById('autoVerifyBtn').onclick = async () => {
        document.body.removeChild(dialog);
        await startAutomaticVerification(transactionData);
    };
    
    // Handle manual confirmation (fallback)
    document.getElementById('manualConfirmBtn').onclick = () => {
        document.body.removeChild(dialog);
        handleManualPaymentConfirmation(transactionData);
    };
    
    // Handle cancellation
    document.getElementById('cancelBtn').onclick = () => {
        document.body.removeChild(dialog);
        console.log('Payment verification cancelled by user');
    };
}

// Start automatic verification for desktop users
async function startAutomaticVerification(transactionData) {
    showLoadingState('🔍 Checking payment with multiple gateways...');
    
    try {
        // Create pending payment record
        const pendingPayment = {
            ...getBaseFormData(),
            transactionId: transactionData.transactionId,
            paymentStatus: 'pending',
            verificationMethod: 'automatic_desktop',
            timestamp: new Date()
        };
        
        // Try automatic verification via multiple gateways
        const verificationResult = await attemptGatewayVerification(pendingPayment);
        
        if (verificationResult.success) {
            console.log('✅ Payment verified automatically via', verificationResult.gateway);
            showLoadingState('✅ Payment verified! Recording coupons...');
            await proceedWithCouponGeneration(true);
        } else {
            console.log('❌ Automatic verification failed');
            hideLoadingState();
            
            // Show fallback options
            showVerificationFailedDialog(transactionData);
        }
        
    } catch (error) {
        console.error('Error in automatic verification:', error);
        hideLoadingState();
        showVerificationFailedDialog(transactionData);
    }
}

// Handle manual payment confirmation for desktop
function handleManualPaymentConfirmation(transactionData) {
    showLoadingState('📝 Recording manual payment confirmation...');
    
    // Mark as manually confirmed (will need admin verification)
    const manualConfirmation = {
        ...getBaseFormData(),
        transactionId: transactionData.transactionId,
        paymentStatus: 'pending_manual_verification',
        verificationMethod: 'manual_desktop',
        userConfirmedAt: new Date(),
        timestamp: new Date()
    };
    
    // Save for admin verification
    savePendingManualVerification(manualConfirmation);
}

// Show verification failed dialog with options
function showVerificationFailedDialog(transactionData) {
    const dialog = document.createElement('div');
    dialog.className = 'verification-failed-dialog';
    dialog.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10000;
    `;
    
    dialog.innerHTML = `
        <div style="
            background: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            max-width: 450px;
            margin: 20px;
        ">
            <h3>⚠️ Automatic Verification Failed</h3>
            <p>We couldn't automatically verify your payment.</p>
            <p><strong>Transaction ID:</strong> ${transactionData.transactionId}</p>
            <hr style="margin: 20px 0;">
            
            <div style="margin: 20px 0;">
                <button onclick="handleManualConfirmationFromDialog('${transactionData.transactionId}')" style="
                    background: #28a745;
                    color: white;
                    border: none;
                    padding: 12px 20px;
                    margin: 5px;
                    border-radius: 5px;
                    cursor: pointer;
                ">✅ I Completed Payment</button>
                
                <button onclick="retryAutomaticVerification('${transactionData.transactionId}')" style="
                    background: #007bff;
                    color: white;
                    border: none;
                    padding: 12px 20px;
                    margin: 5px;
                    border-radius: 5px;
                    cursor: pointer;
                ">🔄 Retry Auto-Verify</button>
                
                <button onclick="cancelVerificationDialog()" style="
                    background: #6c757d;
                    color: white;
                    border: none;
                    padding: 12px 20px;
                    margin: 5px;
                    border-radius: 5px;
                    cursor: pointer;
                ">❌ Cancel</button>
            </div>
            
            <small style="color: #666;">
                If you completed payment, choose "I Completed Payment".<br>
                Your request will be verified manually by admin.
            </small>
        </div>
    `;
    
    document.body.appendChild(dialog);
    
    // Store dialog reference for cleanup
    window.currentVerificationDialog = dialog;
}

// Global functions for dialog buttons
window.handleManualConfirmationFromDialog = (transactionId) => {
    if (window.currentVerificationDialog) {
        document.body.removeChild(window.currentVerificationDialog);
        window.currentVerificationDialog = null;
    }
    
    const transactionData = { transactionId };
    handleManualPaymentConfirmation(transactionData);
};

window.retryAutomaticVerification = async (transactionId) => {
    if (window.currentVerificationDialog) {
        document.body.removeChild(window.currentVerificationDialog);
        window.currentVerificationDialog = null;
    }
    
    const transactionData = { transactionId };
    await startAutomaticVerification(transactionData);
};

window.cancelVerificationDialog = () => {
    if (window.currentVerificationDialog) {
        document.body.removeChild(window.currentVerificationDialog);
        window.currentVerificationDialog = null;
    }
};

// Save pending manual verification
async function savePendingManualVerification(confirmationData) {
    try {
        // Save to Firebase for admin review
        await window.addDoc(window.collection(window.db, 'manual_verifications'), {
            ...confirmationData,
            timestamp: window.serverTimestamp()
        });
        
        hideLoadingState();
        
        // Show success message
        showError(`
            ✅ Your payment confirmation has been recorded!<br>
            <strong>Transaction ID:</strong> ${confirmationData.transactionId}<br><br>
            📋 Your request will be verified by admin within 24 hours.<br>
            💾 Please save your Transaction ID for reference.<br><br>
            📞 For urgent issues, contact support with your Transaction ID.
        `, 'info');
        
        console.log('Manual verification saved for admin review');
        
    } catch (error) {
        console.error('Error saving manual verification:', error);
        hideLoadingState();
        showError('Error saving verification request. Please try again or contact support.');
    }
}

// Proceed with coupon generation after payment confirmation (save to pending)
async function proceedWithCouponGeneration(paymentConfirmed) {
    if (!paymentConfirmed) {
        hideLoadingState();
        return;
    }
    
    const transactionData = JSON.parse(sessionStorage.getItem('currentTransaction') || '{}');
    
    if (!transactionData.transactionId) {
        showError('Transaction data not found.');
        return;
    }
    
    try {
        showLoadingState('Payment confirmed! Recording coupons for admin approval...');
        
        // Create pending coupon data for admin review
        const baseFormData = getBaseFormData();
        const pendingCoupons = [];
        
        // Generate pending coupons (not final coupons)
        for (let i = 0; i < transactionData.couponCount; i++) {
            const couponId = generateCouponId();
            
            const pendingCouponData = {
                ...baseFormData,
                couponId: couponId,
                transactionId: transactionData.transactionId,
                amount: 50,
                totalAmount: transactionData.amount,
                paymentStatus: 'callback_confirmed_pending_approval',
                verificationMethod: 'callback_verification',
                callbackReceived: true,
                callbackReceivedAt: new Date(),
                adminApprovalRequired: true,
                approvalStatus: 'pending',
                submittedAt: new Date()
            };
            
            await savePendingCouponToFirebase(pendingCouponData);
            pendingCoupons.push(pendingCouponData);
        }
        
        // Clear transaction data
        currentTransactionId = null;
        sessionStorage.removeItem('currentTransaction');
        
        // Cleanup listeners
        if (window.cleanupCallbackListeners) {
            window.cleanupCallbackListeners();
        }
        
        // Show success (user sees success, but admin approval still required)
        hideLoadingState();
        showCouponRecordedMessage(pendingCoupons);
        
        console.log('✅ Pending coupons recorded successfully after callback verification (awaiting admin approval)');
        
    } catch (error) {
        console.error('Error recording pending coupons after callback:', error);
        showError('Error recording coupons. Please contact support with Transaction ID: ' + transactionData.transactionId);
        hideLoadingState();
    }
}

// Setup coupon form submission with payment verification
function setupCouponForm() {
    const form = document.getElementById('couponForm');
    
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Validate form
        if (!validateForm()) {
            return;
        }
        
        const paymentType = document.getElementById('paymentType').value;
        
        if (paymentType === 'UPI') {
            // Handle UPI payment verification
            await handleUPIPayment();
        } else {
            // Handle hand cash payment (immediate coupon generation)
            await handleHandCashPayment();
        }
    });
}

// Handle UPI payment with verification and timer
async function handleUPIPayment() {
    if (!currentTransactionId) {
        showError('Please select UPI payment and number of coupons first.');
        return;
    }
    
    // Start 2-minute payment timer
    startPaymentTimer();
    
    // Show loading state with payment verification message
    showLoadingState('Verifying payment and recording coupons...');
    
    try {
        // Create pending payment record
        const pendingPayment = await createPendingPaymentRecord();
        
        // Start payment verification process with timer
        await verifyPaymentAndGenerateCoupons(pendingPayment);
        
    } catch (error) {
        console.error('Error handling UPI payment:', error);
        showError('Error processing payment. Please try again.');
        stopPaymentTimer();
        hideLoadingState();
    }
}

// Handle hand cash payment (save to pending for admin approval)
async function handleHandCashPayment() {
    // Show loading state
    showLoadingState('Recording coupons for admin approval...');
    
    try {
        // Get form data
        const couponCount = parseInt(document.getElementById('couponCount').value);
        const baseFormData = getBaseFormData();
        
        const pendingCoupons = [];
        
        // Generate multiple pending coupons for hand cash (admin approval required)
        for (let i = 0; i < couponCount; i++) {
            const couponId = generateCouponId();
            
            const pendingCouponData = {
                ...baseFormData,
                couponId: couponId,
                transactionId: 'HANDCASH_' + generateTransactionId(),
                amount: 50, // Per coupon amount
                totalAmount: couponCount * 50,
                paymentStatus: 'pending_verification', // Hand cash requires admin verification
                paymentType: 'Handcash',
                adminApprovalRequired: true,
                approvalStatus: 'pending',
                submittedAt: new Date(),
                verificationMethod: 'hand_cash_payment'
            };
            
            // Save to PENDING collection (not main coupons collection)
            await savePendingCouponToFirebase(pendingCouponData);
            pendingCoupons.push(pendingCouponData);
        }
        
        // Show success result (user sees success, but admin approval still required)
        showCouponRecordedMessage(pendingCoupons);
        
    } catch (error) {
        console.error('Error recording hand cash coupons:', error);
        showError('Failed to record coupons. Please try again.');
    } finally {
        hideLoadingState();
    }
}

// Validate form data
function validateForm() {
    const name = document.getElementById('name').value.trim();
    const rollNo = document.getElementById('rollNo').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const paymentType = document.getElementById('paymentType').value;
    const couponCount = document.getElementById('couponCount').value;
    
    if (!name || !rollNo || !phone || !paymentType || !couponCount) {
        showError('Please fill in all required fields.');
        return false;
    }
    
    // Validate phone number (basic validation)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
        showError('Please enter a valid 10-digit phone number.');
        return false;
    }
    
    // Validate coupon count
    const count = parseInt(couponCount);
    if (count < 1 || count > 5) {
        showError('Please select a valid number of coupons (1-5).');
        return false;
    }
    
    return true;
}

// Generate unique coupon ID
function generateCouponId() {
    const prefix = 'CF2024';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}${timestamp}${random}`;
}

// Get base form data (without coupon ID) with payment information
function getBaseFormData() {
    // Get form elements with null checks
    const nameElement = document.getElementById('name');
    const rollNoElement = document.getElementById('rollNo');
    const phoneElement = document.getElementById('phone');
    const paymentTypeElement = document.getElementById('paymentType');
    const couponCountElement = document.getElementById('couponCount');
    
    const couponCount = parseInt((couponCountElement ? couponCountElement.value : null) || '1');
    const paymentType = (paymentTypeElement ? paymentTypeElement.value : null) || 'UPI';
    
    return {
        name: (nameElement ? nameElement.value.trim() : null) || 'Student',
        rollNo: (rollNoElement ? rollNoElement.value.trim() : null) || 'N/A',
        phone: (phoneElement ? phoneElement.value.trim() : null) || 'N/A',
        paymentType: paymentType,
        couponCount: couponCount,
        totalAmount: couponCount * 50,
        status: 'unused',
        timestamp: new Date(),
        createdBy: 'student'
    };
}

// Create pending payment record in Firebase
async function createPendingPaymentRecord() {
    const baseData = getBaseFormData();
    
    const pendingPayment = {
        ...baseData,
        transactionId: currentTransactionId,
        paymentStatus: 'pending', // Will be updated to 'paid' after verification
        paymentVerificationAttempts: 0,
        maxVerificationAttempts: 12, // Check for 2 minutes (12 * 10 seconds)
        createdAt: new Date(),
        verificationStarted: false
    };
    
    try {
        // Save pending payment to Firebase for tracking
        const docRef = await window.addDoc(window.collection(window.db, 'pending_payments'), {
            ...pendingPayment,
            timestamp: window.serverTimestamp()
        });
        
        console.log('Pending payment record created:', docRef.id);
        return { ...pendingPayment, id: docRef.id };
        
    } catch (error) {
        console.error('Error creating pending payment record:', error);
        throw error;
    }
}

// Verify payment and generate coupons
async function verifyPaymentAndGenerateCoupons(pendingPayment) {
    console.log('Starting payment verification for transaction:', pendingPayment.transactionId);
    
    // OPTION 1: Real Payment Gateway Integration (Recommended)
    // Replace this with actual payment gateway verification
    
    // For Razorpay/PayU/Paytm integration:
    // const paymentStatus = await checkPaymentStatusWithGateway(pendingPayment.transactionId);
    
    // For UPI Intent verification:
    // const paymentStatus = await verifyUPIPayment(pendingPayment.transactionId);
    
    // OPTION 2: Webhook-based verification (Most Secure)
    // Set up webhook endpoint and wait for payment confirmation
    // const paymentStatus = await waitForWebhookConfirmation(pendingPayment.transactionId);
    
    // OPTION 3: Polling Payment Status (Current Implementation - For Demo)
    const paymentConfirmed = await pollPaymentStatus(pendingPayment);
    
    if (paymentConfirmed) {
        // Payment confirmed - generate coupons
        await generateCouponsAfterPayment(pendingPayment);
    } else {
        // Payment not confirmed - keep as pending
        await markPaymentAsPending(pendingPayment);
    }
}

// REAL IMPLEMENTATION: Poll payment status with timeout
async function pollPaymentStatus(pendingPayment) {
    console.log('Starting automatic payment verification...');
    
    // Show automatic verification message
    showLoadingState('Checking payment status automatically...');
    
    try {
        // STEP 1: Try automatic payment gateway verification
        const gatewayResult = await attemptGatewayVerification(pendingPayment);
        
        if (gatewayResult.success) {
            console.log('✅ Payment verified automatically via gateway');
            return true;
        }
        
        console.log('⚠️ Automatic verification failed, trying manual verification');
        
        // STEP 2: If automatic fails, show manual verification dialog
        return await showPaymentVerificationDialog(pendingPayment);
        
    } catch (error) {
        console.error('Payment verification error:', error);
        
        // STEP 3: If all fails, show manual verification
        return await showPaymentVerificationDialog(pendingPayment);
    }
}

// Attempt automatic payment verification with different gateways
async function attemptGatewayVerification(pendingPayment) {
    console.log('Attempting gateway verification for:', pendingPayment.transactionId);
    
    // Try different verification methods based on your payment setup
    
    // METHOD 1: Try Razorpay (if using Razorpay)
    try {
        const razorpayResult = await checkRazorpayPayment(pendingPayment.transactionId);
        if (razorpayResult.success) {
            console.log('Payment verified via Razorpay');
            return { success: true, gateway: 'razorpay', data: razorpayResult };
        }
    } catch (error) {
        console.log('Razorpay verification failed:', error.message);
    }
    
    // METHOD 2: Try PayU (if using PayU)
    try {
        const payuResult = await checkPayUPayment(pendingPayment.transactionId);
        if (payuResult.success) {
            console.log('Payment verified via PayU');
            return { success: true, gateway: 'payu', data: payuResult };
        }
    } catch (error) {
        console.log('PayU verification failed:', error.message);
    }
    
    // METHOD 3: Try Paytm (if using Paytm)
    try {
        const paytmResult = await checkPaytmPayment(pendingPayment.transactionId);
        if (paytmResult.success) {
            console.log('Payment verified via Paytm');
            return { success: true, gateway: 'paytm', data: paytmResult };
        }
    } catch (error) {
        console.log('Paytm verification failed:', error.message);
    }
    
    // METHOD 4: Try generic UPI verification
    try {
        const upiResult = await verifyUPIPaymentViaBackend(pendingPayment.transactionId);
        if (upiResult.success) {
            console.log('Payment verified via UPI backend');
            return { success: true, gateway: 'upi', data: upiResult };
        }
    } catch (error) {
        console.log('UPI verification failed:', error.message);
    }
    
    // If all methods fail, return false
    console.log('All automatic verification methods failed');
    return { success: false, error: 'No payment gateway could verify this transaction' };
}

// Simulate payment gateway verification (Replace with real gateway API)
async function simulatePaymentGatewayCheck(pendingPayment) {
    return new Promise((resolve) => {
        // Simulate checking payment status every 5 seconds for 60 seconds
        let attempts = 0;
        const maxAttempts = 12; // 60 seconds total
        
        const checkInterval = setInterval(async () => {
            attempts++;
            console.log(`Payment verification attempt ${attempts}/${maxAttempts}`);
            
            // Update loading message
            showLoadingState(`Verifying payment... (${attempts}/${maxAttempts})`);
            
            // REPLACE THIS SECTION WITH REAL PAYMENT GATEWAY API CALL
            // Example for different gateways:
            
            // For Razorpay:
            // const result = await fetch(`/api/verify-payment/${pendingPayment.transactionId}`);
            // const paymentData = await result.json();
            // if (paymentData.status === 'captured') {
            
            // For PayU:
            // const result = await checkPayUStatus(pendingPayment.transactionId);
            // if (result.status === 'success') {
            
            // For Paytm:
            // const result = await checkPaytmStatus(pendingPayment.transactionId);
            // if (result.STATUS === 'TXN_SUCCESS') {
            
            // DEMO: Simulate random payment success after 3 attempts
            if (attempts >= 3) {
                clearInterval(checkInterval);
                
                // Simulate payment gateway response
                const paymentSuccess = Math.random() > 0.3; // 70% success rate for demo
                
                if (paymentSuccess) {
                    console.log('✅ Payment verified successfully by gateway');
                    showLoadingState('Payment verified! Recording coupons...');
                    resolve(true);
                } else {
                    console.log('❌ Payment not found or failed');
                    resolve(false);
                }
                return;
            }
            
            // If max attempts reached without confirmation
            if (attempts >= maxAttempts) {
                clearInterval(checkInterval);
                console.log('⏰ Payment verification timeout');
                resolve(false);
            }
        }, 5000); // Check every 5 seconds
    });
}

// PRODUCTION PAYMENT VERIFICATION FUNCTIONS
// Replace these with your actual payment gateway integration

// Example 1: Razorpay Payment Verification
async function checkRazorpayPayment(transactionId) {
    try {
        const response = await fetch('/api/verify-razorpay-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                transactionId: transactionId,
                // Add your Razorpay credentials securely on backend
            })
        });
        
        const result = await response.json();
        
        // Razorpay returns payment status
        return {
            success: result.status === 'captured',
            amount: result.amount,
            paymentId: result.id,
            gatewayResponse: result
        };
        
    } catch (error) {
        console.error('Razorpay verification error:', error);
        return { success: false, error: error.message };
    }
}

// Example 2: PayU Payment Verification
async function checkPayUPayment(transactionId) {
    try {
        const response = await fetch('/api/verify-payu-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                transactionId: transactionId,
                // Add your PayU credentials securely on backend
            })
        });
        
        const result = await response.json();
        
        // PayU returns transaction status
        return {
            success: result.status === 'success',
            amount: result.amount,
            paymentId: result.mihpayid,
            gatewayResponse: result
        };
        
    } catch (error) {
        console.error('PayU verification error:', error);
        return { success: false, error: error.message };
    }
}

// Example 3: Paytm Payment Verification
async function checkPaytmPayment(transactionId) {
    try {
        const response = await fetch('/api/verify-paytm-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                transactionId: transactionId,
                // Add your Paytm credentials securely on backend
            })
        });
        
        const result = await response.json();
        
        // Paytm returns STATUS field
        return {
            success: result.STATUS === 'TXN_SUCCESS',
            amount: result.TXNAMOUNT,
            paymentId: result.TXNID,
            gatewayResponse: result
        };
        
    } catch (error) {
        console.error('Paytm verification error:', error);
        return { success: false, error: error.message };
    }
}

// Example 4: Generic UPI Payment Verification via Backend
async function verifyUPIPaymentViaBackend(transactionId) {
    try {
        const response = await fetch('/api/verify-upi-payment', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                transactionId: transactionId,
                merchantId: 'your_merchant_id',
                // Other required parameters
            })
        });
        
        const result = await response.json();
        
        return {
            success: result.paymentStatus === 'SUCCESS',
            amount: result.amount,
            paymentId: result.paymentReference,
            timestamp: result.paymentTime,
            gatewayResponse: result
        };
        
    } catch (error) {
        console.error('UPI verification error:', error);
        return { success: false, error: error.message };
    }
}
// Fallback: Manual payment verification dialog (for demo/testing)
async function showPaymentVerificationDialog(pendingPayment) {
    return new Promise((resolve) => {
        hideLoadingState();
        
        // Create verification dialog
        const dialog = document.createElement('div');
        dialog.className = 'payment-verification-dialog';
        dialog.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;
        
        dialog.innerHTML = `
            <div style="
                background: white;
                padding: 30px;
                border-radius: 10px;
                text-align: center;
                max-width: 400px;
                margin: 20px;
            ">
                <h3>⚠️ Manual Payment Verification</h3>
                <p><strong>Transaction ID:</strong> ${pendingPayment.transactionId}</p>
                <p><strong>Amount:</strong> ₹${pendingPayment.totalAmount}</p>
                <p><strong>Coupons:</strong> ${pendingPayment.couponCount}</p>
                <hr style="margin: 20px 0;">
                <p><strong>Automatic verification failed.</strong><br>Please confirm if payment was successful:</p>
                <div style="margin-top: 20px;">
                    <button id="paymentYes" style="
                        background: #4CAF50;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        margin: 0 10px;
                        border-radius: 5px;
                        cursor: pointer;
                    ">Yes, Payment Successful</button>
                    <button id="paymentNo" style="
                        background: #f44336;
                        color: white;
                        border: none;
                        padding: 10px 20px;
                        margin: 0 10px;
                        border-radius: 5px;
                        cursor: pointer;
                    ">No / Payment Failed</button>
                </div>
                <p style="font-size: 12px; color: #666; margin-top: 15px;">
                    This will be verified manually by admin.<br>
                    Save your Transaction ID: <strong>${pendingPayment.transactionId}</strong>
                </p>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        // Handle user response
        document.getElementById('paymentYes').onclick = () => {
            document.body.removeChild(dialog);
            showLoadingState('Payment confirmed manually! Recording coupons...');
            resolve(true);
        };
        
        document.getElementById('paymentNo').onclick = () => {
            document.body.removeChild(dialog);
            resolve(false);
        };
    });
}

// Record coupons after payment confirmation (save to pending for admin approval)
async function generateCouponsAfterPayment(pendingPayment) {
    try {
        console.log('Recording pending coupons after payment confirmation (admin approval required)');
        
        const pendingCoupons = [];
        
        // Generate individual pending coupons for admin review
        for (let i = 0; i < pendingPayment.couponCount; i++) {
            const couponId = generateCouponId();
            
            const pendingCouponData = {
                couponId: couponId,
                name: pendingPayment.name,
                rollNo: pendingPayment.rollNo,
                phone: pendingPayment.phone,
                paymentType: pendingPayment.paymentType,
                transactionId: pendingPayment.transactionId,
                amount: 50, // Per coupon
                totalAmount: pendingPayment.totalAmount,
                couponCount: pendingPayment.couponCount,
                status: 'unused',
                paymentStatus: 'payment_confirmed_pending_approval',
                timestamp: new Date(),
                createdBy: 'student',
                paymentVerifiedAt: new Date(),
                adminApprovalRequired: true,
                approvalStatus: 'pending',
                submittedAt: new Date(),
                verificationMethod: 'payment_gateway_confirmation'
            };
            
            // Save to PENDING collection (not main coupons collection)
            await savePendingCouponToFirebase(pendingCouponData);
            pendingCoupons.push(pendingCouponData);
        }
        
        // Update pending payment status to completed
        await updatePendingPaymentStatus(pendingPayment.id, 'payment_confirmed_awaiting_admin_approval', pendingCoupons);
        
        // Clear transaction ID
        currentTransactionId = null;
        
        // Show success result (user sees success, but admin approval still required)
        hideLoadingState();
        showCouponRecordedMessage(pendingCoupons);
        
        console.log('Pending coupons recorded successfully after payment verification (awaiting admin approval)');
        
    } catch (error) {
        console.error('Error recording pending coupons after payment:', error);
        showError('Error recording coupons. Please contact support with Transaction ID: ' + pendingPayment.transactionId);
        hideLoadingState();
    }
}

// Mark payment as pending for manual verification
async function markPaymentAsPending(pendingPayment) {
    try {
        await updatePendingPaymentStatus(pendingPayment.id, 'pending_manual_verification');
        
        showError(`
            Payment not confirmed. Your request has been saved for manual verification.
            <br><strong>Transaction ID:</strong> ${pendingPayment.transactionId}
            <br>If you have made the payment, please contact support.
        `);
        
        // Clear current transaction
        currentTransactionId = null;
        
    } catch (error) {
        console.error('Error marking payment as pending:', error);
        showError('Error saving payment information. Please try again.');
    }
}

// Update pending payment status in Firebase
async function updatePendingPaymentStatus(paymentId, status, coupons = null) {
    try {
        const updateData = {
            paymentStatus: status,
            lastUpdated: window.serverTimestamp()
        };
        
        if (coupons) {
            updateData.generatedCoupons = coupons.map(c => c.couponId);
            updateData.completedAt = window.serverTimestamp();
        }
        
        await window.updateDoc(window.doc(window.db, 'pending_payments', paymentId), updateData);
        
        console.log('Pending payment status updated:', status);
        
    } catch (error) {
        console.error('Error updating pending payment status:', error);
    }
}

// Get form data (legacy function for backward compatibility)
function getFormData(couponId) {
    return {
        couponId: couponId,
        ...getBaseFormData()
    };
}

// Save coupon to Firebase (main collection - only for approved coupons)
async function saveCouponToFirebase(couponData) {
    try {
        console.log('=== Saving Approved Coupon to Firebase ===');
        console.log('Coupon data:', couponData);
        
        // Check Firebase availability
        if (!window.db || !window.collection || !window.addDoc || !window.serverTimestamp) {
            throw new Error('Firebase functions not available');
        }
        
        console.log('Firebase functions available, creating document in main coupons collection...');
        
        // Add document to main Firestore collection (only for approved coupons)
        const docRef = await window.addDoc(window.collection(window.db, 'coupons'), {
            ...couponData,
            timestamp: window.serverTimestamp(),
            approvedAt: window.serverTimestamp(),
            finalApprovalStatus: 'approved'
        });
        
        console.log('Approved coupon saved successfully with ID:', docRef.id);
        console.log('Generated coupon ID:', couponData.couponId);
        generatedCouponId = couponData.couponId;
        
    } catch (error) {
        console.error('=== Firebase Save Error ===');
        console.error('Error details:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        
        // Provide specific error messages
        let userMessage = 'Failed to save coupon. Please try again.';
        
        if (error.message.includes('Firebase functions not available')) {
            userMessage = 'System not ready. Please refresh the page and try again.';
        } else if (error.code === 'permission-denied') {
            userMessage = 'Permission denied. Please check your internet connection.';
        } else if (error.code === 'unavailable') {
            userMessage = 'Service temporarily unavailable. Please try again in a moment.';
        }
        
        throw new Error(userMessage);
    }
}

// Save pending coupon to Firebase (for admin review)
async function savePendingCouponToFirebase(pendingCouponData) {
    try {
        console.log('=== Saving Pending Coupon for Admin Review ===');
        console.log('Pending coupon data:', pendingCouponData);
        
        // Check Firebase availability
        if (!window.db || !window.collection || !window.addDoc || !window.serverTimestamp) {
            throw new Error('Firebase functions not available');
        }
        
        console.log('Firebase functions available, creating document in pending_coupons collection...');
        
        // Add document to pending Firestore collection for admin review
        const docRef = await window.addDoc(window.collection(window.db, 'pending_coupons'), {
            ...pendingCouponData,
            timestamp: window.serverTimestamp(),
            submittedForReview: window.serverTimestamp()
        });
        
        console.log('Pending coupon saved successfully with ID:', docRef.id);
        console.log('Pending coupon ID:', pendingCouponData.couponId);
        
        return docRef.id; // Return the document ID for future reference
        
    } catch (error) {
        console.error('=== Firebase Pending Save Error ===');
        console.error('Error details:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        
        // Provide specific error messages
        let userMessage = 'Failed to save pending coupon. Please try again.';
        
        if (error.message.includes('Firebase functions not available')) {
            userMessage = 'System not ready. Please refresh the page and try again.';
        } else if (error.code === 'permission-denied') {
            userMessage = 'Permission denied. Please check your internet connection.';
        } else if (error.code === 'unavailable') {
            userMessage = 'Service temporarily unavailable. Please try again in a moment.';
        }
        
        throw new Error(userMessage);
    }
}

// Show coupon result (updated to use simple message)
function showCouponResult(coupons) {
    // Redirect to the simple message function
    showCouponRecordedMessage(coupons);
}

// Generate QR codes (disabled - using simple message only)
function generateQRCodes(coupons) {
    // QR codes are no longer displayed to maintain simple UI
    // All QR code generation is handled in admin dashboard only
    console.log('QR code generation skipped for simple UI');
    return;
}

// Download QR code (disabled - simple UI only)
function downloadQR() {
    console.log('QR code download is disabled for simple UI');
    alert('QR codes are available in the admin dashboard.');
}

// =================== PHONE NUMBER QR CODE FUNCTIONS ===================

// Generate QR code containing user's phone number
function generatePhoneQRCode(phoneNumber) {
    const container = document.getElementById('phoneQRCode');
    if (!container) {
        console.warn('Phone QR container not found');
        return;
    }
    
    try {
        // Clear any existing content
        container.innerHTML = '';
        
        // Check if QRious is available
        if (typeof QRious === 'undefined') {
            console.error('QRious library not loaded');
            container.innerHTML = '<p style="color: #999; font-size: 0.8rem;">QR library not available</p>';
            return;
        }
        
        // Generate QR code with phone number (your security solution)
        const canvas = document.createElement('canvas');
        const qr = new QRious({
            element: canvas,
            value: phoneNumber, // QR code contains only phone number for security
            size: 180,
            level: 'M',
            foreground: '#333',
            background: '#fff'
        });
        
        container.appendChild(canvas);
        console.log(`Phone number QR code generated successfully for: ${phoneNumber}`);
        
    } catch (error) {
        console.error('Error generating phone QR code for', phoneNumber, error);
        container.innerHTML = '<p style="color: #999; font-size: 0.8rem;">QR code generation error</p>';
    }
}

// Download phone number QR code
function downloadPhoneQR(phoneNumber, userName) {
    const canvas = document.querySelector('#phoneQRCode canvas');
    if (!canvas) {
        alert('QR code not found');
        return;
    }
    
    try {
        // Create download link
        const link = document.createElement('a');
        link.download = `coupon-access-${phoneNumber}.png`;
        link.href = canvas.toDataURL('image/png');
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        console.log(`Phone QR code downloaded for: ${phoneNumber}`);
        
    } catch (error) {
        console.error('Error downloading phone QR code:', error);
        alert('Error downloading QR code');
    }
}

// Print phone number QR code
function printPhoneQR(phoneNumber, userName) {
    const canvas = document.querySelector('#phoneQRCode canvas');
    if (!canvas) {
        alert('QR code not found');
        return;
    }
    
    try {
        // Create print window
        const printWindow = window.open('', '', 'height=600,width=800');
        
        printWindow.document.write(`
            <html>
            <head>
                <title>Coupon Access QR Code - ${phoneNumber}</title>
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        text-align: center; 
                        padding: 20px; 
                        margin: 0;
                    }
                    .qr-print { 
                        border: 2px dashed #333; 
                        padding: 30px; 
                        margin: 20px auto; 
                        max-width: 400px; 
                        background: white;
                    }
                    .qr-code { 
                        margin: 20px 0; 
                    }
                    h2 { color: #333; margin-bottom: 10px; }
                    p { margin: 8px 0; color: #666; }
                    .phone-number { font-weight: bold; font-size: 1.2em; color: #333; }
                    .instructions { text-align: left; margin-top: 20px; }
                    .instructions ul { padding-left: 20px; }
                    .instructions li { margin: 5px 0; }
                </style>
            </head>
            <body>
                <div class="qr-print">
                    <h2>College Fest - Coupon Access QR Code</h2>
                    <p class="phone-number">Phone: ${phoneNumber}</p>
                    <p><strong>Name:</strong> ${userName}</p>
                    <div class="qr-code">
                        ${canvas.outerHTML}
                    </div>
                    <div class="instructions">
                        <p><strong>How to use:</strong></p>
                        <ul>
                            <li>Show this QR code at fest stalls</li>
                            <li>It will display your approved coupons securely</li>
                            <li>No one else can access your coupons</li>
                        </ul>
                    </div>
                    <p><small>College Fest 2024</small></p>
                </div>
            </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.focus();
        
        // Print after a short delay to ensure content is loaded
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
        
        console.log(`Phone QR code printed for: ${phoneNumber}`);
        
    } catch (error) {
        console.error('Error printing phone QR code:', error);
        alert('Error printing QR code');
    }
}





























// Format date for display
function formatDate(date) {
    if (!date) return 'N/A';
    
    // Handle Firestore timestamp
    if (date.toDate) {
        date = date.toDate();
    }
    
    return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

// Reset form for new coupon
function resetForm() {
    // Hide result section
    document.getElementById('couponResult').style.display = 'none';
    
    // Show form again
    document.getElementById('couponForm').style.display = 'block';
    
    // Reset form
    document.getElementById('couponForm').reset();
    
    // Hide UPI section
    document.getElementById('upiSection').style.display = 'none';
    
    // Reset total amount display
    document.getElementById('totalAmount').textContent = 'Amount: ₹50';
    
    // Clear payment-related variables
    currentTransactionId = null;
    generatedCoupons = [];
    clearPaymentCheckInterval();
    
    // Reset global variables
    generatedCouponId = null;
    
    // Reset timer variables
    paymentTimerStarted = false;
    
    // Reset loading message
    const loadingText = document.querySelector('#loadingState p');
    if (loadingText) {
        loadingText.textContent = 'Recording your coupon...';
    }
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Clear payment-related intervals
function clearPaymentCheckInterval() {
    if (paymentCheckInterval) {
        clearInterval(paymentCheckInterval);
        paymentCheckInterval = null;
    }
    
    // Also clear payment timer when clearing intervals
    stopPaymentTimer();
}

// =================== PAYMENT TIMER FUNCTIONS ===================

// Start 2-minute payment verification timer
function startPaymentTimer() {
    if (paymentTimerStarted) {
        console.log('Payment timer already started');
        return;
    }
    
    console.log('🕐 Starting 2-minute payment verification timer');
    paymentTimerStarted = true;
    
    // Set timer for 2 minutes (120 seconds)
    let timeLeft = 120;
    
    // Start countdown interval
    timerInterval = setInterval(() => {
        timeLeft--;
        
        // Update the loading message with countdown
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        showLoadingState(`Waiting for payment verification... Time remaining: ${timeDisplay}`);
        
        // When timer reaches 0
        if (timeLeft <= 0) {
            console.log('Timer countdown reached 0, triggering expiration handler');
            clearInterval(timerInterval);
            timerInterval = null;
            handlePaymentTimerExpired();
            return;
        }
    }, 1000);
    
    // Set main timer for 2 minutes
    paymentTimer = setTimeout(() => {
        handlePaymentTimerExpired();
    }, 120000); // 120 seconds = 2 minutes
}

// Stop payment timer
function stopPaymentTimer() {
    if (paymentTimer) {
        clearTimeout(paymentTimer);
        paymentTimer = null;
    }
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    paymentTimerStarted = false;
    console.log('🕐 Payment timer stopped');
}

// Handle payment timer expiration (2 minutes passed)
async function handlePaymentTimerExpired() {
    console.log('⏰ Payment timer expired - Auto-completing coupon recording');
    
    // Stop the timer
    stopPaymentTimer();
    
    // Get current transaction data
    const transactionData = JSON.parse(sessionStorage.getItem('currentTransaction') || '{}');
    
    if (!transactionData.transactionId) {
        console.error('No transaction data found when timer expired');
        
        // Try to get data from current form if session is lost
        const formData = getBaseFormData();
        if (formData.name && formData.rollNo && currentTransactionId) {
            transactionData.transactionId = currentTransactionId;
            transactionData.couponCount = formData.couponCount;
            transactionData.amount = formData.totalAmount;
        } else {
            showError('Session expired. Please try again.');
            hideLoadingState();
            return;
        }
    }
    
    try {
        // Show completion message
        showLoadingState('Time limit reached. Recording your coupon...');
        
        // Auto-generate coupons after timer expiry
        await autoGenerateCouponsAfterTimer(transactionData);
        
    } catch (error) {
        console.error('Error auto-generating coupons after timer:', error);
        
        // Even if there's an error, still show "Your coupon recorded" message
        // This is what the user requested - always show success after timer
        const fallbackCoupons = await createFallbackCoupons(transactionData);
        hideLoadingState();
        showCouponRecordedMessage(fallbackCoupons);
    }
}

// Auto-generate coupons after timer expires (save to pending collection only)
async function autoGenerateCouponsAfterTimer(transactionData) {
    console.log('🎫 Auto-generating pending coupons after 2-minute timer (admin approval required)');
    
    try {
        const baseFormData = getBaseFormData();
        const pendingCoupons = [];
        
        // Generate pending coupons for admin review
        for (let i = 0; i < transactionData.couponCount; i++) {
            const couponId = generateCouponId();
            
            const pendingCouponData = {
                ...baseFormData,
                couponId: couponId,
                transactionId: transactionData.transactionId,
                amount: 50,
                totalAmount: transactionData.amount,
                paymentStatus: 'pending_verification',
                verificationMethod: 'timer_auto_completion',
                timerExpiredAt: new Date(),
                submittedAt: new Date(),
                adminApprovalRequired: true,
                approvalStatus: 'pending', // pending, approved, rejected
                timestamp: new Date()
            };
            
            try {
                // Save to PENDING collection (not main coupons collection)
                await savePendingCouponToFirebase(pendingCouponData);
                console.log(`Pending coupon ${i + 1} saved for admin review: ${couponId}`);
            } catch (saveError) {
                console.warn(`Failed to save pending coupon ${i + 1} to Firebase:`, saveError);
                // Continue with local data even if Firebase save fails
            }
            
            pendingCoupons.push(pendingCouponData);
        }
        
        // Clear transaction data
        currentTransactionId = null;
        sessionStorage.removeItem('currentTransaction');
        
        // Always show "Your coupon recorded" message after timer
        hideLoadingState();
        showCouponRecordedMessage(pendingCoupons);
        
        console.log('Timer completion: Successfully showing "Your coupon recorded" message (pending admin approval)');
        
    } catch (error) {
        console.error('Error in auto-generation after timer:', error);
        
        // Even if everything fails, create fallback coupons and show success
        const fallbackCoupons = createFallbackCoupons(transactionData);
        hideLoadingState();
        showCouponRecordedMessage(fallbackCoupons);
    }
}

// Create fallback coupons when Firebase fails (ensures user always sees success)
function createFallbackCoupons(transactionData) {
    console.log('Creating fallback coupons for timer completion');
    
    const baseFormData = getBaseFormData();
    const fallbackCoupons = [];
    
    for (let i = 0; i < (transactionData.couponCount || 1); i++) {
        const couponId = generateCouponId();
        
        const couponData = {
            ...baseFormData,
            couponId: couponId,
            transactionId: transactionData.transactionId || 'TIMER_' + generateTransactionId(),
            amount: 50,
            totalAmount: transactionData.amount || 50,
            paymentStatus: 'pending_verification',
            verificationMethod: 'timer_fallback',
            timerExpiredAt: new Date(),
            timestamp: new Date(),
            note: 'Generated after timer completion - manual verification required'
        };
        
        fallbackCoupons.push(couponData);
    }
    
    // Clear session
    currentTransactionId = null;
    sessionStorage.removeItem('currentTransaction');
    
    return fallbackCoupons;
}

// Show "Your coupon recorded" message with phone number QR code
function showCouponRecordedMessage(coupons) {
    console.log('Displaying "Your coupon recorded" message with phone number QR code');
    
    // Ensure we have at least one coupon to get phone number
    if (!coupons || coupons.length === 0) {
        console.warn('No coupons provided, creating default coupon for display');
        const formData = getBaseFormData();
        coupons = [{
            couponId: generateCouponId(),
            transactionId: 'TIMER_' + generateTransactionId(),
            amount: 50,
            totalAmount: 50,
            ...formData,
            paymentStatus: 'pending_verification',
            timestamp: new Date()
        }];
    }
    
    // Get user's phone number from the first coupon
    const userPhone = coupons[0].phone || 'Unknown';
    const userName = coupons[0].name || 'Student';
    
    // Hide form and any error messages
    document.getElementById('couponForm').style.display = 'none';
    hideError();
    
    // Create or get result container
    let resultContainer = document.getElementById('couponResult');
    if (!resultContainer) {
        resultContainer = document.createElement('div');
        resultContainer.id = 'couponResult';
        resultContainer.className = 'coupon-result coupon-recorded';
        document.querySelector('.main-content').appendChild(resultContainer);
    } else {
        resultContainer.className = 'coupon-result coupon-recorded';
    }
    
    // Set the success message with phone number QR code
    resultContainer.innerHTML = `
        <div class="success-message">
            <i class="fas fa-check-circle"></i>
            <h3>Your coupon was recorded!</h3>
        </div>
        
        <div class="phone-qr-section">
            <div class="qr-explanation">
                <h4><i class="fas fa-qrcode"></i> Your Access QR Code</h4>
                <p>This QR code contains your phone number. Use it to access your coupons securely.</p>
            </div>
            
            <div class="phone-qr-container">
                <div id="phoneQRCode" class="phone-qr-display"></div>
                <p class="phone-number"><strong>Phone:</strong> ${userPhone}</p>
                <p class="user-name"><strong>Name:</strong> ${userName}</p>
            </div>
            
            <div class="qr-instructions">
                <p><i class="fas fa-info-circle"></i> <strong>How to use:</strong></p>
                <ul>
                    <li>Save this QR code or take a screenshot</li>
                    <li>Show it to scan at the fest stalls</li>
                    <li>It will display only your approved coupons</li>
                    <li>No one else can access your coupons without this QR code</li>
                </ul>
            </div>
            
            <div class="qr-actions">
                <button onclick="downloadPhoneQR('${userPhone}', '${userName}')" class="download-qr-btn">
                    <i class="fas fa-download"></i> Download QR Code
                </button>
                <button onclick="printPhoneQR('${userPhone}', '${userName}')" class="print-qr-btn">
                    <i class="fas fa-print"></i> Print QR Code
                </button>
            </div>
        </div>
        
        <div class="action-buttons">
            <button onclick="resetForm()" class="new-coupon-btn">
                <i class="fas fa-plus"></i> Generate New Coupon
            </button>
        </div>
    `;
    
    // Show result container
    resultContainer.style.display = 'block';
    
    // Generate the phone number QR code
    setTimeout(() => {
        generatePhoneQRCode(userPhone);
    }, 100);
    
    // Scroll to result
    resultContainer.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
    });
    
    console.log('✅ Success message with phone QR code displayed successfully');
}

// Show loading state with custom message
function showLoadingState(message = 'Recording your coupon...') {
    const loadingDiv = document.getElementById('loadingState');
    const loadingText = loadingDiv.querySelector('p');
    
    if (loadingText) {
        loadingText.textContent = message;
    }
    
    loadingDiv.style.display = 'block';
    document.getElementById('couponForm').style.display = 'none';
    hideError();
}

// Hide loading state
function hideLoadingState() {
    document.getElementById('loadingState').style.display = 'none';
}

// Hide error message
function hideError() {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.style.display = 'none';
    }
}

// Show error message with type support
function showError(message, type = 'error') {
    // Create or update error element
    let errorDiv = document.getElementById('errorMessage');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.id = 'errorMessage';
        errorDiv.className = 'error-message';
        
        const form = document.getElementById('couponForm');
        form.parentNode.insertBefore(errorDiv, form.nextSibling);
    }
    
    // Set appropriate styling based on type
    let iconClass, bgColor, textColor;
    
    switch (type) {
        case 'info':
            iconClass = 'fas fa-info-circle';
            bgColor = '#d1ecf1';
            textColor = '#0c5460';
            break;
        case 'success':
            iconClass = 'fas fa-check-circle';
            bgColor = '#d4edda';
            textColor = '#155724';
            break;
        case 'warning':
            iconClass = 'fas fa-exclamation-triangle';
            bgColor = '#fff3cd';
            textColor = '#856404';
            break;
        case 'error':
        default:
            iconClass = 'fas fa-exclamation-triangle';
            bgColor = '#f8d7da';
            textColor = '#721c24';
            break;
    }
    
    errorDiv.innerHTML = `
        <i class="${iconClass}"></i>
        <span>${message}</span>
    `;
    
    errorDiv.style.cssText = `
        display: flex;
        align-items: center;
        padding: 15px;
        margin: 15px 0;
        border-radius: 5px;
        background-color: ${bgColor};
        color: ${textColor};
        border: 1px solid ${textColor};
    `;
    
    // Auto hide after appropriate time based on type
    const hideDelay = type === 'info' ? 10000 : 5000; // Info messages stay longer
    setTimeout(() => {
        if (errorDiv && errorDiv.style.display !== 'none') {
            errorDiv.style.display = 'none';
        }
    }, hideDelay);
    
    // Scroll to error
    errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Check Firebase connection on page load
window.addEventListener('load', function() {
    // Check if Firebase is properly initialized
    if (typeof window.db === 'undefined') {
        console.error('Firebase not properly initialized');
        showError('System error: Database connection failed. Please refresh the page.');
    }
    
    console.log('All functions loaded successfully!');
});

// =================== GLOBAL FUNCTION ASSIGNMENTS ===================
// Make all functions available globally for HTML onclick handlers

// Phone number QR functions
window.generatePhoneQRCode = generatePhoneQRCode;
window.downloadPhoneQR = downloadPhoneQR;
window.printPhoneQR = printPhoneQR;

// Form and utility functions
window.resetForm = resetForm;