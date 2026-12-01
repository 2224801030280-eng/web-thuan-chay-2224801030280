// js/firebase-service.js
// Lớp tương thích Firestore & Auth kết nối FastAPI + MariaDB nội bộ (MSSV: 2224801030280)

export const DEFAULT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80";

export function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0
  }).format(num);
}

export function showToast(message, type = "success", duration = 4000) {
  let toastContainer = document.getElementById("toast-container");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toast-container";
    toastContainer.className =
      "fixed top-5 right-5 z-[9999] flex flex-col space-y-3 pointer-events-none max-w-sm w-full px-4 sm:px-0";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className =
    "pointer-events-auto flex items-center gap-3 p-4 rounded-xl shadow-lg border backdrop-blur-md transform transition-all duration-300 ease-out translate-x-10 opacity-0";

  let bgClass = "bg-[#FAF9F5]/95 text-[#263322] border-[#A3B88C]";
  let iconHtml = '<i class="fa-solid fa-circle-check text-[#7A9163] text-xl"></i>';

  if (type === "error") {
    bgClass = "bg-red-50/95 text-red-900 border-red-200";
    iconHtml = '<i class="fa-solid fa-circle-exclamation text-red-500 text-xl"></i>';
  } else if (type === "warning") {
    bgClass = "bg-amber-50/95 text-amber-900 border-amber-200";
    iconHtml = '<i class="fa-solid fa-triangle-exclamation text-amber-500 text-xl"></i>';
  } else if (type === "info") {
    bgClass = "bg-blue-50/95 text-blue-900 border-blue-200";
    iconHtml = '<i class="fa-solid fa-circle-info text-blue-500 text-xl"></i>';
  }

  toast.className += ` ${bgClass}`;
  toast.innerHTML = `
    <div class="flex-shrink-0">${iconHtml}</div>
    <div class="flex-1 text-sm font-medium leading-relaxed">${escapeHTML(message)}</div>
    <button type="button" class="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer" aria-label="Đóng">
      <i class="fa-solid fa-xmark text-sm"></i>
    </button>
  `;

  const closeBtn = toast.querySelector("button");
  const removeToast = () => {
    toast.classList.add("translate-x-10", "opacity-0");
    setTimeout(() => {
      if (toast.parentElement) toast.parentElement.removeChild(toast);
    }, 300);
  };

  if (closeBtn) closeBtn.addEventListener("click", removeToast);
  toastContainer.appendChild(toast);
  setTimeout(() => toast.classList.remove("translate-x-10", "opacity-0"), 10);
  setTimeout(removeToast, duration);
}

// Hiển thị nhãn MSSV cố định ở góc màn hình để đảm bảo mọi ảnh chụp báo cáo đều có MSSV
if (typeof document !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    if (!document.getElementById("mssv-watermark-2224801030280")) {
      const badge = document.createElement("div");
      badge.id = "mssv-watermark-2224801030280";
      badge.style.cssText =
        "position:fixed;bottom:10px;left:10px;z-index:9998;background:rgba(38,51,34,0.88);color:#fff;padding:5px 10px;border-radius:8px;font-size:12px;font-family:monospace;pointer-events:none;box-shadow:0 2px 6px rgba(0,0,0,0.2);";
      badge.textContent = "SV: Lưu Tấn Lợi | MSSV: 2224801030280 | VPS: 192.168.100.10";
      document.body.appendChild(badge);
    }
  });
}

const app = { name: "web-thuan-chay-2224801030280" };
const db = { _type: "db" };

function genId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
}

function sanitizePayload(obj) {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) return obj.map(sanitizePayload);
  if (typeof obj === "object") {
    if (obj._type === "serverTimestamp") return new Date().toISOString();
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = sanitizePayload(v);
    }
    return out;
  }
  return obj;
}

function getByPath(obj, path) {
  return String(path)
    .split(".")
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function normalizeVal(v) {
  if (v && typeof v === "object" && typeof v.toDate === "function") return v.toDate().getTime();
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) return Date.parse(v);
  return v;
}

