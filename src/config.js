// Firebase web config (this is public by design; access is controlled by the security rules).
export const firebaseConfig = {
  apiKey: "AIzaSyAGFoiomL0AoFJonX6DF0QZSE-pkscSX7Q",
  authDomain: "jihyunmath.firebaseapp.com",
  projectId: "jihyunmath",
  storageBucket: "jihyunmath.firebasestorage.app",
  messagingSenderId: "1044396631342",
  appId: "1:1044396631342:web:9845e2aec65ef4e93586bf"
};
// Set by the local test build only: talk to the Firebase emulators instead of the real project.
export const EMU = (typeof __EMU__ !== 'undefined' && __EMU__) || '';
