import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import "firebase/compat/firestore";

// Configuration for Live Market Firebase Project
const firebaseConfig = {
  apiKey: "AIzaSyDRE5FoMzMXyxUlsIg0xa20Nv0qyn86zYw",
  authDomain: "studio-6374350062-2d3c6.firebaseapp.com",
  projectId: "studio-6374350062-2d3c6",
  storageBucket: "studio-6374350062-2d3c6.firebasestorage.app",
  messagingSenderId: "683105705163",
  appId: "1:683105705163:web:5761f8e9980a6942fe0f4e"
};

// Initialize Firebase using the standard namespaced SDK pattern (v8 compatible)
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

export { auth, db };