function applyConstraints(items, constraints = []) {
  let list = [...items];
  for (const c of constraints) {
    if (c._type === "where") {
      list = list.filter((item) => {
        const left = normalizeVal(getByPath(item, c.field));
        const right = normalizeVal(c.value);
        switch (c.op) {
          case "==": return left === right;
          case "!=": return left !== right;
          case "<": return left < right;
          case "<=": return left <= right;
          case ">": return left > right;
          case ">=": return left >= right;
          case "in": return Array.isArray(c.value) && c.value.includes(getByPath(item, c.field));
          case "array-contains": return Array.isArray(getByPath(item, c.field)) && getByPath(item, c.field).includes(c.value);
          default: return true;
        }
      });
    }
  }
  for (const c of constraints) {
    if (c._type === "orderBy") {
      const dir = c.dir === "desc" ? -1 : 1;
      list.sort((a, b) => {
        const va = normalizeVal(getByPath(a, c.field));
        const vb = normalizeVal(getByPath(b, c.field));
        if (va === vb) return 0;
        if (va === undefined || va === null) return 1;
        if (vb === undefined || vb === null) return -1;
        return va > vb ? dir : -dir;
      });
    }
  }
  for (const c of constraints) {
    if (c._type === "limit") {
      list = list.slice(0, c.n);
    }
  }
  return list;
}

const activeListeners = new Set();
function notifyCollectionChanged(colName) {
  for (const fn of activeListeners) {
    try { fn(colName); } catch (_) {}
  }
}

export function collection(parent, path, ...segments) {
  const base = parent && parent.path ? parent.path + "/" : "";
  const full = [path, ...segments].filter(Boolean).join("/");
  return { _type: "collection", path: (base + full).replace(/\//g, "__") };
}

export function doc(parent, path, ...segments) {
  if (parent && parent._type === "collection") {
    const id = path ? [path, ...segments].join("__") : genId();
    return { _type: "doc", col: parent.path, id: String(id) };
  }
  const parts = [path, ...segments].filter(Boolean).join("/").split("/");
  const id = parts.length > 1 ? parts.pop() : genId();
  const col = parts.join("__") || "default";
  return { _type: "doc", col, id: String(id) };
}

export function query(target, ...constraints) {
  return {
    _type: "query",
    path: target.path,
    constraints: [...(target.constraints || []), ...constraints]
  };
}

export function where(field, op, value) {
  return { _type: "where", field, op, value };
}

export function orderBy(field, dir = "asc") {
  return { _type: "orderBy", field, dir };
}

export function limit(n) {
  return { _type: "limit", n: Number(n) };
}

export function serverTimestamp() {
  return { _type: "serverTimestamp" };
}

export async function getDocs(target) {
  const colPath = target.path;
  const res = await fetch(`/api/col/${encodeURIComponent(colPath)}`);
  const raw = res.ok ? await res.json() : [];
  const filtered = applyConstraints(raw, target.constraints || []);
  const docs = filtered.map((item) => ({
    id: String(item.id),
    exists: () => true,
    data: () => ({ ...item }),
    ref: { _type: "doc", col: colPath, id: String(item.id) }
  }));
  return {
    docs,
    empty: docs.length === 0,
    size: docs.length,
    forEach: (cb) => docs.forEach(cb)
  };
}

export async function getDoc(docRef) {
  const res = await fetch(`/api/col/${encodeURIComponent(docRef.col)}/${encodeURIComponent(docRef.id)}`);
  const body = res.ok ? await res.json() : { exists: false, data: null };
  return {
    id: docRef.id,
    exists: () => Boolean(body.exists),
    data: () => (body.exists ? { ...body.data } : undefined),
    ref: docRef
  };
}

export async function setDoc(docRef, data, options = {}) {
  const clean = sanitizePayload(data);
  if (options && options.merge) {
    await fetch(`/api/col/${encodeURIComponent(docRef.col)}/${encodeURIComponent(docRef.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clean)
    });
  } else {
    await fetch(`/api/col/${encodeURIComponent(docRef.col)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...clean, id: docRef.id })
    });
  }
  notifyCollectionChanged(docRef.col);
}

