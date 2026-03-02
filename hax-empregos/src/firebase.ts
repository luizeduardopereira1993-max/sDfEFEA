import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAOl0z9mL-WClg8IMn-G-GrO8VnpB7uZXo",
  authDomain: "haxempregos.firebaseapp.com",
  projectId: "haxempregos",
  storageBucket: "haxempregos.firebasestorage.app",
  messagingSenderId: "610717611744",
  appId: "1:610717611744:web:96024d07eac2d20ace4285"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
