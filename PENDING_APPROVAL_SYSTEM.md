# Pending Approval System - Documentation

## Overview
The digital coupon system has been updated to implement a **pending approval architecture** where coupon details are only stored in the main database after admin approval. Rejected coupons are NOT stored in the main database.

## Architecture Changes

### Database Collections

1. **pending_coupons** (New Collection)
   - All new coupon submissions are stored here first
   - Requires admin approval before moving to main collection
   - Contains pending transaction data awaiting review

2. **coupons** (Main Collection) 
   - Only approved coupons are stored here
   - These coupons are active and can be used
   - Rejected coupons never reach this collection

3. **rejection_logs** (Optional Audit Collection)
   - Stores rejection reasons for audit purposes
   - Does NOT contain actual coupon data
   - Only metadata about rejected transactions

## Workflow

### Student Submission
1. Student fills out coupon form
2. Makes UPI payment or hand cash payment  
3. After 2-minute timer expires, shows "Your coupon recorded" message
4. **Coupon data is saved to `pending_coupons` collection** (not main database)
5. Student sees success message but coupon needs admin approval

### Admin Approval Process
1. Admin logs into dashboard
2. Goes to "Payment Verification" tab
3. Sees all pending transactions from `pending_coupons` collection
4. Can filter by payment type, date, etc.
5. For each transaction, admin can:
   - **APPROVE**: Moves coupon to main `coupons` collection & deletes from pending
   - **REJECT**: Permanently deletes from pending collection (NOT stored in main DB)

## Key Benefits

✅ **Clean Main Database**: Only approved, valid coupons in main collection
✅ **No Rejected Data**: Rejected submissions are completely removed
✅ **Admin Control**: Full review process before final storage
✅ **Audit Trail**: Optional rejection logs for compliance
✅ **User Experience**: Students still see success message immediately

## Technical Implementation

### Student Side Changes
- `savePendingCouponToFirebase()` - Saves to pending collection
- `autoGenerateCouponsAfterTimer()` - Uses pending approval workflow
- `showCouponRecordedMessage()` - Simple success message only

### Admin Side Changes  
- `loadTransactions()` - Loads from `pending_coupons` collection
- `approveTransaction()` - Moves to main collection & deletes from pending
- `rejectTransaction()` - Deletes from pending (no main DB storage)
- Enhanced filtering and status management

### Database Operations

**Approval Process:**
```javascript
// 1. Add to main collection
await firebase.firestore().collection('coupons').add(approvedData);

// 2. Delete from pending collection  
await firebase.firestore().collection('pending_coupons').doc(id).delete();
```

**Rejection Process:**
```javascript
// 1. Optional: Log rejection reason
await firebase.firestore().collection('rejection_logs').add(rejectionData);

// 2. Delete from pending (no main DB storage)
await firebase.firestore().collection('pending_coupons').doc(id).delete();
```

## Admin Interface

The verification tab shows:
- Transaction ID, student details, payment info
- Submission timestamp  
- **Approve** button (green) - Moves to main DB
- **Reject** button (red) - Permanently deletes
- Clear workflow status indicators

## Security & Data Integrity

- **Two-stage verification**: Pending → Approved → Active
- **No direct main DB writes**: All go through pending first
- **Admin authentication**: Only authorized admins can approve/reject
- **Permanent rejection**: Rejected data is not stored anywhere in main system
- **Audit compliance**: Optional rejection logging for compliance

## Migration Notes

- Existing coupons in main collection remain unchanged
- New submissions automatically use pending approval workflow
- Admin dashboard updated to handle pending-only verification
- Student experience improved with simplified success messaging

---

**Result**: "if admin rejects then dont store the details in data base and until approval dont store in database" ✅ IMPLEMENTED