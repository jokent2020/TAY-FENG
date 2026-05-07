import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: "tayfeng-travel",
  appId: "1:71538903356:web:2e49e273bc06f62e997639",
  storageBucket: "tayfeng-travel.firebasestorage.app",
  apiKey: "AIzaSyAaFhTOOOl5O54cFsEHeJxunr73ftxZ-BU",
  authDomain: "tayfeng-travel.firebaseapp.com",
  messagingSenderId: "71538903356",
  measurementId: "G-LQLHWEEB8N"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
