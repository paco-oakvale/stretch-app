// Pliability Mobility Studio — Account Authentication & Per-User Progress Scoping
// Uses Web Crypto PBKDF2-HMAC-SHA256 (120,000 iterations) — no plaintext passwords stored.

const USERS_KEY = "pliability-users-v1";
const SESSION_KEY = "pliability-session-v1";

// Pre-provisioned primary account (salted PBKDF2-HMAC-SHA256 digest only)
const SEEDED_USERS = [
  {
    email: "fgasparh@gmail.com",
    name: "Paco",
    salt: "TkTndx9eAkzTaSKEgMZ4vg==",
    hash: "qD/nWj6PX2Lg5+PrcvmX0zYvtlsfO0iLCQWdb/CtTlA=",
    iterations: 120000,
    createdAt: "2026-12-08",
  },
];

function normEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function makeInitials(name, email) {
  const src = (name || "").trim();
  if (src) {
    const parts = src.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return src.slice(0, 2).toUpperCase();
  }
  const e = normEmail(email);
  return (e.slice(0, 2) || "ME").toUpperCase();
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function constTimeEq(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derivePbkdf2B64(password, saltB64, iterations = 120000) {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: b64ToBytes(saltB64), iterations, hash: "SHA-256" },
    keyMat,
    256
  );
  return bytesToB64(new Uint8Array(bits));
}

function loadUsers() {
  let stored = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    if (Array.isArray(parsed)) stored = parsed;
  } catch {}
  const map = new Map();
  for (const u of SEEDED_USERS) map.set(normEmail(u.email), { ...u });
  for (const u of stored) {
    if (u && u.email) map.set(normEmail(u.email), { ...u, email: normEmail(u.email) });
  }
  return map;
}

function saveUsersMap(map) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify([...map.values()]));
  } catch {}
}

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (s && typeof s === "object") return s;
  } catch {}
  return null;
}

export function getCurrentUser() {
  const s = getSession();
  if (!s) return null;
  if (s.guest) {
    return { email: null, name: "Guest", initials: "GU", isGuest: true };
  }
  const email = normEmail(s.email);
  const map = loadUsers();
  const rec = map.get(email);
  if (!rec) return null;
  return {
    email: rec.email,
    name: rec.name || rec.email.split("@")[0],
    initials: makeInitials(rec.name, rec.email),
    createdAt: rec.createdAt || null,
    isGuest: false,
  };
}

export function getAccountNamespace() {
  const u = getCurrentUser();
  if (u && !u.isGuest && u.email) return `u:${u.email}`;
  return "guest";
}

export function hasAuthChoice() {
  return getSession() !== null;
}

export async function signIn(emailInput, password) {
  const email = normEmail(emailInput);
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!password) {
    return { ok: false, error: "Please enter your password." };
  }
  const map = loadUsers();
  const rec = map.get(email);
  if (!rec) {
    return { ok: false, error: "No account found with that email." };
  }
  try {
    const derived = await derivePbkdf2B64(password, rec.salt, rec.iterations || 120000);
    if (!constTimeEq(derived, rec.hash)) {
      return { ok: false, error: "Incorrect password. Please try again." };
    }
  } catch {
    return { ok: false, error: "Secure sign-in requires HTTPS or localhost." };
  }
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ email: rec.email, guest: false, signedInAt: new Date().toISOString() })
    );
  } catch {}
  return { ok: true, user: getCurrentUser() };
}

export async function createAccount(emailInput, password, nameInput = "") {
  const email = normEmail(emailInput);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!password || password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }
  const map = loadUsers();
  if (map.has(email)) {
    return { ok: false, error: "An account with this email already exists. Try signing in." };
  }
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = bytesToB64(saltBytes);
  const iterations = 120000;
  let hash;
  try {
    hash = await derivePbkdf2B64(password, salt, iterations);
  } catch {
    return { ok: false, error: "Secure account creation requires HTTPS or localhost." };
  }
  const name = String(nameInput || "").trim() || email.split("@")[0];
  map.set(email, {
    email,
    name,
    salt,
    hash,
    iterations,
    createdAt: new Date().toISOString().slice(0, 10),
  });
  saveUsersMap(map);
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ email, guest: false, signedInAt: new Date().toISOString() })
    );
  } catch {}
  return { ok: true, user: getCurrentUser() };
}

export async function changePassword(currentPassword, newPassword) {
  const u = getCurrentUser();
  if (!u || u.isGuest) return { ok: false, error: "Sign in first to change your password." };
  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: "New password must be at least 6 characters." };
  }
  const map = loadUsers();
  const rec = map.get(u.email);
  if (!rec) return { ok: false, error: "Account not found." };
  const derivedCur = await derivePbkdf2B64(currentPassword, rec.salt, rec.iterations || 120000);
  if (!constTimeEq(derivedCur, rec.hash)) {
    return { ok: false, error: "Current password is incorrect." };
  }
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = bytesToB64(saltBytes);
  const iterations = 120000;
  rec.salt = salt;
  rec.hash = await derivePbkdf2B64(newPassword, salt, iterations);
  rec.iterations = iterations;
  map.set(u.email, rec);
  saveUsersMap(map);
  return { ok: true };
}

export function continueAsGuest() {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ guest: true, signedInAt: new Date().toISOString() })
    );
  } catch {}
  return getCurrentUser();
}

export function signOut() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {}
}

export function exportAccountSnapshot(stats, prefs) {
  const u = getCurrentUser();
  const payload = {
    v: 1,
    email: u && !u.isGuest ? u.email : "guest",
    exportedAt: new Date().toISOString(),
    stats,
    prefs,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  return "PLIA1." + bytesToB64(bytes);
}

export function importAccountSnapshot(code) {
  const raw = String(code || "").trim();
  if (!raw.startsWith("PLIA1.")) {
    return { ok: false, error: "Invalid sync code format (should start with PLIA1.)." };
  }
  try {
    const bytes = b64ToBytes(raw.slice(6));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || !parsed.stats) {
      return { ok: false, error: "Sync code is missing progress data." };
    }
    return { ok: true, email: parsed.email || null, stats: parsed.stats, prefs: parsed.prefs || null };
  } catch {
    return { ok: false, error: "Could not decode sync code. Check that you copied the full text." };
  }
}
