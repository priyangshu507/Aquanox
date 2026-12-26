import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCVZauv2qx6cPLRkazMjRDfjMhaGpAHraw",
  authDomain: "aquanox-c8956.firebaseapp.com",
  projectId: "aquanox-c8956",
  storageBucket: "aquanox-c8956.appspot.com",
  messagingSenderId: "243124130122",
  appId: "1:243124130122:web:39eeee2984f1933899b1b3"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
