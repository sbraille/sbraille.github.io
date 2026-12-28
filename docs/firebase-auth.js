// SBraille Unified Permanent Account Module for sbraille.github.io
// Uses the exact same Firebase project & Firestore database as sbraille.ai.studio,
// Windows (.exe), Linux (.AppImage/.deb), macOS (.dmg), and Android (.apk).
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  isSignInWithEmailLink,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const FIREBASE_CONFIG = {
  projectId: "gold-bliss-txq1s",
  appId: "1:653258322454:web:fc20777fb02b6558af3b37",
  apiKey: "AIzaSyDbEapPu3D0-qQuAMaC4wXc8weJWjLE-YU",
  authDomain: "gold-bliss-txq1s.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-sbraille-50ed9f5c-0b72-45f0-9b00-9b97a930c889",
  storageBucket: "gold-bliss-txq1s.firebasestorage.app",
  messagingSenderId: "653258322454",
};

const PENDING_EMAIL_LINK_KEY = "sbraille_pending_email_link_v1";
const PENDING_SIGNUP_PROFILE_KEY = "sbraille_pending_signup_profile_v1";
const API_BASE = "https://sbraille-1.ai.studio";
const ADMIN_SESSION_KEY = "sbraille_web_admin_session_v1";

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// Keep every signed-in user remembered permanently across reloads and restarts
setPersistence(auth, browserLocalPersistence).catch(() => {});

function getSafeContinueUrl() {
  try {
    const origin = window.location.origin;
    const host = (window.location.hostname || "").toLowerCase();
    if (
      origin.startsWith("https://") &&
      (host === "sbraille.github.io" || host === "sbraille.ai.studio" || host === "sbraille-1.ai.studio")
    ) {
      return `${origin}/`;
    }
  } catch {}
  return "https://sbraille.github.io/";
}

function savePendingLinkEmail(email) {
  const clean = (email || "").trim().toLowerCase();
  if (!clean) return;
  try { sessionStorage.setItem(PENDING_EMAIL_LINK_KEY, clean); } catch {}
  try { localStorage.setItem(PENDING_EMAIL_LINK_KEY, clean); } catch {}
}

function readPendingLinkEmail() {
  try {
    const s = (sessionStorage.getItem(PENDING_EMAIL_LINK_KEY) || "").trim();
    if (s) return s;
  } catch {}
  try {
    return (localStorage.getItem(PENDING_EMAIL_LINK_KEY) || "").trim();
  } catch {}
  return "";
}

function clearPendingLinkEmail() {
  try { sessionStorage.removeItem(PENDING_EMAIL_LINK_KEY); } catch {}
  try { localStorage.removeItem(PENDING_EMAIL_LINK_KEY); } catch {}
}

function savePendingSignupProfile(profile) {
  try {
    const serialized = JSON.stringify(profile);
    sessionStorage.setItem(PENDING_SIGNUP_PROFILE_KEY, serialized);
    localStorage.setItem(PENDING_SIGNUP_PROFILE_KEY, serialized);
  } catch {}
}

