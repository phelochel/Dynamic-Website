import { auth } from "./firebase.js";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const form = document.querySelector("#login-form");
const errorMessage = document.querySelector("#login-error");
const submitButton = form.querySelector('button[type="submit"]');

onAuthStateChanged(auth, (user) => {
  if (user) window.location.replace("admin.html");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";

  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.replace("admin.html");
  } catch (error) {
    errorMessage.textContent = error.message || "Sign-in failed. Check your email and password.";
    errorMessage.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});
