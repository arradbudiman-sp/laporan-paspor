import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCJHq10EDWH-d0cgNoQHHKQWyjjVpdYW1I",
  authDomain: "laporan-paspor.firebaseapp.com",
  projectId: "laporan-paspor",
  storageBucket: "laporan-paspor.firebasestorage.app",
  messagingSenderId: "12040234229",
  appId: "1:12040234229:web:03c9adde35901c6eb2d1bc",
  measurementId: "G-33S0EGLBBB"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

export { db };
