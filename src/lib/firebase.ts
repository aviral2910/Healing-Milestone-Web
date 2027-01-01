import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyC6vWyFJlYp6v0LXdfp58ky9avazsjRM9Q",
  projectId: "healingmilestones-6d4ef",
  authDomain: "healingmilestones-6d4ef.firebaseapp.com",
  storageBucket: "healingmilestones-6d4ef.firebasestorage.app",
  messagingSenderId: "507010116072",
  appId: "1:507010116072:web:a21165283fcc477a5cdc5d",
  measurementId: "G-JTCGGV11NW",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { app, db, auth, googleProvider };
