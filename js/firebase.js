import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCL4meJ08xYh-9BCYGBzMqSVbseb6brntE",
  authDomain: "assignment-3-c4cd3.firebaseapp.com",
  databaseURL: "https://assignment-3-c4cd3-default-rtdb.firebaseio.com",
  projectId: "assignment-3-c4cd3",
  storageBucket: "assignment-3-c4cd3.firebasestorage.app",
  messagingSenderId: "678849298151",
  appId: "1:678849298151:web:934c1a4ed38657969cac42"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const database = getDatabase(app);