function readPendingSignupProfile(email) {
  try {
    const raw =
      sessionStorage.getItem(PENDING_SIGNUP_PROFILE_KEY) ||
      localStorage.getItem(PENDING_SIGNUP_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (
      email &&
      parsed.email &&
      String(parsed.email).trim().toLowerCase() !== String(email).trim().toLowerCase()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearPendingSignupProfile() {
  try { sessionStorage.removeItem(PENDING_SIGNUP_PROFILE_KEY); } catch {}
  try { localStorage.removeItem(PENDING_SIGNUP_PROFILE_KEY); } catch {}
}

function friendlyError(err) {
  const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead, or use Forgot password.";
    case "auth/weak-password":
      return "Please choose a password with at least 6 characters.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please check your details and try again.";
    case "auth/too-many-requests":
      return "Too many attempts right now. Please wait a few minutes and try again.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support on WhatsApp (+92 300 5155202).";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in window. Please allow popups for this site and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled yet. Please try Google sign-in or Email & Password.";
    case "auth/unauthorized-continue-uri":
    case "auth/invalid-continue-uri":
      return "This website address is not authorized for email links yet. Add sbraille.github.io in Firebase Authorized domains, or sign in with Google.";
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "That sign-in link has expired or was already used. Please request a fresh link.";
    case "auth/network-request-failed":
      return "Unable to reach the sign-in service. Please check your internet connection and try again.";
    default:
      return err && err.message && !String(err.message).startsWith("Firebase:")
        ? String(err.message)
        : "Unable to complete sign-in right now. Please check your connection and try again.";
  }
}

async function ensureCloudProfile(user, signupProfile = null) {
  if (!user || !user.emailVerified) return;
  const uid = String(user.uid || "").replace(/[^a-zA-Z0-9_-]/g, "");
  const email = String(user.email || "").trim().toLowerCase().slice(0, 140);
  if (!uid || !email) return;

  const displayName = String(
    (signupProfile && signupProfile.fullName) || user.displayName || email.split("@")[0] || "SBraille User"
  )
    .trim()
    .slice(0, 120);
  const providerLabel = getProviderLabel(user);
  const nowIso = new Date().toISOString().slice(0, 40);

  // 1) Legacy /users/{uid} cloud profile
  try {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        displayName: displayName || "SBraille User",
        lastActiveDocId: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking: Workspace will also ensure profile exists on open
  }

  // 2) Permanent /user_directory/{uid} record so Admin Panel never loses a user
  try {
    const dirRef = doc(db, "user_directory", uid);
    const dirSnap = await getDoc(dirRef);
    const countryCode = String((signupProfile && signupProfile.countryCode) || "+92").trim().slice(0, 12);
    const whatsappDigits = String((signupProfile && signupProfile.whatsappNumber) || "")
      .replace(/[^\d+]/g, "")
      .slice(0, 24);
    const fullWhatsapp =
      whatsappDigits.length >= 6
        ? whatsappDigits.startsWith("+")
          ? whatsappDigits
          : `${countryCode.replace(/[^\d+]/g, "")}${whatsappDigits.replace(/^0+/, "")}`
        : "";
    const city = String((signupProfile && signupProfile.city) || "").trim().slice(0, 80);
    const country = String((signupProfile && signupProfile.country) || "").trim().slice(0, 80);
    const cityCountry = [city, country].filter(Boolean).join(", ").slice(0, 140);
    const username = String((signupProfile && signupProfile.username) || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "")
      .slice(0, 64);
    const gender = String((signupProfile && signupProfile.gender) || "").trim().slice(0, 24);
    const dateOfBirth = String((signupProfile && signupProfile.dateOfBirth) || "").trim().slice(0, 16);
    const accountType = String((signupProfile && signupProfile.accountType) || "Individual / Personal")
      .trim()
      .slice(0, 80);
    const organizationName = String((signupProfile && signupProfile.organizationName) || "").trim().slice(0, 140);

    if (!dirSnap.exists()) {
      await setDoc(dirRef, {
        ownerId: uid,
        email,
        fullName: displayName,
        username,
        countryCode,
        whatsappNumber: whatsappDigits,
        fullWhatsapp: fullWhatsapp.slice(0, 36),
        gender,
        dateOfBirth,
        city,
        country,
        cityCountry,
        accountType,
        organizationName,
        providerLabel: String(providerLabel || "Firebase").slice(0, 64),
        profileId: "personal-trial",
        status: "active",
        proUpgradeStatus: "none",
        proUpgradeMessage: "",
        durationValue: 1,
        durationUnit: "unlimited",
        accessExpiresAt: "",
        accessCode: "",
        banReason: "",
        adminNotes: `Registered via ${providerLabel} on sbraille.github.io.`.slice(0, 500),
        lastPlatform: "sbraille.github.io",
        maxBrailleDisplayCells: 32,
        maxPagesPerDocument: 10,
        sessionCount: 1,
        lastActiveAt: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = dirSnap.data() || {};
      const nextCount = Math.min(1000000, Math.max(1, Number(existing.sessionCount || 0) + 1));
      await updateDoc(dirRef, {
        fullName: String(existing.fullName || displayName).slice(0, 120),
        username: String(existing.username || username).slice(0, 64),
        countryCode: String(existing.countryCode || countryCode).slice(0, 12),
        whatsappNumber: String(existing.whatsappNumber || whatsappDigits).slice(0, 24),
        fullWhatsapp: String(existing.fullWhatsapp || fullWhatsapp).slice(0, 36),
        gender: String(existing.gender || gender).slice(0, 24),
        dateOfBirth: String(existing.dateOfBirth || dateOfBirth).slice(0, 16),
        city: String(existing.city || city).slice(0, 80),
        country: String(existing.country || country).slice(0, 80),
        cityCountry: String(existing.cityCountry || cityCountry).slice(0, 140),
        accountType: String(existing.accountType || accountType).slice(0, 80),
        organizationName: String(existing.organizationName || organizationName).slice(0, 140),
        providerLabel: String(providerLabel || existing.providerLabel || "Firebase").slice(0, 64),
        lastPlatform: "sbraille.github.io",
        sessionCount: nextCount,
        lastActiveAt: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Retry automatically on next sign-in or page load
  }
}

function getProviderLabel(user) {
  const pid = (user && user.providerData && user.providerData[0] && user.providerData[0].providerId) || "";
  if (pid === "google.com") return "Google";
  if (pid === "password") return "Email & Password";
  return "Email Link";
}

function initAuthPanel() {
  const formsView = document.getElementById("auth-forms-view");
  const signedInView = document.getElementById("auth-signed-in-view");
  if (!formsView || !signedInView) return;

  const feedbackEl = document.getElementById("auth-feedback");
  const liveEl = document.getElementById("live-status");
  const welcomeUserEl = document.getElementById("auth-welcome-user");
  const userMetaEl = document.getElementById("auth-user-meta");
  const primaryAuthWrap = document.getElementById("auth-primary-controls");
  const googleBtn = document.getElementById("google-signin-btn");

  const cardHeadingEl = document.getElementById("auth-card-heading");
  const cardSubtitleEl = document.getElementById("auth-card-subtitle");
  const launchWorkspaceBtn = document.getElementById("auth-launch-workspace-btn");
  const panelSignin = document.getElementById("panel-signin");
  const panelSignup = document.getElementById("panel-signup");
  const panelLink = document.getElementById("panel-email-link");
  const panelAdmin = document.getElementById("panel-admin");
  const panelReset = document.getElementById("panel-reset");
  const panelVerify = document.getElementById("panel-verify");
  const panelCompleteLink = document.getElementById("panel-complete-link");
  const openSignupBtn = document.getElementById("open-signup-btn");
  const openEmailLinkBtn = document.getElementById("open-email-link-btn");
  const openAdminLoginBtn = document.getElementById("open-admin-login-btn");
  const adminUsernameInput = document.getElementById("admin-login-username");
  const adminPasswordInput = document.getElementById("admin-login-password");

  const signinEmail = document.getElementById("signin-email");
  const signinPass = document.getElementById("signin-password");
  const signupName = document.getElementById("signup-name");
  const signupUsername = document.getElementById("signup-username");
  const checkUsernameBtn = document.getElementById("check-username-btn");
  const usernameStatusEl = document.getElementById("signup-username-status");
  const usernameSuggestionsEl = document.getElementById("signup-username-suggestions");
  const signupCountryCode = document.getElementById("signup-country-code");
  const signupWhatsapp = document.getElementById("signup-whatsapp");
  const signupGender = document.getElementById("signup-gender");
  const signupDob = document.getElementById("signup-dob");
  const signupCity = document.getElementById("signup-city");
  const signupCountry = document.getElementById("signup-country");
  const signupRole = document.getElementById("signup-role");
  const signupOrg = document.getElementById("signup-org");
  const signupEmail = document.getElementById("signup-email");
  const signupPass = document.getElementById("signup-password");
  const signupConfirm = document.getElementById("signup-confirm");

  if (signupDob) {
    try {
      signupDob.max = new Date().toISOString().split("T")[0];
    } catch {}
  }
  const linkEmail = document.getElementById("link-email");
  const resetEmail = document.getElementById("reset-email");
  const completeLinkEmail = document.getElementById("complete-link-email");
  const verifyTargetEmail = document.getElementById("verify-target-email");
  const ruleLen = document.getElementById("pw-rule-length");
  const ruleMatch = document.getElementById("pw-rule-match");
  const captchaLabel = document.getElementById("signup-captcha-label");
  const captchaInput = document.getElementById("signup-captcha-answer");
  const refreshCaptchaBtn = document.getElementById("refresh-captcha-btn");

  let currentMode = "signin";
  let busy = false;
  let pendingVerifyUser = null;
  let challengeToken = "";
  let challengeFallbackExpected = null;
  let resendCooldown = 0;
  let resendTimer = null;

  function announce(msg) {
    if (!liveEl || !msg) return;
    liveEl.textContent = "";
    window.setTimeout(() => {
      liveEl.textContent = msg;
    }, 40);
  }

  function setFeedback(msg, kind) {
    if (!feedbackEl) return;
    feedbackEl.textContent = msg || "";
    feedbackEl.className = "auth-status" + (kind === "ok" ? " auth-status-ok" : kind === "err" ? " auth-status-err" : "");
    if (kind === "err") {
      feedbackEl.setAttribute("role", "alert");
    } else {
      feedbackEl.setAttribute("role", "status");
    }
    if (msg) announce(msg);
  }

  function setBusy(nextBusy) {
    busy = nextBusy;
    const buttons = formsView.querySelectorAll("button[type='submit'], #google-signin-btn, #verify-check-btn, #verify-resend-btn");
    buttons.forEach((btn) => {
      btn.disabled = nextBusy;
    });
  }

  function setInvalid(el, isInvalid) {
    if (!el) return;
    if (isInvalid) {
      el.setAttribute("aria-invalid", "true");
    } else {
      el.removeAttribute("aria-invalid");
    }
  }

  function clearAllInvalid() {
    formsView.querySelectorAll("[aria-invalid='true']").forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function updatePasswordRules() {
    const pw = (signupPass && signupPass.value) || "";
    const cf = (signupConfirm && signupConfirm.value) || "";
    if (ruleLen) ruleLen.classList.toggle("is-met", pw.length >= 6);
    if (ruleMatch) ruleMatch.classList.toggle("is-met", cf.length > 0 && pw === cf);
  }

  async function loadMathChallenge(announceFresh) {
    if (!captchaLabel) return;
    captchaLabel.textContent = "Math check: loading question...";
    if (captchaInput) captchaInput.value = "";
    try {
      const res = await fetch(`${API_BASE}/api/user/math-challenge`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.challengeToken && data.questionText) {
        challengeToken = String(data.challengeToken);
        challengeFallbackExpected = null;
        captchaLabel.textContent = `Math check: ${data.questionText}`;
        if (announceFresh) announce(`New math question: ${data.questionText}`);
        return;
      }
      throw new Error("unavailable");
    } catch {
      const a = 4 + Math.floor(Math.random() * 11);
      const b = 2 + Math.floor(Math.random() * 8);
      const q = `What is ${a} plus ${b}?`;
      challengeToken = "";
      challengeFallbackExpected = String(a + b);
      captchaLabel.textContent = `Math check: ${q}`;
      if (announceFresh) announce(`New math question: ${q}`);
    }
  }

  async function verifyMathChallengeAnswer() {
    const cleanAns = ((captchaInput && captchaInput.value) || "").trim();
    if (!cleanAns) {
      setInvalid(captchaInput, true);
      setFeedback("Please answer the math check question before creating your account.", "err");
      if (captchaInput) captchaInput.focus();
      return false;
    }
    if (challengeToken) {
      try {
        const res = await fetch(`${API_BASE}/api/user/verify-math-challenge`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challengeToken, challengeAnswer: cleanAns }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (data.newChallenge && data.newChallenge.challengeToken && data.newChallenge.questionText) {
            challengeToken = String(data.newChallenge.challengeToken);
            challengeFallbackExpected = null;
            if (captchaLabel) captchaLabel.textContent = `Math check: ${data.newChallenge.questionText}`;
            if (captchaInput) captchaInput.value = "";
          } else {
            await loadMathChallenge(false);
          }
          setInvalid(captchaInput, true);
          setFeedback(data.error || "That answer was not right. Please solve the new math question.", "err");
          if (captchaInput) captchaInput.focus();
          return false;
        }
        return true;
      } catch {
        setInvalid(captchaInput, true);
        setFeedback("Could not verify the math check right now. Please check your internet connection.", "err");
        return false;
      }
    }
    if (challengeFallbackExpected !== null && cleanAns !== challengeFallbackExpected) {
      await loadMathChallenge(false);
      setInvalid(captchaInput, true);
      setFeedback("That answer was not right. Please solve the new math question.", "err");
      if (captchaInput) captchaInput.focus();
      return false;
    }
    return true;
  }

  function startResendCooldown() {
    const btn = document.getElementById("verify-resend-btn");
    resendCooldown = 30;
    if (resendTimer) window.clearInterval(resendTimer);
    const updateLabel = () => {
      if (!btn) return;
      if (resendCooldown > 0) {
        btn.disabled = true;
        btn.textContent = `Resend in ${resendCooldown}s`;
      } else {
        btn.disabled = false;
        btn.textContent = "Resend email";
        if (resendTimer) {
          window.clearInterval(resendTimer);
          resendTimer = null;
        }
      }
    };
    updateLabel();
    resendTimer = window.setInterval(() => {
      resendCooldown = Math.max(0, resendCooldown - 1);
      updateLabel();
    }, 1000);
  }

  function showMode(mode, focusTarget) {
    currentMode = mode;
    clearAllInvalid();
    const showPrimary = mode === "signin";
    if (primaryAuthWrap) primaryAuthWrap.hidden = !showPrimary;
    if (panelSignin) panelSignin.hidden = mode !== "signin";
    if (panelSignup) panelSignup.hidden = mode !== "signup";
    if (panelLink) panelLink.hidden = mode !== "email-link";
    if (panelAdmin) panelAdmin.hidden = mode !== "admin";
    if (panelReset) panelReset.hidden = mode !== "reset";
    if (panelVerify) panelVerify.hidden = mode !== "verify";
    if (panelCompleteLink) panelCompleteLink.hidden = mode !== "complete-link";

    if (cardHeadingEl) {
      if (mode === "admin") cardHeadingEl.textContent = "Admin Login";
      else if (mode === "signup") cardHeadingEl.textContent = "Sign up for SBraille";
      else if (mode === "email-link") cardHeadingEl.textContent = "Email link sign-in";
      else if (mode === "reset") cardHeadingEl.textContent = "Reset password";
      else cardHeadingEl.textContent = "Sign in to SBraille";
    }
    if (cardSubtitleEl) {
      if (mode === "admin") cardSubtitleEl.textContent = "Enter your administrator username and password.";
      else if (mode === "signup") cardSubtitleEl.textContent = "Create one free account for all your devices.";
      else cardSubtitleEl.textContent = "Use one account across web, Windows, Linux, macOS, and Android.";
    }

    if (mode === "signup" && !challengeToken && challengeFallbackExpected === null) {
      loadMathChallenge(false);
    }

    if (focusTarget) {
      window.setTimeout(() => focusTarget.focus(), 50);
    }
  }

  function renderAdminSignedIn(username) {
    formsView.hidden = true;
    signedInView.hidden = false;
    if (cardHeadingEl) cardHeadingEl.textContent = "Admin Session Active";
    if (cardSubtitleEl) cardSubtitleEl.textContent = "Signed in with administrator privileges.";
    if (welcomeUserEl) welcomeUserEl.textContent = `Signed in as Administrator (${username})`;
    if (userMetaEl) userMetaEl.textContent = "Username login · Ready to open the SBraille Admin Panel.";
    if (launchWorkspaceBtn) {
      launchWorkspaceBtn.href = `${API_BASE}/?admin=1`;
      launchWorkspaceBtn.textContent = "Open Admin Panel";
    }
    announce(`Signed in as administrator ${username}.`);
  }

  function renderSignedIn(user) {
    formsView.hidden = true;
    signedInView.hidden = false;
    const name = (user.displayName || "").trim() || (user.email ? user.email.split("@")[0] : "SBraille User");
    if (welcomeUserEl) {
      welcomeUserEl.textContent = `Signed in as ${name}`;
    }
    if (userMetaEl) {
      userMetaEl.textContent = `${user.email || ""} · ${getProviderLabel(user)} · Synced across sbraille.github.io & SBraille Web`;
    }
    announce(`Signed in to SBraille as ${name}. Your account is remembered on this device.`);
  }

  function renderSignedOut() {
    signedInView.hidden = true;
    formsView.hidden = false;
  }

  async function finalizeVerifiedUser(user) {
    const pendingProfile = readPendingSignupProfile(user.email || "");
    await ensureCloudProfile(user, pendingProfile);
    // Warm up session/profile check with the live server in background (non-blocking)
    try {
      const idToken = await user.getIdToken();
      const bodyPayload = { deviceInfo: { deviceName: "sbraille.github.io" } };
      if (pendingProfile) {
        bodyPayload.signupProfile = pendingProfile;
      }
      fetch(`${API_BASE}/api/user/firebase-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(bodyPayload),
      })
        .then((res) => {
          if (res.ok && pendingProfile) clearPendingSignupProfile();
        })
        .catch(() => {});
    } catch {}
    renderSignedIn(user);
  }

  // Secondary account mode buttons (Sign Up, Email Link, Admin Login)
  if (openSignupBtn) {
    openSignupBtn.addEventListener("click", () => {
      setFeedback("", "");
      showMode("signup", document.getElementById("signup-heading") || signupName);
      announce("Opened Sign Up form.");
    });
  }
  if (openEmailLinkBtn) {
    openEmailLinkBtn.addEventListener("click", () => {
      setFeedback("", "");
      showMode("email-link", linkEmail);
      announce("Opened Email Link sign-in.");
    });
  }
  if (openAdminLoginBtn) {
    openAdminLoginBtn.addEventListener("click", () => {
      setFeedback("", "");
      showMode("admin", adminUsernameInput);
      announce("Opened Admin Login.");
    });
  }

  // Dedicated Admin Login (Username + Password only — NO forgot password or sign up)
  if (panelAdmin) {
    panelAdmin.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const usernameVal = ((adminUsernameInput && adminUsernameInput.value) || "").trim();
      const passVal = (adminPasswordInput && adminPasswordInput.value) || "";
      if (!usernameVal) {
        setInvalid(adminUsernameInput, true);
        setFeedback("Please enter your administrator username.", "err");
        if (adminUsernameInput) adminUsernameInput.focus();
        return;
      }
      if (!passVal) {
        setInvalid(adminPasswordInput, true);
        setFeedback("Please enter your administrator password.", "err");
        if (adminPasswordInput) adminPasswordInput.focus();
        return;
      }
      setBusy(true);
      setFeedback("", "");
      try {
        const res = await fetch(`${API_BASE}/api/admin/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: usernameVal, password: passVal }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.token) {
          setInvalid(adminPasswordInput, true);
          setFeedback(data.error || "Invalid administrator username or password.", "err");
          return;
        }
        try {
          sessionStorage.setItem(
            ADMIN_SESSION_KEY,
            JSON.stringify({
              token: data.token,
              username: data.username || usernameVal,
              expiresAt: data.expiresAt || "",
            })
          );
        } catch {}
        if (adminPasswordInput) adminPasswordInput.value = "";
        setFeedback("Admin login successful.", "ok");
        renderAdminSignedIn(data.username || usernameVal);
      } catch {
        setFeedback("Unable to reach the admin sign-in server. Please check your internet connection.", "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Password show/hide toggles
  formsView.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIds = (btn.getAttribute("data-toggle-password") || "").split(",").map((s) => s.trim()).filter(Boolean);
      const nextPressed = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", nextPressed ? "true" : "false");
      btn.textContent = nextPressed ? "Hide" : "Show";
      btn.setAttribute("aria-label", nextPressed ? "Hide password" : "Show password");
      targetIds.forEach((id) => {
        const input = document.getElementById(id);
        if (input) input.type = nextPressed ? "text" : "password";
      });
    });
  });

  if (signupPass) signupPass.addEventListener("input", updatePasswordRules);
  if (signupConfirm) signupConfirm.addEventListener("input", updatePasswordRules);
  if (refreshCaptchaBtn) {
    refreshCaptchaBtn.addEventListener("click", () => {
      loadMathChallenge(true);
    });
  }

  function setUsernameStatus(msg, tone) {
    if (!usernameStatusEl) return;
    usernameStatusEl.textContent = msg || "";
    usernameStatusEl.className = "auth-username-status" + (tone === "ok" ? " is-ok" : tone === "warn" ? " is-warn" : "");
    if (msg) announce(msg);
  }

  function renderUsernameSuggestions(list) {
    if (!usernameSuggestionsEl) return;
    usernameSuggestionsEl.innerHTML = "";
    if (!Array.isArray(list) || list.length === 0) {
      usernameSuggestionsEl.hidden = true;
      return;
    }
    list.slice(0, 4).forEach((cand) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "auth-suggestion-btn";
      btn.textContent = String(cand);
      btn.addEventListener("click", () => {
        if (signupUsername) {
          signupUsername.value = String(cand);
          setInvalid(signupUsername, false);
        }
        usernameSuggestionsEl.hidden = true;
        setUsernameStatus(`Selected username: ${cand}`, "ok");
      });
      usernameSuggestionsEl.appendChild(btn);
    });
    usernameSuggestionsEl.hidden = false;
  }

  if (signupUsername) {
    signupUsername.addEventListener("input", () => {
      const cleaned = signupUsername.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
      if (signupUsername.value !== cleaned) signupUsername.value = cleaned;
      setUsernameStatus("", "");
      renderUsernameSuggestions([]);
    });
  }

  if (checkUsernameBtn) {
    checkUsernameBtn.addEventListener("click", async () => {
      const clean = ((signupUsername && signupUsername.value) || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, "");
      if (signupUsername) signupUsername.value = clean;
      if (clean.length < 3) {
        setInvalid(signupUsername, true);
        setUsernameStatus("Username must be at least 3 characters.", "warn");
        if (signupUsername) signupUsername.focus();
        return;
      }
      checkUsernameBtn.disabled = true;
      checkUsernameBtn.textContent = "...";
      renderUsernameSuggestions([]);
      try {
        const res = await fetch(
          `${API_BASE}/api/user/check-username?username=${encodeURIComponent(clean)}`,
          { cache: "no-store" }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setUsernameStatus(data.error || "Could not check username right now.", "warn");
          return;
        }
        if (data.available) {
          setInvalid(signupUsername, false);
          setUsernameStatus(`"${clean}" is available!`, "ok");
        } else {
          setInvalid(signupUsername, true);
          setUsernameStatus(data.message || `"${clean}" is already taken.`, "warn");
          renderUsernameSuggestions(data.suggestions || []);
        }
      } catch {
        setUsernameStatus("Could not reach server to check username right now.", "warn");
      } finally {
        checkUsernameBtn.disabled = false;
        checkUsernameBtn.textContent = "Check";
      }
    });
  }

  // Sync email across tabs conveniently
  [signinEmail, signupEmail, linkEmail, resetEmail].forEach((input) => {
    if (!input) return;
    input.addEventListener("blur", () => {
      const val = input.value.trim();
      if (!val) return;
      [signinEmail, signupEmail, linkEmail, resetEmail].forEach((other) => {
        if (other && !other.value.trim()) other.value = val;
      });
    });
  });

  const forgotBtn = document.getElementById("forgot-password-btn");
  if (forgotBtn) {
    forgotBtn.addEventListener("click", () => {
      setFeedback("", "");
      if (signinEmail && resetEmail && signinEmail.value.trim() && !resetEmail.value.trim()) {
        resetEmail.value = signinEmail.value.trim();
      }
      showMode("reset", resetEmail);
      announce("Switched to password reset.");
    });
  }

  document.querySelectorAll("[data-back-to-signin]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setFeedback("", "");
      showMode("signin", signinEmail);
    });
  });

  // Google Sign-In
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      if (busy) return;
      setBusy(true);
      setFeedback("", "");
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        setFeedback("Signed in with Google.", "ok");
        await finalizeVerifiedUser(cred.user);
      } catch (err) {
        const msg = friendlyError(err);
        if (msg) setFeedback(msg, "err");
        else setFeedback("Google sign-in window was closed.", "");
      } finally {
        setBusy(false);
      }
    });
  }

  // Email & Password Sign In
  if (panelSignin) {
    panelSignin.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const emailVal = (signinEmail.value || "").trim().toLowerCase();
      const passVal = signinPass.value || "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setInvalid(signinEmail, true);
        setFeedback("Please enter a valid email address.", "err");
        signinEmail.focus();
        return;
      }
      if (!passVal) {
        setInvalid(signinPass, true);
        setFeedback("Please enter your password.", "err");
        signinPass.focus();
        return;
      }
      setBusy(true);
      setFeedback("", "");
      try {
        const cred = await signInWithEmailAndPassword(auth, emailVal, passVal);
        await reload(cred.user);
        signinPass.value = "";
        if (!cred.user.emailVerified) {
          pendingVerifyUser = cred.user;
          if (verifyTargetEmail) verifyTargetEmail.textContent = cred.user.email || emailVal;
          showMode("verify", document.getElementById("verify-heading"));
          setFeedback("Please verify your email address before continuing.", "ok");
          return;
        }
        setFeedback("Signed in successfully.", "ok");
        await finalizeVerifiedUser(cred.user);
      } catch (err) {
        setInvalid(signinPass, true);
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Create Account
  if (panelSignup) {
    panelSignup.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const nameVal = (signupName.value || "").trim();
      const usernameVal = ((signupUsername && signupUsername.value) || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_.-]/g, "");
      const countryCodeVal = (signupCountryCode && signupCountryCode.value) || "+92";
      const whatsappVal = ((signupWhatsapp && signupWhatsapp.value) || "").trim();
      const whatsappDigits = whatsappVal.replace(/\D/g, "");
      const genderVal = (signupGender && signupGender.value) || "";
      const dobVal = (signupDob && signupDob.value) || "";
      const cityVal = ((signupCity && signupCity.value) || "").trim();
      const countryVal = (signupCountry && signupCountry.value) || "";
      const roleVal = (signupRole && signupRole.value) || "Individual / Personal";
      const orgVal = ((signupOrg && signupOrg.value) || "").trim();
      const emailVal = (signupEmail.value || "").trim().toLowerCase();
      const passVal = signupPass.value || "";
      const confirmVal = signupConfirm.value || "";

      if (nameVal.length < 2) {
        setInvalid(signupName, true);
        setFeedback("Please enter your full name.", "err");
        signupName.focus();
        return;
      }
      if (usernameVal.length < 3) {
        setInvalid(signupUsername, true);
        setFeedback("Please choose a username with at least 3 characters (letters, numbers, _, ., or -).", "err");
        if (signupUsername) signupUsername.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setInvalid(signupEmail, true);
        setFeedback("Please enter a valid email address.", "err");
        signupEmail.focus();
        return;
      }
      if (whatsappDigits.length < 6) {
        setInvalid(signupWhatsapp, true);
        setFeedback("Please enter a valid WhatsApp number (at least 6 digits).", "err");
        if (signupWhatsapp) signupWhatsapp.focus();
        return;
      }
      if (passVal.length < 6) {
        setInvalid(signupPass, true);
        setFeedback("Please choose a password with at least 6 characters.", "err");
        signupPass.focus();
        return;
      }
      if (passVal !== confirmVal) {
        setInvalid(signupConfirm, true);
        setFeedback("Passwords do not match. Please type the same password in both boxes.", "err");
        signupConfirm.focus();
        return;
      }

      setBusy(true);
      setFeedback("", "");
      try {
        const challengeOk = await verifyMathChallengeAnswer();
        if (!challengeOk) {
          return;
        }
        // Save profile details (never passwords) so they attach cleanly after email verification
        savePendingSignupProfile({
          email: emailVal,
          fullName: nameVal.slice(0, 120),
          username: usernameVal,
          countryCode: countryCodeVal,
          whatsappNumber: whatsappVal,
          gender: genderVal,
          dateOfBirth: dobVal,
          city: cityVal,
          country: countryVal,
          accountType: roleVal,
          organizationName: orgVal,
        });
        const cred = await createUserWithEmailAndPassword(auth, emailVal, passVal);
        try {
          await updateProfile(cred.user, { displayName: nameVal.slice(0, 120) });
        } catch {}
        let sent = false;
        try {
          await sendEmailVerification(cred.user, { url: getSafeContinueUrl() });
          sent = true;
        } catch {}
        signupPass.value = "";
        signupConfirm.value = "";
        if (captchaInput) captchaInput.value = "";
        updatePasswordRules();
        pendingVerifyUser = cred.user;
        if (verifyTargetEmail) verifyTargetEmail.textContent = emailVal;
        showMode("verify", document.getElementById("verify-heading"));
        startResendCooldown();
        setFeedback(
          sent
            ? `Account created! We sent a verification link to ${emailVal}. Open it in your inbox, then press "I Verified — Continue".`
            : `Account created for ${emailVal}. Press "Resend email" below to send your verification link.`,
          "ok"
        );
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Passwordless Email Link
  if (panelLink) {
    panelLink.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const emailVal = (linkEmail.value || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setInvalid(linkEmail, true);
        setFeedback("Please enter a valid email address to receive your sign-in link.", "err");
        linkEmail.focus();
        return;
      }
      setBusy(true);
      setFeedback("", "");
      try {
        await sendSignInLinkToEmail(auth, emailVal, {
          url: getSafeContinueUrl(),
          handleCodeInApp: true,
        });
        savePendingLinkEmail(emailVal);
        const btn = document.getElementById("link-submit-btn");
        if (btn) btn.textContent = "Send Another Sign-In Link";
        setFeedback(`Sign-in link sent to ${emailVal}. Open the email and double-tap the link to sign in automatically.`, "ok");
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Forgot Password
  if (panelReset) {
    panelReset.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const emailVal = (resetEmail.value || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setInvalid(resetEmail, true);
        setFeedback("Please enter your account email address.", "err");
        resetEmail.focus();
        return;
      }
      setBusy(true);
      setFeedback("", "");
      try {
        await sendPasswordResetEmail(auth, emailVal, { url: getSafeContinueUrl() });
        setFeedback(`If an account exists for ${emailVal}, we sent a password reset link. Check your inbox and Spam folder.`, "ok");
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Verify Email Step
  const verifyCheckBtn = document.getElementById("verify-check-btn");
  if (verifyCheckBtn) {
    verifyCheckBtn.addEventListener("click", async () => {
      if (busy) return;
      setBusy(true);
      setFeedback("", "");
      try {
        const user = auth.currentUser || pendingVerifyUser;
        if (!user) {
          showMode("signin", signinEmail);
          setFeedback("Please sign in with your email and password to continue.", "err");
          return;
        }
        await reload(user);
        if (!user.emailVerified) {
          setFeedback("Your email is not verified yet. Open the link in your inbox (check Spam or Junk), then try again.", "err");
          return;
        }
        setFeedback("Email verified! Welcome to SBraille.", "ok");
        await finalizeVerifiedUser(user);
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  const verifyResendBtn = document.getElementById("verify-resend-btn");
  if (verifyResendBtn) {
    verifyResendBtn.addEventListener("click", async () => {
      if (busy || resendCooldown > 0) return;
      setBusy(true);
      setFeedback("", "");
      try {
        const user = auth.currentUser || pendingVerifyUser;
        if (!user) {
          showMode("signin", signinEmail);
          setFeedback("Please sign in first to resend your verification email.", "err");
          return;
        }
        await sendEmailVerification(user, { url: getSafeContinueUrl() });
        startResendCooldown();
        setFeedback(`Sent a fresh verification link to ${user.email || "your email address"}.`, "ok");
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Cross-device Email Link completion
  if (panelCompleteLink) {
    panelCompleteLink.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      clearAllInvalid();
      const emailVal = (completeLinkEmail.value || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setInvalid(completeLinkEmail, true);
        setFeedback("Please enter the email address where you received the sign-in link.", "err");
        completeLinkEmail.focus();
        return;
      }
      setBusy(true);
      setFeedback("", "");
      try {
        const cred = await signInWithEmailLink(auth, emailVal, window.location.href);
        clearPendingLinkEmail();
        try { window.history.replaceState({}, document.title, window.location.pathname); } catch {}
        setFeedback("Signed in with Email Link!", "ok");
        await finalizeVerifiedUser(cred.user);
      } catch (err) {
        setFeedback(friendlyError(err), "err");
      } finally {
        setBusy(false);
      }
    });
  }

  // Sign Out (clears both standard account and Admin session)
  const signOutBtn = document.getElementById("auth-signout-btn");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", async () => {
      try { sessionStorage.removeItem(ADMIN_SESSION_KEY); } catch {}
      try {
        await signOut(auth);
      } catch {}
      if (launchWorkspaceBtn) {
        launchWorkspaceBtn.href = `${API_BASE}/`;
        launchWorkspaceBtn.textContent = "Open Web App";
      }
      renderSignedOut();
      showMode("signin");
      setFeedback("You have been signed out.", "ok");
    });
  }

  // Handle incoming passwordless sign-in link automatically on page load
  let incomingLinkHandled = false;
  if (isSignInWithEmailLink(auth, window.location.href)) {
    incomingLinkHandled = true;
    const savedEmail = readPendingLinkEmail();
    if (!savedEmail) {
      showMode("complete-link", completeLinkEmail);
      setFeedback("Enter the email address where you received the sign-in link to finish signing in.", "ok");
    } else {
      setBusy(true);
      signInWithEmailLink(auth, savedEmail, window.location.href)
        .then(async (cred) => {
          clearPendingLinkEmail();
          try { window.history.replaceState({}, document.title, window.location.pathname); } catch {}
          setFeedback("Signed in with Email Link!", "ok");
          await finalizeVerifiedUser(cred.user);
        })
        .catch((err) => {
          showMode("complete-link", completeLinkEmail);
          setFeedback(friendlyError(err), "err");
        })
        .finally(() => setBusy(false));
    }
  }

  // Restore remembered user automatically across browser sessions
  onAuthStateChanged(auth, (user) => {
    if (incomingLinkHandled && isSignInWithEmailLink(auth, window.location.href)) return;
    if (user && user.emailVerified) {
      ensureCloudProfile(user).catch(() => {});
      renderSignedIn(user);
    } else if (user && !user.emailVerified && currentMode === "verify") {
      pendingVerifyUser = user;
    } else {
      let activeAdminUsername = "";
      try {
        const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const notExpired = !parsed.expiresAt || new Date(parsed.expiresAt).getTime() > Date.now();
          if (parsed.token && parsed.username && notExpired) {
            activeAdminUsername = parsed.username;
          } else if (!notExpired) {
            sessionStorage.removeItem(ADMIN_SESSION_KEY);
          }
        }
      } catch {}
      if (activeAdminUsername) {
        renderAdminSignedIn(activeAdminUsername);
      } else {
        renderSignedOut();
      }
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAuthPanel);
} else {
  initAuthPanel();
}
