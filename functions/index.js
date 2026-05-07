const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

exports.setAdminClaims = functions.https.onCall(async (data, context) => {
  // Only owners can set custom claims
  if (!context.auth || context.auth.token.role !== 'owner') {
    throw new functions.https.HttpsError('permission-denied', 'Only owners can set admin claims.');
  }
  const { uid, role } = data;
  if (!uid || !role) {
    throw new functions.https.HttpsError('invalid-argument', 'uid and role are required.');
  }
  await admin.auth().setCustomUserClaims(uid, { role });
  return { success: true };
});