export async function addDoc(colRef, data) {
  const clean = sanitizePayload(data);
  const res = await fetch(`/api/col/${encodeURIComponent(colRef.path)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clean)
  });
  const created = await res.json();
  notifyCollectionChanged(colRef.path);
  return { _type: "doc", col: colRef.path, id: String(created.id) };
}

export async function updateDoc(docRef, data) {
  const clean = sanitizePayload(data);
  await fetch(`/api/col/${encodeURIComponent(docRef.col)}/${encodeURIComponent(docRef.id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(clean)
  });
  notifyCollectionChanged(docRef.col);
}

export async function deleteDoc(docRef) {
  await fetch(`/api/col/${encodeURIComponent(docRef.col)}/${encodeURIComponent(docRef.id)}`, {
    method: "DELETE"
  });
  notifyCollectionChanged(docRef.col);
}

export function onSnapshot(target, arg2, arg3) {
  const onNext = typeof arg2 === "function" ? arg2 : arg3;
  const targetCol = target._type === "doc" ? target.col : target.path;
  let stopped = false;

  const emit = async () => {
    if (stopped || typeof onNext !== "function") return;
    try {
      if (target._type === "doc") {
        const snap = await getDoc(target);
        onNext(snap);
      } else {
        const snap = await getDocs(target);
        onNext(snap);
      }
    } catch (_) {}
  };

  emit();
  const listener = (changedCol) => {
    if (changedCol === targetCol) emit();
  };
  activeListeners.add(listener);
  const timer = setInterval(emit, 4000);

  return () => {
    stopped = true;
    activeListeners.delete(listener);
    clearInterval(timer);
  };
}

// ===== Xác thực người dùng (Auth) kết nối MariaDB =====
const STORAGE_USER_KEY = "auth_user_2224801030280";
const STORAGE_TOKEN_KEY = "auth_token_2224801030280";
const authListeners = new Set();

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

const auth = {
  currentUser: typeof localStorage !== "undefined" ? loadStoredUser() : null
};

function setCurrentUser(user, token = "") {
  auth.currentUser = user;
  if (typeof localStorage !== "undefined") {
    if (user) {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      if (token) localStorage.setItem(STORAGE_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(STORAGE_USER_KEY);
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  }
  for (const cb of authListeners) {
    try { cb(user); } catch (_) {}
  }
}

export function onAuthStateChanged(authObj, callback) {
  authListeners.add(callback);
  setTimeout(() => {
    try { callback(auth.currentUser); } catch (_) {}
  }, 0);
  return () => authListeners.delete(callback);
}

export async function createUserWithEmailAndPassword(authObj, email, password) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Đăng ký thất bại");
  setCurrentUser(data.user, data.token);
  return { user: data.user };
}

export async function signInWithEmailAndPassword(authObj, email, password) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Đăng nhập thất bại");
  setCurrentUser(data.user, data.token);
  return { user: data.user };
}

export async function updateProfile(userObj, profileData) {
  if (!auth.currentUser) return;
  const updated = { ...auth.currentUser, ...profileData };
  setCurrentUser(updated);
  if (updated.uid) {
    await updateDoc(doc(db, "users", updated.uid), profileData);
  }
}

export async function signOut() {
  setCurrentUser(null);
}

export async function signInAnonymously() {
  const guest = {
    uid: "guest_" + genId(),
    email: null,
    displayName: "Khách vãng lai",
    isAnonymous: true,
    emailVerified: false
  };
  setCurrentUser(guest);
  return { user: guest };
}

export class GoogleAuthProvider {
  setCustomParameters() {}
}
export const googleProvider = new GoogleAuthProvider();

export async function signInWithPopup() {
  throw new Error("Vui lòng đăng nhập bằng Email và Mật khẩu trên máy chủ nội bộ.");
}
export async function sendPasswordResetEmail() {
  showToast("Tính năng đặt lại mật khẩu email chỉ hoạt động khi có Internet công khai.", "info");
}
export async function confirmPasswordReset() {}
export async function verifyPasswordResetCode() { return ""; }
export async function sendEmailVerification() {}

export async function logActivity(action, param2, param3, param4) {
  try {
    let category = "system";
    let details = "";
    let operator = "System";

    if (typeof param3 === "undefined") {
      details = param2 || "";
      if (action.includes("ORDER")) category = "ORDER";
      else if (action.includes("PRODUCT")) category = "PRODUCT";
      else if (action.includes("USER")) category = "USER";
      else if (action.includes("VOUCHER")) category = "VOUCHER";
      else if (action.includes("LOGIN") || action.includes("REGISTER") || action.includes("PASSWORD")) category = "AUTH";
    } else {
      category = param2 || "system";
      details = param3 || "";
      operator = param4 || "System";
    }

    if (auth.currentUser?.email) operator = auth.currentUser.email;

    await addDoc(collection(db, "logs"), {
      action: action || "Hành động hệ thống",
      category,
      details,
      operator,
      userEmail: operator,
      createdAt: new Date().toISOString(),
      timestamp: new Date().toISOString()
    });
  } catch (e) {
    console.warn("Không thể ghi log kiểm toán:", e.message);
  }
}

export { app, db, auth };

if (typeof window !== "undefined" && typeof window.fetch === "function" && !window.__geminiProxyInstalled) {
  window.__geminiProxyInstalled = true;
  const _origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (url.includes("generativelanguage.googleapis.com")) {
      let parsedBody = {};
      try {
        if (init && typeof init.body === "string") parsedBody = JSON.parse(init.body);
      } catch (_) {}
      return _origFetch("/api/gemini-proxy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, body: parsedBody })
      });
    }
    return _origFetch(input, init);
  };
}
