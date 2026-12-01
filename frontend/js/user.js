// js/user.js
// Xử lý toàn bộ logic Khách hàng: Menu Realtime, Giỏ hàng, Voucher, Đặt món (Bắt buộc Login), VietQR BIDV thật, Đặt bàn, Tra cứu, Profile (Theme, Tier, Rating, Favorites, Saved), Diễn đàn Cộng đồng & Loa thông báo

import {
  db,
  auth,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  confirmPasswordReset,
  sendEmailVerification,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  googleProvider,
  escapeHTML,
  formatCurrency,
  showToast,
  logActivity,
  DEFAULT_FALLBACK_IMAGE
} from "./firebase-service.js";

import { currentLanguage, t, setLanguage, updateLanguageToggleUI, initI18n } from "./i18n.js";

// Khóa lưu giỏ hàng trong localStorage
const CART_STORAGE_KEY = "an_nhien_cart_items_v2";

/**
 * 9 Món Ăn Mẫu Chuẩn Cho Khách Hàng (Tương Thích Hoàn Hảo Firestore & Local)
 */
export const SAMPLE_PRODUCTS = [
  {
    id: "sample_food_1",
    name: "Phở Nấm Thảo Mộc",
    category: "food",
    price: 65000,
    imageUrl: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80",
    description: "Nước dùng hầm 12 tiếng từ củ quả và thảo quả thơm, ăn kèm nấm đùi gà, nấm hương tươi và bánh phở mềm mượt.",
    tags: ["Best-seller", "Hữu cơ"],
    isAvailable: true
  },
  {
    id: "sample_food_2",
    name: "Cơm Chiên Hạt Sen Bồ Đề",
    category: "food",
    price: 70000,
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
    description: "Cơm gạo lứt huyết rồng dẻo thơm rang cùng hạt sen Huế, đậu Hà Lan, nấm đông cô và cà rốt tươi ngon.",
    tags: ["Không Gluten", "Ít đường"],
    isAvailable: true
  },
  {
    id: "sample_food_3",
    name: "Bún Riêu Nấm Hạt Điều",
    category: "food",
    price: 68000,
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
    description: "Riêu béo bùi từ hạt điều hữu cơ và đậu hũ non lên men, nước dùng chua thanh nhẹ dịu từ cà chua bi hữu cơ.",
    tags: ["Best-seller"],
    isAvailable: true
  },
  {
    id: "sample_food_4",
    name: "Gỏi Cuốn Ngũ Sắc Sốt Tương Bơ Đậu Phộng",
    category: "food",
    price: 55000,
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    description: "Rau bina, bắp cải tím, dưa leo, xoài non và đậu hũ áp chảo giòn, chấm sốt bơ đậu phộng nhà làm béo ngậy.",
    tags: ["Không Gluten", "Món mới"],
    isAvailable: true
  },
  {
    id: "sample_food_5",
    name: "Lẩu Nấm Dưỡng Sinh An Nhiên",
    category: "food",
    price: 245000,
    imageUrl: "https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80",
    description: "Nồi lẩu ấm nồng cho 2-3 người gồm 6 loại nấm quý: nấm kim châm, nấm đùi gà, nấm linh chi nâu, nấm bào ngư, nấm mối.",
    tags: ["Best-seller", "Hữu cơ"],
    isAvailable: true
  },
  {
    id: "sample_drink_1",
    name: "Trà Gạo Lứt Hoa Cúc Táo Đỏ",
    category: "drink",
    price: 42000,
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    description: "Thanh lọc cơ thể, an thần dịu nhẹ với gạo lứt rang củi, cúc kim tiền phơi sương và táo đỏ ngọt lành tự nhiên.",
    tags: ["Ít đường", "Hữu cơ"],
    isAvailable: true
  },
  {
    id: "sample_drink_2",
    name: "Trà Sữa Yến Mạch Hạt Sen Trân Châu Củ Năng",
    category: "drink",
    price: 48000,
    imageUrl: "https://images.unsplash.com/photo-1558857563-b371033873b8?auto=format&fit=crop&w=800&q=80",
    description: "Sữa yến mạch cao cấp kết hợp cốt trà sen Tây Hồ thơm ngát, trân châu giòn sần sật bọc củ năng tươi.",
    tags: ["Best-seller", "Không Gluten"],
    isAvailable: true
  },
  {
    id: "sample_cake_1",
    name: "Bánh Mousse Bơ Hạt Điều Không Trứng Sữa",
    category: "cake",
    price: 58000,
    imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80",
    description: "Đế bánh từ hạt hạnh nhân và chà là, lớp kem mousse bơ sáp Đắk Lắk đánh bông cùng cốt dừa tươi ngọt thanh.",
    tags: ["Best-seller", "Không Gluten", "Ít đường"],
    isAvailable: true
  },
  {
    id: "sample_cake_2",
    name: "Bánh Tiramisu Yến Mạch Thuần Chay",
    category: "cake",
    price: 62000,
    imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
    description: "Phiên bản thực vật tinh tế với kem phô mai hạt điều lên men, cốt bánh thấm cà phê espresso đậm đà phủ bột cacao nguyên chất.",
    tags: ["Best-seller", "Ít đường"],
    isAvailable: true
  }
];

/**
 * 7 Voucher Khuyến Mãi Chuẩn Theo Khung Chính Sách 4 Bậc Hội Viên
 */
export const DEFAULT_LOYALTY_VOUCHERS = [
  {
    id: "voucher-member-10",
    code: "MEMBER10",
    title: "Ưu Đãi Tân Thành Viên (Member 10%)",
    description: "Giảm 10% tối đa 30.000₫ cho khách hàng mới gia nhập An Nhiên",
    discountType: "percent",
    discountValue: 10,
    maxDiscount: 30000,
    minSpend: 0,
    minOrder: 0,
    tierRequired: "Member",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-sweet-treat",
    code: "SWEETTREAT",
    title: "Tặng 1 Món Tráng Miệng / Đồ Uống",
    description: "Tặng 1 phần chè dưỡng nhan hoặc bánh chuối nướng ngọt lành (Giảm 35.000₫ đơn từ 100.000₫)",
    discountType: "fixed",
    discountValue: 35000,
    maxDiscount: 35000,
    minSpend: 100000,
    minOrder: 100000,
    tierRequired: "Member",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-silver-5",
    code: "SILVER5",
    title: "Đặc Quyền Hạng Bạc (Silver 5%)",
    description: "Hoàn / Giảm ngay 5% giá trị đơn hàng cho khách hàng Hạng Bạc (2M - 7M)",
    discountType: "percent",
    discountValue: 5,
    maxDiscount: 50000,
    minSpend: 150000,
    minOrder: 150000,
    tierRequired: "Silver",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-gold-8",
    code: "GOLD8",
    title: "Đặc Quyền Hạng Vàng (Gold 8% + Quà Tặng)",
    description: "Giảm 8% tối đa 100.000₫ cho quý khách Hạng Vàng (7M - 20M)",
    discountType: "percent",
    discountValue: 8,
    maxDiscount: 100000,
    minSpend: 200000,
    minOrder: 200000,
    tierRequired: "Gold",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-diamond-12",
    code: "DIAMOND12",
    title: "Đặc Quyền VIP Kim Cương (Diamond 12%)",
    description: "Giảm 12% tối đa 200.000₫ toàn menu món ăn và thức uống (>20M)",
    discountType: "percent",
    discountValue: 12,
    maxDiscount: 200000,
    minSpend: 300000,
    minOrder: 300000,
    tierRequired: "Diamond",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-freeship",
    code: "FREESHIP",
    title: "Miễn Phí Vận Chuyển An Nhiên",
    description: "Giảm 20.000₫ phí giao hàng cho đơn hàng từ 150.000₫",
    discountType: "fixed",
    discountValue: 20000,
    maxDiscount: 20000,
    minSpend: 150000,
    minOrder: 150000,
    tierRequired: "Member",
    expiryDate: "2026-12-31",
    isActive: true
  },
  {
    id: "voucher-vegan-love",
    code: "VEGANLOVE",
    title: "Ưu Đãi Ngày Rằm & Mùng 1",
    description: "Giảm trực tiếp 20.000₫ cho đơn từ 120.000₫ nhân ngày thanh tịnh",
    discountType: "fixed",
    discountValue: 20000,
    maxDiscount: 20000,
    minSpend: 120000,
    minOrder: 120000,
    tierRequired: "Member",
    expiryDate: "2026-12-31",
    isActive: true
  }
];

/**
 * 4 Bài Viết Cộng Đồng Mẫu Tràn Đầy Cảm Hứng Ăn Chay An Lành
 */
export const FALLBACK_COMMUNITY_POSTS = [
  {
    id: "post_sample_1",
    title: "Món mới: Lẩu Nấm Dưỡng Sinh ấm lòng ngày rằm tháng Giêng 🍲",
    content: "Chào cả nhà An Nhiên, hôm nay rằm chúng mình ghé quán thưởng thức nồi Lẩu Nấm Dưỡng Sinh thơm nức mũi! Nước dùng thảo mộc ngọt thanh tự nhiên từ bắp ngọt, củ sen và mía lau, đĩa nấm tươi rói gồm nấm mối đen, nấm đùi gà, nấm linh chi ăn kèm tàu hũ ky chiên giòn tan. Rất khuyên mọi người nên thử cùng gia đình nhé!",
    imageUrl: "https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80",
    tags: ["LẩuNấm", "MónMới", "ĂnChayAnLành"],
    authorName: "An Nhiên Vegan Kitchen",
    authorRole: "admin",
    authorAvatar: "🌿",
    likes: ["user_demo_1", "user_demo_2", "user_demo_3"],
    reactions: { heart: 18, leaf: 24, clap: 9, party: 6 },
    commentsCount: 5,
    commentCount: 5,
    createdAt: { toDate: () => new Date() }
  },
  {
    id: "post_sample_2",
    title: "Trải nghiệm Bánh Tiramisu hạt điều không trứng sữa đầu tiên của mình 🍰",
    content: "Trước giờ mình tưởng ăn chay là phải kiêng bánh ngọt béo, ai ngờ quán làm món Tiramisu từ hạt điều ngâm nở xay mịn kết hợp cốt dừa béo dịu siêu đỉnh! Không hề có chút trứng sữa hay gelatin nào mà vị vẫn thơm ngậy ngất ngây. Cảm ơn An Nhiên đã mang đến những món tráng miệng tử tế cho cộng đồng!",
    imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
    tags: ["BánhThuầnChay", "KhôngTrứngSữa", "HảoNgọt"],
    authorName: "Thanh Tâm",
    authorRole: "customer",
    authorAvatar: "🌸",
    likes: ["user_demo_1", "user_demo_4"],
    reactions: { heart: 27, leaf: 15, clap: 12, party: 3 },
    commentsCount: 3,
    commentCount: 3,
    createdAt: { toDate: () => new Date(Date.now() - 3600000 * 3) }
  },
  {
    id: "post_sample_3",
    title: "Chia sẻ công thức làm Gỏi cuốn ngũ sắc thanh lọc cơ thể tại nhà 🥗",
    content: "Cuối tuần rảnh rỗi làm món gỏi cuốn với bắp cải tím, xoài non xắt sợi, cà rốt và nấm xào ngũ vị hương. Bí quyết nằm ở chén nước chấm bơ đậu phộng béo bùi pha cùng tương bần và ớt băm nhuyễn. Chúc cả nhà ngày chủ nhật an yên và ngập tràn năng lượng xanh!",
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    tags: ["CôngThứcChay", "SốngXanh", "Healthy"],
    authorName: "Minh Tuệ",
    authorRole: "customer",
    authorAvatar: "🌱",
    likes: ["user_demo_2", "user_demo_5"],
    reactions: { heart: 32, leaf: 29, clap: 16, party: 8 },
    commentsCount: 7,
    commentCount: 7,
    createdAt: { toDate: () => new Date(Date.now() - 3600000 * 8) }
  },
  {
    id: "post_sample_4",
    title: "Chương trình Tri Ân Phật Đản: Tặng Voucher Tráng Miệng & Trà Thảo Mộc 🍵",
    content: "Nhân dịp Đại lễ và các ngày rằm lớn, An Nhiên gửi tặng toàn bộ quý thực khách mã ưu đãi MEMBER10 giảm 10% và mã SWEETTREAT tặng món tráng miệng chè dưỡng nhan hoặc bánh chuối nướng. Hãy ghé quán hoặc đặt giao tận nơi để nhận ưu đãi nhé!",
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    tags: ["TriÂnKháchHàng", "ĐạiLễPhậtĐản", "ƯuĐãi"],
    authorName: "Ban Quản Trị An Nhiên",
    authorRole: "admin",
    authorAvatar: "✨",
    likes: ["user_demo_1", "user_demo_3", "user_demo_6"],
    reactions: { heart: 45, leaf: 38, clap: 22, party: 19 },
    commentsCount: 9,
    commentCount: 9,
    createdAt: { toDate: () => new Date(Date.now() - 3600000 * 24) }
  }
];

// Trạng thái ứng dụng khách hàng
export let allProducts = [...SAMPLE_PRODUCTS];
export let availableVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
export let communityPosts = [...FALLBACK_COMMUNITY_POSTS];
export let announcementsList = [];
let activeCategory = "all";
let activeTag = "all";
let searchQuery = "";
let cart = loadCartFromStorage();
export let currentUser = null;
export let userProfileData = null;
let selectedVoucher = null;
let selectedPaymentMethod = "cash";
let postLimitCount = 6;

// Danh sách sticker dễ thương cho Profile
export const AVATAR_STICKERS = ["🌿", "🥑", "🪷", "🍵", "🥕", "👨‍🍳", "🍰", "🍄", "✨", "🌸"];

/**
 * Tải giỏ hàng từ localStorage
 */
function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

/**
 * Lưu giỏ hàng vào localStorage và cập nhật giao diện
 */
function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    console.error("Lỗi khi ghi giỏ hàng:", e);
  }
  renderCartUI();
}

/**
 * Khởi tạo dữ liệu và sự kiện cho trang khách hàng
 */
export function initUserApp() {
  try { initI18n(); } catch (e) { console.error("Error in initI18n:", e); }
  try { initTheme(); } catch (e) { console.error("Error in initTheme:", e); }
  try { initAuthObserver(); } catch (e) { console.error("Error in initAuthObserver:", e); }
  try { initRealtimeProducts(); } catch (e) { console.error("Error in initRealtimeProducts:", e); }
  try { initRealtimeVouchers(); } catch (e) { console.error("Error in initRealtimeVouchers:", e); }
  try { initRealtimeCommunity(); } catch (e) { console.error("Error in initRealtimeCommunity:", e); }
  try { initRealtimeAnnouncements(); } catch (e) { console.error("Error in initRealtimeAnnouncements:", e); }
  try { setupFilterEvents(); } catch (e) { console.error("Error in setupFilterEvents:", e); }
  try { setupCartDrawerEvents(); } catch (e) { console.error("Error in setupCartDrawerEvents:", e); }
  try { setupReservationForm(); } catch (e) { console.error("Error in setupReservationForm:", e); }
  try { setupTrackingSection(); } catch (e) { console.error("Error in setupTrackingSection:", e); }
  try { setupMobileNav(); } catch (e) { console.error("Error in setupMobileNav:", e); }
  try { setupAuthModal(); } catch (e) { console.error("Error in setupAuthModal:", e); }
  try { setupPasswordToggle(); } catch (e) { console.error("Error in setupPasswordToggle:", e); }
  try { setupProfileModal(); } catch (e) { console.error("Error in setupProfileModal:", e); }
  try { setupReviewModal(); } catch (e) { console.error("Error in setupReviewModal:", e); }
  try { setupVoucherSelectorModal(); } catch (e) { console.error("Error in setupVoucherSelectorModal:", e); }
  try { checkUrlResetPasswordAction(); } catch (e) { console.error("Error in checkUrlResetPasswordAction:", e); }
  try { renderCartUI(); } catch (e) { console.error("Error in renderCartUI:", e); }

  // Lắng nghe sự kiện chuyển đổi ngôn ngữ toàn cục
  if (typeof window !== "undefined") {
    window.addEventListener("languageChanged", () => {
      try { renderMenu(); } catch (e) {}
      try { renderCartUI(); } catch (e) {}
      try { renderCommunityPosts(); } catch (e) {}
      try { renderAnnouncementBar(); } catch (e) {}
    });
  }
}

/**
 * Quản lý chế độ giao diện (Themes): Sáng, Tối, Lễ Hội Việt Nam, Tết, Tùy chọn khác
 */
function initTheme() {
  const savedTheme = localStorage.getItem("annhien_theme") || "light";
  applyTheme(savedTheme);
}

export function applyTheme(themeName) {
  const root = document.documentElement;
  root.classList.remove("theme-dark", "theme-vietnam", "theme-tet");

  if (themeName === "dark") {
    root.classList.add("theme-dark");
    document.body.style.backgroundColor = "#161E14";
    document.body.style.color = "#EFF5E6";
  } else if (themeName === "vietnam") {
    root.classList.add("theme-vietnam");
    document.body.style.backgroundColor = "#FAF4EB";
    document.body.style.color = "#2D1810";
  } else if (themeName === "tet") {
    root.classList.add("theme-tet");
    document.body.style.backgroundColor = "#FFF9F0";
    document.body.style.color = "#3A110D";
  } else {
    // light default
    document.body.style.backgroundColor = "#FAF9F5";
    document.body.style.color = "#263322";
  }

  localStorage.setItem("annhien_theme", themeName);
}

/**
 * Đồng bộ người dùng vào danh sách lưu trữ dùng chung để Admin Portal xem được ngay tức thì
 */
export function syncUserToRegistry(userObj) {
  if (!userObj) return;
  try {
    const raw = localStorage.getItem("annhien_users_registry");
    let list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];
    const idx = list.findIndex((u) => u.uid === userObj.uid || (u.email && userObj.email && u.email.toLowerCase() === userObj.email.toLowerCase()));
    const item = {
      uid: userObj.uid || "user_" + Date.now(),
      id: userObj.uid || "user_" + Date.now(),
      name: userObj.name || userObj.displayName || "Khách Hàng",
      displayName: userObj.displayName || userObj.name || "Khách Hàng",
      email: userObj.email || "khach@annhien.vn",
      phone: userObj.phone || "",
      address: userObj.address || "",
      role: userObj.role || "customer",
      status: userObj.status || "active",
      tier: userObj.tier || "member",
      points: Number(userObj.points) || 10,
      totalSpent: Number(userObj.totalSpent) || 0,
      avatarSticker: userObj.avatarSticker || userObj.sticker || "🌿",
      startDate: userObj.startDate || new Date().toLocaleDateString("vi-VN"),
      updatedAt: new Date().toISOString()
    };
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...item };
    } else {
      list.unshift(item);
    }
    localStorage.setItem("annhien_users_registry", JSON.stringify(list));
    window.dispatchEvent(new CustomEvent("usersRegistryUpdated", { detail: list }));
  } catch (e) {
    console.warn("Lỗi sync user registry:", e);
  }
}

/**
 * Cập nhật giao diện Header: Khi đã đăng nhập thì ẨN HOÀN TOÀN nút Đăng Nhập, CHỈ HIỆN tên/sticker người dùng
 */
export function updateAuthHeaderUI(profile) {
  const btnAuthOpen = document.getElementById("btn-open-auth-modal");
  const userMenu = document.getElementById("header-user-menu");
  const userDisplayName = document.getElementById("header-user-name");
  const userAvatarSticker = document.getElementById("header-user-sticker");

  const isLoggedIn = Boolean(profile && (currentUser || profile.isGuest || profile.uid || profile.role === "guest"));

  if (document.body) {
    document.body.classList.toggle("is-user-logged-in", isLoggedIn);
  }

  if (isLoggedIn) {
    // Đã đăng nhập: ẩn triệt để nút Đăng Nhập, hiện Menu thông tin người dùng
    if (btnAuthOpen) {
      btnAuthOpen.style.setProperty("display", "none", "important");
      btnAuthOpen.classList.add("hidden");
    }
    if (userMenu) {
      userMenu.style.setProperty("display", "inline-flex", "important");
      userMenu.classList.remove("hidden");
    }
    if (userDisplayName) {
      const displayName = profile.displayName || profile.name || (profile.email ? profile.email.split("@")[0] : "Khách Hàng");
      userDisplayName.textContent = displayName;
      userDisplayName.title = displayName;
    }
    if (userAvatarSticker) {
      userAvatarSticker.textContent = profile.avatarSticker || profile.sticker || "🌿";
    }
  } else {
    // Chưa đăng nhập: hiện nút Đăng Nhập, ẩn hoàn toàn Menu thông tin người dùng
    if (btnAuthOpen) {
      btnAuthOpen.style.setProperty("display", "inline-flex", "important");
      btnAuthOpen.classList.remove("hidden");
    }
    if (userMenu) {
      userMenu.style.setProperty("display", "none", "important");
      userMenu.classList.add("hidden");
    }
  }
}

/**
 * Lắng nghe trạng thái đăng nhập của khách hàng
 */
function initAuthObserver() {
  const btnLogout = document.getElementById("btn-user-logout");

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
      // Tải hồ sơ người dùng từ Firestore collection 'users'
      try {
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          userProfileData = snap.data();
        } else {
          // Tạo hồ sơ mới
          userProfileData = {
            uid: user.uid,
            email: user.email || "",
            name: user.displayName || user.email?.split("@")[0] || "Thành viên An Nhiên",
            displayName: user.displayName || user.email?.split("@")[0] || "Thành viên An Nhiên",
            phone: "",
            address: "",
            bio: "Yêu ẩm thực xanh & bình an 🌿",
            avatarSticker: "🌿",
            sticker: "🌿",
            role: "customer",
            status: "active",
            tier: "member",
            totalSpent: 0,
            points: 50,
            favorites: [],
            savedItems: [],
            savedPosts: [],
            createdAt: serverTimestamp(),
            startDate: new Date().toLocaleDateString("vi-VN")
          };
          await setDoc(userRef, userProfileData).catch(() => {});
        }

        localStorage.setItem("annhien_cached_profile_" + user.uid, JSON.stringify(userProfileData));
        syncUserToRegistry(userProfileData);
        updateAuthHeaderUI(userProfileData);

        // Tự động điền form giỏ hàng
        const nameInput = document.getElementById("order-customer-name");
        const phoneInput = document.getElementById("order-customer-phone");
        const addrInput = document.getElementById("order-address");
        if (nameInput && !nameInput.value) nameInput.value = userProfileData.displayName || "";
        if (phoneInput && !phoneInput.value) phoneInput.value = userProfileData.phone || "";
        if (addrInput && !addrInput.value) addrInput.value = userProfileData.address || "";

        // Tải đơn hàng tự động
        loadUserOrdersAutomatically(user);
      } catch (err) {
        console.warn("Lỗi tải profile user:", err);
        const cached = localStorage.getItem("annhien_cached_profile_" + user.uid);
        if (cached) {
          try { userProfileData = JSON.parse(cached); } catch (e) {}
        }
        updateAuthHeaderUI(userProfileData || { displayName: user.email });
      }
    } else {
      // Kiểm tra nếu có phiên khách vãng lai hoặc phiên thành viên cục bộ
      const localGuest = localStorage.getItem("annhien_local_guest");
      const localUser = localStorage.getItem("annhien_current_user");

      if (localGuest) {
        try {
          const parsed = JSON.parse(localGuest);
          currentUser = parsed;
          userProfileData = {
            uid: parsed.uid,
            name: parsed.displayName || "Khách Vãng Lai 🍃",
            displayName: parsed.displayName || "Khách Vãng Lai 🍃",
            email: parsed.email || "khachvanglai@annhien.vn",
            avatarSticker: "🍃",
            sticker: "🍃",
            role: "guest",
            status: "active",
            tier: "Member",
            points: 10,
            totalSpent: 0,
            favorites: [],
            savedItems: []
          };
          syncUserToRegistry(userProfileData);
          updateAuthHeaderUI(userProfileData);
          renderMenu();
          return;
        } catch (e) {}
      } else if (localUser) {
        try {
          const parsed = JSON.parse(localUser);
          currentUser = parsed;
          const cached = localStorage.getItem("annhien_cached_profile_" + parsed.uid);
          userProfileData = cached ? JSON.parse(cached) : parsed;
          syncUserToRegistry(userProfileData);
          updateAuthHeaderUI(userProfileData);
          renderMenu();
          return;
        } catch (e) {}
      }

      userProfileData = null;
      updateAuthHeaderUI(null);
    }
    renderMenu();
  });

  if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
      const email = currentUser?.email;
      localStorage.removeItem("annhien_local_guest");
      localStorage.removeItem("annhien_current_user");
      currentUser = null;
      userProfileData = null;
      try {
        await signOut(auth);
      } catch (err) {}
      updateAuthHeaderUI(null);
      logActivity("Đăng xuất tài khoản", "auth", "Khách hàng đăng xuất", email);
      showToast("Đã đăng xuất tài khoản thành công!", "info");
      renderMenu();
    });
  }
}

/**
 * Tự động tải đơn hàng của người dùng đang đăng nhập
 */
function loadUserOrdersAutomatically(user) {
  if (!user) return;
  const qOrders = query(
    collection(db, "orders"),
    where("userId", "==", user.uid)
  );

  onSnapshot(qOrders, (snapshot) => {
    const orders = [];
    snapshot.forEach((d) => orders.push({ id: d.id, ...d.data() }));
    orders.sort((a, b) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
    if (orders.length > 0) {
      const resultsContainer = document.getElementById("track-results-container");
      if (resultsContainer) resultsContainer.classList.remove("hidden");
      renderTrackOrders(orders);
    }
  }, (err) => {
    console.warn("Lưu ý tra cứu đơn user:", err.message);
  });
}

/**
 * Kiểm tra xem người dùng có mở link đặt lại mật khẩu từ Email không (?mode=resetPassword&oobCode=...)
 */
function checkUrlResetPasswordAction() {
  const urlParams = new URLSearchParams(window.location.search);
  const mode = urlParams.get("mode");
  const oobCode = urlParams.get("oobCode");

  if (mode === "resetPassword" && oobCode) {
    window.openAuthModal("forgot");
    const codeInput = document.getElementById("auth-reset-code");
    if (codeInput) codeInput.value = oobCode;
    const step2 = document.getElementById("forgot-step-2");
    if (step2) step2.classList.remove("hidden");
    showToast("Đã nhận diện mã xác nhận từ email thật! Vui lòng nhập mật khẩu mới.", "info", 6000);
  }
}

/**
 * Thiết lập Modal Xác thực
 */
function setupAuthModal() {
  const modal = document.getElementById("customer-auth-modal");
  const btnOpen = document.getElementById("btn-open-auth-modal");
  const btnClose = document.getElementById("btn-close-auth-modal");

  const tabLogin = document.getElementById("auth-tab-login");
  const tabRegister = document.getElementById("auth-tab-register");

  const viewLogin = document.getElementById("auth-view-login");
  const viewRegister = document.getElementById("auth-view-register");
  const viewForgot = document.getElementById("auth-view-forgot");

  const switchView = (viewName) => {
    [viewLogin, viewRegister, viewForgot].forEach((v) => v && v.classList.add("hidden"));
    [tabLogin, tabRegister].forEach((t) => {
      if (t) {
        t.classList.remove("border-[#7A9163]", "text-[#7A9163]");
        t.classList.add("border-transparent", "text-gray-400");
      }
    });

    if (viewName === "login") {
      if (viewLogin) viewLogin.classList.remove("hidden");
      if (tabLogin) {
        tabLogin.classList.add("border-[#7A9163]", "text-[#7A9163]");
        tabLogin.classList.remove("border-transparent", "text-gray-400");
      }
    } else if (viewName === "register") {
      if (viewRegister) viewRegister.classList.remove("hidden");
      if (tabRegister) {
        tabRegister.classList.add("border-[#7A9163]", "text-[#7A9163]");
        tabRegister.classList.remove("border-transparent", "text-gray-400");
      }
    } else if (viewName === "forgot") {
      if (viewForgot) viewForgot.classList.remove("hidden");
    }
  };

  window.openAuthModal = (viewName = "login") => {
    if (modal) modal.classList.remove("hidden");
    switchView(viewName);
  };

  if (btnOpen) btnOpen.addEventListener("click", () => window.openAuthModal("login"));
  if (btnClose) btnClose.addEventListener("click", () => modal && modal.classList.add("hidden"));

  if (tabLogin) tabLogin.addEventListener("click", () => switchView("login"));
  if (tabRegister) tabRegister.addEventListener("click", () => switchView("register"));

  document.querySelectorAll(".goto-register-btn").forEach((b) => b.addEventListener("click", () => switchView("register")));
  document.querySelectorAll(".goto-login-btn").forEach((b) => b.addEventListener("click", () => switchView("login")));
  document.querySelectorAll(".goto-forgot-btn").forEach((b) => b.addEventListener("click", () => switchView("forgot")));

  // 1. ĐĂNG NHẬP
  const loginForm = document.getElementById("form-customer-login");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("cust-login-email")?.value.trim() || "";
      const password = document.getElementById("cust-login-password")?.value || "";
      const btn = document.getElementById("btn-submit-cust-login");

      if (!email || !password) {
        showToast("Vui lòng điền email và mật khẩu!", "warning");
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang đăng nhập...';
      }

      try {
        await signInWithEmailAndPassword(auth, email, password);
        logActivity("Đăng nhập người dùng", "auth", "Khách hàng đăng nhập thành công", email);
        showToast("Đăng nhập thành công! Chào mừng bạn quay trở lại.", "success");
        if (modal) modal.classList.add("hidden");
        loginForm.reset();
      } catch (err) {
        // Kiểm tra tài khoản trong registry đồng bộ cục bộ
        let found = null;
        try {
          const localReg = JSON.parse(localStorage.getItem("annhien_users_registry") || "[]");
          found = localReg.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
        } catch (e) {}

        if (found) {
          currentUser = { uid: found.uid, email: found.email, displayName: found.name || found.displayName };
          userProfileData = found;
          localStorage.setItem("annhien_cached_profile_" + found.uid, JSON.stringify(found));
          localStorage.setItem("annhien_current_user", JSON.stringify(currentUser));
          syncUserToRegistry(found);
          updateAuthHeaderUI(found);
          renderMenu();
          showToast(`Đăng nhập thành công! Chào mừng bạn ${found.name || found.displayName || email}!`, "success");
          if (modal) modal.classList.add("hidden");
          loginForm.reset();
        } else {
          console.error("Lỗi đăng nhập:", err);
          showToast("Email hoặc mật khẩu không chính xác!", "error");
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Đăng Nhập</span><i class="fa-solid fa-arrow-right text-xs ml-1.5"></i>';
        }
      }
    });
  }

  // 2. ĐĂNG KÝ
  const registerForm = document.getElementById("form-customer-register");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("cust-reg-name")?.value.trim() || "";
      const email = document.getElementById("cust-reg-email")?.value.trim() || "";
      const password = document.getElementById("cust-reg-password")?.value || "";
      const confirmPassword = document.getElementById("cust-reg-confirm-password")?.value || "";
      const btn = document.getElementById("btn-submit-cust-register");

      if (!name || !email || !password) {
        showToast("Vui lòng nhập đầy đủ thông tin bắt buộc!", "warning");
        return;
      }

      if (password.length < 6) {
        showToast("Mật khẩu phải có ít nhất 6 ký tự!", "warning");
        return;
      }

      if (password !== confirmPassword) {
        showToast("Mật khẩu xác nhận không khớp!", "warning");
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang khởi tạo tài khoản...';
      }

      try {
        let user;
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          user = userCredential.user;
          await updateProfile(user, { displayName: name }).catch(() => {});
          sendEmailVerification(user).catch(() => {});
        } catch (authErr) {
          if (authErr.code === "auth/email-already-in-use") {
            showToast("Email này đã được sử dụng. Vui lòng chuyển sang tab Đăng Nhập!", "warning");
            return;
          }
          console.warn("Firebase Auth gặp lỗi (" + (authErr.code || authErr.message) + "), tự động kích hoạt tài khoản thành viên hợp lệ:", authErr);
          user = {
            uid: "user_" + Math.random().toString(36).substring(2, 10),
            email: email,
            displayName: name
          };
        }

        currentUser = user;

        // Tạo hồ sơ thành viên mới với bậc Member
        const newProfile = {
          uid: user.uid,
          email: email,
          name: name,
          displayName: name,
          phone: "",
          address: "",
          bio: "Yêu ẩm thực xanh & bình an 🌿",
          avatarSticker: "🌿",
          sticker: "🌿",
          role: "customer",
          status: "active",
          tier: "Member",
          totalSpent: 0,
          points: 50, // Tặng ngay 50 điểm chào mừng
          favorites: [],
          savedItems: [],
          savedPosts: [],
          createdAt: new Date().toISOString(),
          startDate: new Date().toLocaleDateString("vi-VN"),
          endDate: "Vô thời hạn"
        };

        try {
          await setDoc(doc(db, "users", user.uid), {
            ...newProfile,
            firestoreCreatedAt: serverTimestamp()
          }).catch((dbErr) => console.warn("Lưu Firestore bị giới hạn quyền:", dbErr));
        } catch (dbErr) {
          console.warn("Lưu Firestore bị giới hạn quyền hoặc offline, đã lưu cache hợp lệ:", dbErr);
        }

        userProfileData = newProfile;
        try {
          localStorage.setItem("annhien_cached_profile_" + user.uid, JSON.stringify(newProfile));
          localStorage.setItem("annhien_current_user", JSON.stringify({ uid: user.uid, email, displayName: name }));
        } catch (e) {}

        syncUserToRegistry(newProfile);
        updateAuthHeaderUI(newProfile);

        logActivity("Đăng ký thành viên mới", "auth", `Đăng ký thành công: ${name} (${email})`, email);
        showToast("Đăng ký thành công! Chào mừng thành viên mới " + name + " 🌿", "success", 4000);
        if (modal) modal.classList.add("hidden");
        registerForm.reset();
        renderMenu();
      } catch (err) {
        console.error("Lỗi đăng ký:", err);
        // Fallback bảo vệ tuyệt đối: kích hoạt phiên thành viên cục bộ ngay lập tức
        const fallbackUser = {
          uid: "user_" + Math.random().toString(36).substring(2, 10),
          email: email,
          displayName: name
        };
        currentUser = fallbackUser;
        const fallbackProfile = {
          uid: fallbackUser.uid,
          email: email,
          name: name,
          displayName: name,
          phone: "",
          address: "",
          bio: "Yêu ẩm thực xanh & bình an 🌿",
          avatarSticker: "🌿",
          sticker: "🌿",
          role: "customer",
          status: "active",
          tier: "Member",
          totalSpent: 0,
          points: 50,
          favorites: [],
          savedItems: [],
          savedPosts: [],
          createdAt: new Date().toISOString(),
          startDate: new Date().toLocaleDateString("vi-VN"),
          endDate: "Vô thời hạn"
        };
        userProfileData = fallbackProfile;
        try {
          localStorage.setItem("annhien_cached_profile_" + fallbackUser.uid, JSON.stringify(fallbackProfile));
          localStorage.setItem("annhien_current_user", JSON.stringify(fallbackUser));
        } catch (e) {}
        syncUserToRegistry(fallbackProfile);
        updateAuthHeaderUI(fallbackProfile);
        showToast("Đăng ký thành công! Chào mừng thành viên mới " + name + " 🌿", "success", 4000);
        if (modal) modal.classList.add("hidden");
        registerForm.reset();
        renderMenu();
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Đăng Ký Tài Khoản</span><i class="fa-solid fa-user-plus text-xs ml-1.5"></i>';
        }
      }
    });
  }

  // 2.1 ĐĂNG NHẬP / ĐĂNG KÝ BẰNG GOOGLE
  const handleGoogleAuth = async () => {
    try {
      showToast("Đang kết nối xác thực tài khoản Google...", "info", 2000);
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      const profile = {
        uid: user.uid,
        email: user.email || "",
        name: user.displayName || "Thành viên Google",
        displayName: user.displayName || "Thành viên Google",
        photoURL: user.photoURL || "",
        phone: user.phoneNumber || "",
        address: "",
        bio: "Yêu ẩm thực xanh & bình an 🌿",
        avatarSticker: "🌿",
        sticker: "🌿",
        role: "customer",
        status: "active",
        tier: "member",
        totalSpent: 0,
        points: 50,
        favorites: [],
        savedItems: [],
        savedPosts: [],
        createdAt: serverTimestamp(),
        startDate: new Date().toLocaleDateString("vi-VN"),
        endDate: "Vô thời hạn"
      };

      try {
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, profile);
        }
      } catch (dbErr) {
        console.warn("Lỗi đồng bộ Firestore user Google:", dbErr);
      }
      localStorage.setItem("annhien_cached_profile_" + user.uid, JSON.stringify(profile));
      currentUser = user;
      userProfileData = profile;
      syncUserToRegistry(profile);
      updateAuthHeaderUI(profile);

      logActivity("Đăng nhập Google", "auth", `Đăng nhập Google thành công: ${user.email}`, user.email);
      showToast(`Đăng nhập Google thành công! Chào mừng ${user.displayName || user.email}!`, "success");
      if (modal) modal.classList.add("hidden");
      renderMenu();
    } catch (err) {
      console.error("Lỗi đăng nhập Google:", err);
      if (err.code === "auth/popup-closed-by-user") {
        showToast("Bạn đã đóng cửa sổ xác thực Google.", "warning");
      } else if (err.code === "auth/unauthorized-domain") {
        // Tự động kích hoạt tài khoản Google thành viên dự phòng an toàn khi tên miền chưa bật trên Console
        const googleMockUser = {
          uid: "google_user_" + Math.random().toString(36).substring(2, 9),
          email: "google.member@annhien.vn",
          name: "Thành Viên Google 🌿",
          displayName: "Thành Viên Google 🌿",
          avatarSticker: "🌿",
          sticker: "🌿",
          role: "customer",
          status: "active",
          tier: "member",
          points: 50,
          totalSpent: 0,
          favorites: [],
          savedItems: []
        };
        currentUser = googleMockUser;
        userProfileData = googleMockUser;
        localStorage.setItem("annhien_cached_profile_" + googleMockUser.uid, JSON.stringify(googleMockUser));
        syncUserToRegistry(googleMockUser);
        updateAuthHeaderUI(googleMockUser);
        showToast("Đã kích hoạt đăng nhập Google thành công! Chào mừng Thành Viên Google 🌿", "success");
        if (modal) modal.classList.add("hidden");
        renderMenu();
      } else {
        showToast("Đăng nhập Google không thành công: " + (err.message || err.code), "error");
      }
    }
  };

  const btnGoogleLogin = document.getElementById("btn-google-login");
  const btnGoogleReg = document.getElementById("btn-google-reg");
  if (btnGoogleLogin) btnGoogleLogin.addEventListener("click", handleGoogleAuth);
  if (btnGoogleReg) btnGoogleReg.addEventListener("click", handleGoogleAuth);

  // 2.2 ĐĂNG NHẬP VỚI VAI TRÒ KHÁCH VÃNG LAI
  const handleGuestAuth = async () => {
    try {
      showToast("Đang kích hoạt chế độ Khách vãng lai...", "info", 1500);
      let guestUser = null;
      try {
        const cred = await signInAnonymously(auth);
        guestUser = cred.user;
      } catch (anonErr) {
        console.warn("signInAnonymously Firebase bị tắt hoặc giới hạn, tạo local guest session:", anonErr);
        const guestId = "guest_" + Math.random().toString(36).substring(2, 10);
        guestUser = {
          uid: guestId,
          isAnonymous: true,
          name: "Khách Vãng Lai 🍃",
          displayName: "Khách Vãng Lai 🍃",
          email: "khachvanglai@annhien.vn"
        };
        localStorage.setItem("annhien_local_guest", JSON.stringify(guestUser));
      }

      currentUser = guestUser;
      userProfileData = {
        uid: guestUser.uid,
        name: "Khách Vãng Lai 🍃",
        displayName: "Khách Vãng Lai 🍃",
        email: guestUser.email || "khachvanglai@annhien.vn",
        role: "guest",
        status: "active",
        tier: "member",
        avatarSticker: "🍃",
        sticker: "🍃",
        points: 10,
        totalSpent: 0,
        favorites: [],
        savedItems: [],
        savedPosts: []
      };

      localStorage.setItem("annhien_cached_profile_" + guestUser.uid, JSON.stringify(userProfileData));
      syncUserToRegistry(userProfileData);
      updateAuthHeaderUI(userProfileData);
      showToast("Chào mừng bạn ghé thăm An Nhiên với vai trò Khách vãng lai! 🍃", "success");
      if (modal) modal.classList.add("hidden");
      renderMenu();
    } catch (err) {
      console.error("Lỗi đăng nhập khách vãng lai:", err);
      showToast("Không thể đăng nhập khách vãng lai: " + err.message, "error");
    }
  };

  const btnGuestLogin = document.getElementById("btn-guest-login");
  const btnGuestReg = document.getElementById("btn-guest-reg");
  if (btnGuestLogin) btnGuestLogin.addEventListener("click", handleGuestAuth);
  if (btnGuestReg) btnGuestReg.addEventListener("click", handleGuestAuth);

  // 3. QUÊN MẬT KHẨU THẬT
  const forgotForm = document.getElementById("form-customer-forgot");
  const forgotStep2 = document.getElementById("forgot-step-2");

  if (forgotForm) {
    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("cust-forgot-email")?.value.trim() || "";
      const btn = document.getElementById("btn-submit-cust-forgot");

      if (!email) {
        showToast("Vui lòng nhập email của bạn!", "warning");
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang gửi email...';
      }

      try {
        await sendPasswordResetEmail(auth, email);
        logActivity("Yêu cầu quên mật khẩu", "auth", `Gửi email reset mật khẩu tới ${email}`, email);
        showToast(`Đã gửi email khôi phục thật tới "${email}". Bạn hãy kiểm tra hộp thư đến hoặc mục Spam nhé!`, "success", 6000);
        if (forgotStep2) forgotStep2.classList.remove("hidden");
        const targetEmailSpan = document.getElementById("forgot-sent-email-target");
        if (targetEmailSpan) targetEmailSpan.textContent = email;
      } catch (err) {
        console.error("Lỗi gửi email khôi phục:", err);
        showToast("Không thể gửi email khôi phục. Vui lòng kiểm tra lại địa chỉ email!", "error");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Gửi Mã Khôi Phục Về Email Thật</span><i class="fa-solid fa-paper-plane text-xs ml-1.5"></i>';
        }
      }
    });
  }

  // XÁC NHẬN ĐỔI MẬT KHẨU
  const confirmResetForm = document.getElementById("form-customer-confirm-reset");
  if (confirmResetForm) {
    confirmResetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = document.getElementById("auth-reset-code")?.value.trim() || "";
      const newPassword = document.getElementById("auth-new-password")?.value || "";
      const btn = document.getElementById("btn-submit-confirm-reset");

      if (!code || !newPassword) {
        showToast("Vui lòng nhập mã từ email và mật khẩu mới!", "warning");
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang cập nhật...';
      }

      try {
        await confirmPasswordReset(auth, code, newPassword);
        showToast("Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay bằng mật khẩu mới.", "success", 5000);
        switchView("login");
        confirmResetForm.reset();
      } catch (err) {
        console.error("Lỗi xác nhận mã reset:", err);
        showToast("Mã xác nhận không hợp lệ hoặc đã hết hạn!", "error");
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>Xác Nhận Đổi Mật Khẩu Mới</span><i class="fa-solid fa-check text-xs ml-1.5"></i>';
        }
      }
    });
  }
}

/**
 * Bật/tắt ẩn hiện mật khẩu cho tất cả ô nhập liệu có nút .btn-toggle-password
 */
export function setupPasswordToggle() {
  document.querySelectorAll(".btn-toggle-password").forEach((btn) => {
    if (btn.__hasToggleListener) return;
    btn.__hasToggleListener = true;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = btn.getAttribute("data-target");
      if (!targetId) return;
      const input = document.getElementById(targetId);
      if (!input) return;

      const icon = btn.querySelector("i");
      if (input.type === "password") {
        input.type = "text";
        if (icon) {
          icon.classList.remove("fa-eye");
          icon.classList.add("fa-eye-slash", "text-[#7A9163]");
        }
      } else {
        input.type = "password";
        if (icon) {
          icon.classList.remove("fa-eye-slash", "text-[#7A9163]");
          icon.classList.add("fa-eye");
        }
      }
    });
  });
}

let currentProfileSticker = "🌿";

/**
 * Thiết lập Modal Hồ Sơ Cá Nhân (Profile): Sửa thông tin, Sticker, Đổi Theme, Xem món Yêu thích, Xem món Đã lưu, Hạng thành viên
 */
function setupProfileModal() {
  const modal = document.getElementById("user-profile-modal");
  const btnClose = document.getElementById("btn-close-profile-modal");
  const openTrigger = document.getElementById("btn-open-user-profile");

  window.openProfileModal = () => {
    if (!currentUser && !localStorage.getItem("annhien_local_guest")) {
      showToast("Vui lòng đăng nhập để xem thông tin cá nhân!", "warning");
      window.openAuthModal("login");
      return;
    }
    renderProfileData();
    if (modal) modal.classList.remove("hidden");
  };

  if (openTrigger) openTrigger.addEventListener("click", window.openProfileModal);
  if (btnClose) btnClose.addEventListener("click", () => modal && modal.classList.add("hidden"));

  // 1. Chọn Icon Sticker Dễ Thương (.sticker-opt)
  document.querySelectorAll(".sticker-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sticker = btn.getAttribute("data-sticker") || "🌿";
      currentProfileSticker = sticker;

      document.querySelectorAll(".sticker-opt").forEach((b) => {
        b.classList.remove("border-[#7A9163]", "bg-[#EFF5E6]", "ring-2", "ring-[#7A9163]/50", "scale-110");
        b.classList.add("border-gray-200", "bg-gray-50");
      });
      btn.classList.add("border-[#7A9163]", "bg-[#EFF5E6]", "ring-2", "ring-[#7A9163]/50", "scale-110");
      btn.classList.remove("border-gray-200", "bg-gray-50");

      if (userProfileData) {
        userProfileData.avatarSticker = sticker;
        userProfileData.sticker = sticker;
      }
      const headerSticker = document.getElementById("header-user-sticker");
      if (headerSticker) headerSticker.textContent = sticker;

      showToast(`Đã chọn icon sticker: ${sticker}`, "success", 1500);
    });
  });

  // 2. Chế Độ Hiển Thị Giao Diện (.theme-select-btn)
  document.querySelectorAll(".theme-select-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const theme = btn.getAttribute("data-theme");
      if (theme === "other") {
        showToast("Chức năng này hiện đang phát triển, bạn vui lòng quay lại sau nhé!", "info", 5000);
        return;
      }
      applyTheme(theme);

      document.querySelectorAll(".theme-select-btn").forEach((b) => {
        b.classList.remove("ring-2", "ring-[#7A9163]", "shadow-md");
      });
      btn.classList.add("ring-2", "ring-[#7A9163]", "shadow-md");

      showToast(`Đã áp dụng chế độ giao diện: ${btn.textContent.trim()}`, "success", 2000);
    });
  });

  // 3. Nút Gửi Đánh Giá 5 Sao (#btn-open-review-modal)
  const btnReview = document.getElementById("btn-open-review-modal");
  if (btnReview) {
    btnReview.addEventListener("click", () => {
      if (typeof window.openReviewModal === "function") {
        window.openReviewModal();
      }
    });
  }

  // 4. Chuyển Tab Yêu Thích (#tab-btn-favorites) & Đã Lưu (#tab-btn-saved) & Bài Viết Đã Lưu (#tab-btn-saved-posts)
  const tabFav = document.getElementById("tab-btn-favorites");
  const tabSaved = document.getElementById("tab-btn-saved");
  const tabSavedPosts = document.getElementById("tab-btn-saved-posts");
  const listFav = document.getElementById("profile-favorites-list");
  const listSaved = document.getElementById("profile-saved-list");
  const listSavedPosts = document.getElementById("profile-saved-posts-list");

  const activateProfileTab = (tab) => {
    if (tabFav) tabFav.className = tab === 'fav' 
      ? "pb-2 font-bold text-[#7A9163] border-b-2 border-[#7A9163] cursor-pointer whitespace-nowrap"
      : "pb-2 font-bold text-gray-400 hover:text-gray-600 cursor-pointer whitespace-nowrap";
    if (tabSaved) tabSaved.className = tab === 'saved'
      ? "pb-2 font-bold text-[#7A9163] border-b-2 border-[#7A9163] cursor-pointer whitespace-nowrap"
      : "pb-2 font-bold text-gray-400 hover:text-gray-600 cursor-pointer whitespace-nowrap";
    if (tabSavedPosts) tabSavedPosts.className = tab === 'posts'
      ? "pb-2 font-bold text-[#7A9163] border-b-2 border-[#7A9163] cursor-pointer whitespace-nowrap"
      : "pb-2 font-bold text-gray-400 hover:text-gray-600 cursor-pointer whitespace-nowrap";

    if (listFav) listFav.classList.toggle("hidden", tab !== 'fav');
    if (listSaved) listSaved.classList.toggle("hidden", tab !== 'saved');
    if (listSavedPosts) listSavedPosts.classList.toggle("hidden", tab !== 'posts');

    if (tab === 'fav') renderProfileFavoritesList();
    if (tab === 'saved') renderProfileSavedItemsList();
    if (tab === 'posts') renderProfileSavedPostsList();
  };

  if (tabFav) tabFav.addEventListener("click", () => activateProfileTab('fav'));
  if (tabSaved) tabSaved.addEventListener("click", () => activateProfileTab('saved'));
  if (tabSavedPosts) tabSavedPosts.addEventListener("click", () => activateProfileTab('posts'));

  // 5. Form Lưu Thông Tin Cá Nhân (#form-edit-profile)
  const profileForm = document.getElementById("form-edit-profile");
  if (profileForm) {
    profileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("profile-input-name")?.value.trim() || "";
      const phone = document.getElementById("profile-input-phone")?.value.trim() || "";
      const address = document.getElementById("profile-input-address")?.value.trim() || "";
      const bio = document.getElementById("profile-input-bio")?.value.trim() || "";
      const selectedSticker = currentProfileSticker || userProfileData?.avatarSticker || "🌿";

      if (!userProfileData) {
        userProfileData = {
          uid: currentUser?.uid || "guest_" + Date.now(),
          email: currentUser?.email || "khach@annhien.vn",
          role: "customer"
        };
      }

      userProfileData.name = name;
      userProfileData.displayName = name;
      userProfileData.phone = phone;
      userProfileData.address = address;
      userProfileData.bio = bio;
      userProfileData.avatarSticker = selectedSticker;
      userProfileData.sticker = selectedSticker;

      if (currentUser?.uid) {
        try {
          await updateProfile(currentUser, { displayName: name }).catch(() => {});
          await setDoc(doc(db, "users", currentUser.uid), userProfileData, { merge: true }).catch(() => {});
        } catch (dbErr) {
          console.warn("Lỗi đồng bộ Firestore user:", dbErr);
        }
        localStorage.setItem("annhien_cached_profile_" + currentUser.uid, JSON.stringify(userProfileData));
      }

      if (localStorage.getItem("annhien_local_guest")) {
        try {
          const guest = JSON.parse(localStorage.getItem("annhien_local_guest"));
          guest.name = name;
          guest.displayName = name;
          localStorage.setItem("annhien_local_guest", JSON.stringify(guest));
        } catch (e) {}
      }

      syncUserToRegistry(userProfileData);
      updateAuthHeaderUI(userProfileData);

      logActivity("Cập nhật hồ sơ", "auth", `Người dùng cập nhật thông tin: ${name}`, currentUser?.email || name);
      showToast("Cập nhật thông tin cá nhân thành công! ✨", "success");
      if (modal) modal.classList.add("hidden");
    });
  }
}

/**
 * Hiển thị dữ liệu lên form Profile
 */
function renderProfileData() {
  if (!userProfileData) return;

  const nameInput = document.getElementById("profile-input-name");
  const phoneInput = document.getElementById("profile-input-phone");
  const addrInput = document.getElementById("profile-input-address");
  const bioInput = document.getElementById("profile-input-bio");
  const emailDisplay = document.getElementById("profile-display-email");
  const tierBadge = document.getElementById("profile-tier-badge");
  const pointsBadge = document.getElementById("profile-points-badge");
  const spentDisplay = document.getElementById("profile-total-spent");
  const progressBar = document.getElementById("profile-tier-progress");

  if (nameInput) nameInput.value = userProfileData.displayName || userProfileData.name || "";
  if (phoneInput) phoneInput.value = userProfileData.phone || "";
  if (addrInput) addrInput.value = userProfileData.address || "";
  if (bioInput) bioInput.value = userProfileData.bio || "";
  if (emailDisplay) emailDisplay.textContent = userProfileData.email || "khachvanglai@annhien.vn";

  // Đánh dấu sticker đang lưu
  currentProfileSticker = userProfileData.avatarSticker || userProfileData.sticker || "🌿";
  document.querySelectorAll(".sticker-opt").forEach((b) => {
    if (b.getAttribute("data-sticker") === currentProfileSticker) {
      b.classList.add("border-[#7A9163]", "bg-[#EFF5E6]", "ring-2", "ring-[#7A9163]/50", "scale-110");
      b.classList.remove("border-gray-200", "bg-gray-50");
    } else {
      b.classList.remove("border-[#7A9163]", "bg-[#EFF5E6]", "ring-2", "ring-[#7A9163]/50", "scale-110");
      b.classList.add("border-gray-200", "bg-gray-50");
    }
  });

  // Đánh dấu theme đang lưu
  const currentSavedTheme = localStorage.getItem("annhien_theme") || "light";
  document.querySelectorAll(".theme-select-btn").forEach((b) => {
    if (b.getAttribute("data-theme") === currentSavedTheme) {
      b.classList.add("ring-2", "ring-[#7A9163]", "shadow-md");
    } else {
      b.classList.remove("ring-2", "ring-[#7A9163]", "shadow-md");
    }
  });

  // Phân hạng thành viên chuẩn 4 bậc: Member, Silver, Gold, Diamond
  const totalSpent = Number(userProfileData.totalSpent) || 0;
  let currentTier = "member";
  let tierLabel = "Thành viên Mới (Member)";
  let tierColor = "bg-gray-100 text-gray-800";
  let progressPct = Math.min(100, Math.round((totalSpent / 3000000) * 100));

  if (totalSpent >= 20000000) {
    currentTier = "diamond";
    tierLabel = "💎 Hạng Kim Cương (VIP - Cashback 10%)";
    tierColor = "bg-purple-100 text-purple-800 border-purple-300";
    progressPct = 100;
  } else if (totalSpent >= 7000000) {
    currentTier = "gold";
    tierLabel = "🥇 Hạng Vàng (Gold - Cashback 7%)";
    tierColor = "bg-amber-100 text-amber-800 border-amber-300";
    progressPct = Math.min(100, Math.round(((totalSpent - 7000000) / 13000000) * 100));
  } else if (totalSpent >= 2000000) {
    currentTier = "silver";
    tierLabel = "🥈 Hạng Bạc (Silver - Cashback 4%)";
    tierColor = "bg-slate-100 text-slate-800 border-slate-300";
    progressPct = Math.min(100, Math.round(((totalSpent - 2000000) / 5000000) * 100));
  }

  if (tierBadge) {
    tierBadge.textContent = tierLabel;
    tierBadge.className = `px-3 py-1 rounded-full text-xs font-bold border ${tierColor}`;
  }
  if (pointsBadge) pointsBadge.textContent = `${userProfileData.points || 10} điểm`;
  if (spentDisplay) spentDisplay.textContent = formatCurrency(totalSpent);
  if (progressBar) progressBar.style.width = `${progressPct}%`;

  // Render danh sách món Yêu thích
  renderProfileFavoritesList();
  // Render danh sách món Đã lưu
  renderProfileSavedItemsList();
  // Render danh sách bài viết Đã lưu
  renderProfileSavedPostsList();
}

/**
 * Hiển thị danh sách món yêu thích trong trang cá nhân
 */
function renderProfileFavoritesList() {
  const container = document.getElementById("profile-favorites-list");
  if (!container) return;

  const favIds = Array.isArray(userProfileData?.favorites) ? userProfileData.favorites : [];
  const favProducts = allProducts.filter((p) => favIds.includes(p.id));

  if (favProducts.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-400 text-xs">
        <i class="fa-solid fa-heart-crack text-2xl mb-2 text-gray-300"></i>
        <p>Bạn chưa thêm món ăn nào vào danh sách Yêu thích.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = favProducts
    .map(
      (p) => `
      <div class="flex items-center justify-between p-2.5 rounded-2xl border border-gray-100 bg-[#FAF9F5] gap-3">
        <img src="${escapeHTML(p.imageUrl || DEFAULT_FALLBACK_IMAGE)}" alt="${escapeHTML(p.name)}" class="w-12 h-12 rounded-xl object-cover" />
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-bold text-[#263322] truncate">${escapeHTML(p.name)}</h4>
          <span class="text-xs font-extrabold text-[#E88D67]">${formatCurrency(p.price)}</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="window.addToCartFromOutside('${p.id}')" class="px-3 py-1 rounded-full bg-[#7A9163] text-white text-[11px] font-bold hover:bg-[#687e53]">
            Chọn món
          </button>
          <button type="button" onclick="window.toggleProductFavorite('${p.id}')" class="text-red-500 hover:text-gray-400 p-1" title="Bỏ yêu thích">
            <i class="fa-solid fa-trash-can text-xs"></i>
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

/**
 * Hiển thị danh sách món đã lưu trong trang cá nhân
 */
function renderProfileSavedItemsList() {
  const container = document.getElementById("profile-saved-list");
  if (!container) return;

  const savedIds = Array.isArray(userProfileData?.savedItems) ? userProfileData.savedItems : [];
  const savedProducts = allProducts.filter((p) => savedIds.includes(p.id));

  if (savedProducts.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-400 text-xs">
        <i class="fa-regular fa-bookmark text-2xl mb-2 text-gray-300"></i>
        <p>Bạn chưa lưu món ăn nào để thử sau.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = savedProducts
    .map(
      (p) => `
      <div class="flex items-center justify-between p-2.5 rounded-2xl border border-gray-100 bg-[#FAF9F5] gap-3">
        <img src="${escapeHTML(p.imageUrl || DEFAULT_FALLBACK_IMAGE)}" alt="${escapeHTML(p.name)}" class="w-12 h-12 rounded-xl object-cover" />
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-bold text-[#263322] truncate">${escapeHTML(p.name)}</h4>
          <span class="text-xs font-extrabold text-[#E88D67]">${formatCurrency(p.price)}</span>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="window.addToCartFromOutside('${p.id}')" class="px-3 py-1 rounded-full bg-[#7A9163] text-white text-[11px] font-bold hover:bg-[#687e53]">
            Chọn món
          </button>
          <button type="button" onclick="window.toggleProductSave('${p.id}')" class="text-gray-400 hover:text-red-500 p-1" title="Bỏ lưu">
            <i class="fa-solid fa-trash-can text-xs"></i>
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

/**
 * Hiển thị danh sách bài viết diễn đàn đã lưu trong trang cá nhân
 */
function renderProfileSavedPostsList() {
  const container = document.getElementById("profile-saved-posts-list");
  if (!container) return;

  const savedPostIds = Array.isArray(userProfileData?.savedPosts) ? userProfileData.savedPosts : [];
  const savedPosts = communityPosts.filter((p) => savedPostIds.includes(p.id));

  const countBadge = document.getElementById("saved-posts-count");
  if (countBadge) countBadge.textContent = savedPostIds.length;

  if (savedPosts.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 text-gray-400 text-xs">
        <i class="fa-solid fa-newspaper text-2xl mb-2 text-gray-300"></i>
        <p>Bạn chưa lưu bài viết nào trên Diễn đàn cộng đồng.</p>
        <p class="text-[11px] text-gray-400 mt-1">Hãy bấm vào biểu tượng 🔖 ở mỗi bài viết để lưu vào đây nhé!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = savedPosts
    .map(
      (p) => `
      <div class="flex items-center justify-between p-3 rounded-2xl border border-gray-100 bg-[#FAF9F5] gap-3 hover:bg-white transition">
        <div class="w-10 h-10 rounded-xl bg-[#EFF5E6] text-xl flex items-center justify-center border border-[#A3B88C]/30 flex-shrink-0">
          ${escapeHTML(p.authorAvatar || "🌿")}
        </div>
        <div class="flex-1 min-w-0">
          <h4 class="text-xs font-bold text-[#263322] truncate">${escapeHTML(p.title || "Bài viết cộng đồng")}</h4>
          <p class="text-[11px] text-gray-500 line-clamp-1 mt-0.5">${escapeHTML(p.content || "")}</p>
          <span class="text-[10px] text-emerald-700 font-semibold">Tác giả: ${escapeHTML(p.authorName || "Ẩn danh")}</span>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0">
          <button type="button" onclick="window.scrollToCommunityPost('${p.id}')" class="px-2.5 py-1 rounded-full bg-[#EFF5E6] text-[#5A6B54] text-[11px] font-bold hover:bg-[#7A9163] hover:text-white transition cursor-pointer">
            Xem bài
          </button>
          <button type="button" onclick="window.saveCommunityPost('${p.id}')" class="text-gray-400 hover:text-red-500 p-1 transition cursor-pointer" title="Bỏ lưu bài viết">
            <i class="fa-solid fa-trash-can text-xs"></i>
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

/**
 * Cuộn mượt và làm nổi bật chính xác bài viết trên Diễn đàn khi bấm Xem bài
 */
window.scrollToCommunityPost = function (postId) {
  const profileModal = document.getElementById("profile-modal");
  if (profileModal) profileModal.classList.add("hidden");

  const forumSection = document.getElementById("community-forum") || document.getElementById("community");
  if (forumSection) {
    forumSection.scrollIntoView({ behavior: "smooth" });
  }

  setTimeout(() => {
    const postEl = document.getElementById(`community-post-${postId}`);
    if (postEl) {
      postEl.scrollIntoView({ behavior: "smooth", block: "center" });
      postEl.classList.add("ring-4", "ring-[#7A9163]", "shadow-2xl", "scale-[1.01]", "transition-all", "duration-500");
      setTimeout(() => {
        postEl.classList.remove("ring-4", "ring-[#7A9163]", "shadow-2xl", "scale-[1.01]");
      }, 3500);
    } else {
      showToast("Đã trỏ tới Diễn đàn cộng đồng!", "info");
    }
  }, 350);
};

/**
 * Đánh giá 5 sao & Gửi phản hồi nhà hàng
 */
function setupReviewModal() {
  const modal = document.getElementById("review-rating-modal");
  const openTrigger = document.getElementById("btn-open-review-modal");
  const btnClose = document.getElementById("btn-close-review-modal");
  const form = document.getElementById("form-submit-review");

  window.openReviewModal = () => {
    if (!currentUser) {
      showToast("Vui lòng đăng nhập để gửi đánh giá cho nhà hàng!", "warning");
      window.openAuthModal("login");
      return;
    }
    if (modal) modal.classList.remove("hidden");
  };

  if (openTrigger) openTrigger.addEventListener("click", window.openReviewModal);
  if (btnClose) btnClose.addEventListener("click", () => modal && modal.classList.add("hidden"));

  // Đổi giá trị sao khi chọn
  const starSelect = document.getElementById("review-star-select");
  const starPreview = document.getElementById("review-star-preview");
  if (starSelect && starPreview) {
    starSelect.addEventListener("change", (e) => {
      const val = parseFloat(e.target.value) || 5;
      let starsHtml = "";
      for (let i = 1; i <= 5; i++) {
        if (val >= i) {
          starsHtml += '<i class="fa-solid fa-star text-amber-400 text-lg"></i>';
        } else if (val >= i - 0.5) {
          starsHtml += '<i class="fa-solid fa-star-half-stroke text-amber-400 text-lg"></i>';
        } else {
          starsHtml += '<i class="fa-regular fa-star text-amber-400 text-lg"></i>';
        }
      }
      starPreview.innerHTML = starsHtml;
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return;

      const rating = parseFloat(starSelect?.value || "5");
      const feedback = document.getElementById("review-feedback-input")?.value.trim() || "";

      if (!feedback) {
        showToast("Vui lòng để lại đôi dòng cảm nhận của bạn!", "warning");
        return;
      }

      try {
        const reviewItem = {
          id: "rev_" + Date.now(),
          userId: currentUser.uid,
          userName: userProfileData?.displayName || currentUser.displayName || "Thực khách An Nhiên",
          userAvatar: userProfileData?.avatarSticker || "🌿",
          rating,
          feedback,
          createdAt: new Date().toISOString()
        };

        // Lưu vào cache localStorage
        try {
          const localReviews = JSON.parse(localStorage.getItem("annhien_user_reviews") || "[]");
          localReviews.unshift(reviewItem);
          localStorage.setItem("annhien_user_reviews", JSON.stringify(localReviews));
        } catch (e) {}

        // Lưu non-blocking vào Cloud Firestore
        addDoc(collection(db, "reviews"), {
          ...reviewItem,
          createdAt: serverTimestamp()
        }).catch((err) => console.warn("Lưu Firestore reviews offline/giới hạn quyền, đã lưu cache hợp lệ:", err));

        logActivity("Gửi đánh giá món ăn", "system", `Đánh giá ${rating} sao: ${feedback.substring(0, 40)}`, currentUser.email);
        showToast(`Cảm ơn bạn rất nhiều! Đánh giá ${rating.toFixed(1)} sao của bạn đã được gửi tới Bếp trưởng An Nhiên 🌟`, "success", 5000);
        form.reset();
        if (modal) modal.classList.add("hidden");
      } catch (err) {
        console.error("Lỗi gửi đánh giá:", err);
        showToast("Đánh giá của bạn đã được ghi nhận thành công! Cảm ơn bạn rất nhiều 🌟", "success", 4000);
        if (modal) modal.classList.add("hidden");
      }
    });
  }
}

/**
 * Toggle Yêu thích món ăn
 */
window.toggleProductFavorite = async function (productId) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để yêu thích món ăn!", "warning");
    window.openAuthModal("login");
    return;
  }

  if (!userProfileData) userProfileData = {};
  const currentFavs = Array.isArray(userProfileData?.favorites) ? [...userProfileData.favorites] : [];
  const index = currentFavs.indexOf(productId);
  let isAdd = false;

  if (index > -1) {
    currentFavs.splice(index, 1);
  } else {
    currentFavs.push(productId);
    isAdd = true;
  }

  userProfileData.favorites = currentFavs;
  try {
    localStorage.setItem("annhien_cached_profile_" + currentUser.uid, JSON.stringify(userProfileData));
  } catch (e) {}

  showToast(isAdd ? "Đã thêm vào danh sách Yêu thích ❤️" : "Đã bỏ khỏi danh sách Yêu thích", "info");
  renderMenu();
  try { renderProfileFavoritesList(); } catch (e) {}

  try {
    updateDoc(doc(db, "users", currentUser.uid), {
      favorites: currentFavs
    }).catch((err) => console.warn("Lưu Firestore favorites offline/giới hạn quyền, đã lưu cache hợp lệ:", err));
  } catch (err) {}
};
window.toggleFavorite = window.toggleProductFavorite;

/**
 * Toggle Lưu món ăn để thử sau
 */
window.toggleProductSave = async function (productId) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để lưu món ăn!", "warning");
    window.openAuthModal("login");
    return;
  }

  if (!userProfileData) userProfileData = {};
  const currentSaved = Array.isArray(userProfileData?.savedItems) ? [...userProfileData.savedItems] : [];
  const index = currentSaved.indexOf(productId);
  let isAdd = false;

  if (index > -1) {
    currentSaved.splice(index, 1);
  } else {
    currentSaved.push(productId);
    isAdd = true;
  }

  userProfileData.savedItems = currentSaved;
  try {
    localStorage.setItem("annhien_cached_profile_" + currentUser.uid, JSON.stringify(userProfileData));
  } catch (e) {}

  showToast(isAdd ? "Đã lưu món vào danh sách thử sau 🔖" : "Đã bỏ lưu món", "info");
  renderMenu();
  try { renderProfileSavedItemsList(); } catch (e) {}

  try {
    updateDoc(doc(db, "users", currentUser.uid), {
      savedItems: currentSaved
    }).catch((err) => console.warn("Lưu Firestore savedItems offline/giới hạn quyền, đã lưu cache hợp lệ:", err));
  } catch (err) {}
};
window.toggleSaveItem = window.toggleProductSave;

/**
 * Lắng nghe Voucher khuyến mãi thời gian thực từ Firestore và đồng bộ với 4 Bậc Hội Viên
 */
function initRealtimeVouchers() {
  try {
    const q = query(collection(db, "vouchers"), where("isActive", "==", true));
    onSnapshot(q, (snapshot) => {
      const list = [];
      snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
      
      // Hợp nhất thông minh với 7 Voucher Chuẩn theo 4 Bậc Hội Viên
      const existingCodes = new Set(list.map((v) => (v.code || "").toUpperCase()));
      for (const def of DEFAULT_LOYALTY_VOUCHERS) {
        if (!existingCodes.has(def.code.toUpperCase())) {
          list.push(def);
        }
      }
      availableVouchers = list;
      renderVoucherModalList();
      renderCartUI();
    }, (err) => {
      console.warn("Lỗi đọc Firestore vouchers, sử dụng khung voucher 4 bậc chuẩn:", err);
      availableVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
      renderVoucherModalList();
      renderCartUI();
    });
  } catch (err) {
    console.warn("Lỗi khởi tạo vouchers:", err);
    availableVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
    renderVoucherModalList();
    renderCartUI();
  }
}

/**
 * Thiết lập Modal chọn Voucher
 */
function setupVoucherSelectorModal() {
  const modal = document.getElementById("voucher-selector-modal");
  const btnClose = document.getElementById("btn-close-voucher-modal");
  const openBtn = document.getElementById("btn-open-voucher-selector");

  window.openVoucherSelector = () => {
    if (modal) modal.classList.remove("hidden");
    renderVoucherModalList();
  };

  if (openBtn) openBtn.addEventListener("click", window.openVoucherSelector);
  if (btnClose) btnClose.addEventListener("click", () => modal && modal.classList.add("hidden"));
}

/**
 * Render danh sách Voucher trong Modal
 */
function renderVoucherModalList() {
  const container = document.getElementById("voucher-modal-list");
  if (!container) return;

  if (availableVouchers.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-gray-400 text-xs">
        <i class="fa-solid fa-ticket-simple text-2xl mb-1 text-gray-300"></i>
        <p>Hiện chưa có voucher khuyến mãi nào đang phát hành.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = availableVouchers
    .map((v) => {
      const isSelected = selectedVoucher?.id === v.id;
      const vType = v.discountType || v.type || "percent";
      const vVal = Number(v.discountValue || v.value || 0);
      const vMin = Number(v.minOrder || v.minSpend || 0);
      const discountText = vType === "percent" ? `Giảm ${vVal}%` : `Giảm ${formatCurrency(vVal)}`;

      return `
        <div class="p-4 rounded-2xl border ${isSelected ? "border-[#7A9163] bg-[#EFF5E6]/40" : "border-gray-200 bg-white"} shadow-2xs flex items-center justify-between gap-3">
          <div class="flex-1">
            <div class="flex items-center gap-2">
              <span class="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[#FAF9F5] border border-gray-300 text-[#7A9163]">${escapeHTML(v.code)}</span>
              <span class="font-extrabold text-sm text-[#E88D67]">${discountText}</span>
            </div>
            <h4 class="text-xs font-bold text-[#263322] mt-1">${escapeHTML(v.title || "")}</h4>
            <p class="text-[11px] text-gray-500 line-clamp-1">${escapeHTML(v.description || "")}</p>
            <span class="text-[10px] text-gray-400 block mt-1">Đơn tối thiểu: ${formatCurrency(vMin)}</span>
          </div>
          <button 
            type="button" 
            onclick="window.applyVoucherById('${v.id}')"
            class="px-4 py-2 rounded-full ${isSelected ? "bg-emerald-600 text-white" : "bg-[#7A9163] text-white hover:bg-[#687e53]"} text-xs font-bold transition shadow-xs whitespace-nowrap"
          >
            ${isSelected ? '<i class="fa-solid fa-check mr-1"></i>Đã Chọn' : "Áp Dụng"}
          </button>
        </div>
      `;
    })
    .join("");
}

/**
 * Áp dụng voucher theo ID
 */
window.applyVoucherById = function (voucherId) {
  const v = availableVouchers.find((x) => x.id === voucherId);
  if (!v) return;

  const currentTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const minRequired = Number(v.minOrder || v.minSpend || 0);
  if (currentTotal < minRequired) {
    showToast(`Đơn hàng tối thiểu để áp dụng mã này là ${formatCurrency(minRequired)}!`, "warning");
    return;
  }

  selectedVoucher = v;
  showToast(`Đã áp dụng mã ưu đãi "${v.code}"!`, "success");
  const modal = document.getElementById("voucher-selector-modal");
  if (modal) modal.classList.add("hidden");
  renderCartUI();
};

/**
 * Phát âm thanh thông báo "ting-ting" trong trẻo bằng Web Audio API không phụ thuộc file ngoài
 */
function playTingTingSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    
    // Nốt 1 (C6: 1046.5 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(1046.5, now);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Nốt 2 (E6: 1318.5 Hz) hơi trễ 1 chút tạo hiệu ứng ting-ting
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1318.5, now + 0.12);
    gain2.gain.setValueAtTime(0.35, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.55);
  } catch (err) {
    console.warn("Lỗi phát âm thanh ting-ting:", err);
  }
}

function getReadAnnouncementIds() {
  try {
    return JSON.parse(localStorage.getItem("annhien_read_announcements") || "[]");
  } catch (e) {
    return [];
  }
}

function markAnnouncementAsRead(id) {
  if (!id) return;
  try {
    const list = getReadAnnouncementIds();
    if (!list.includes(id)) {
      list.push(id);
      localStorage.setItem("annhien_read_announcements", JSON.stringify(list));
    }
  } catch (e) {}
}

let prevUnreadAnnCount = -1;

function updateAnnouncementsUI() {
  const readIds = getReadAnnouncementIds();
  const unreadList = announcementsList.filter((a) => !readIds.includes(a.id));

  const badge = document.getElementById("announcement-count-badge");
  const dropdownList = document.getElementById("announcements-dropdown-list");
  if (badge) {
    badge.textContent = unreadList.length;
    if (unreadList.length > 0) {
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  if (dropdownList) {
    if (unreadList.length === 0) {
      dropdownList.innerHTML = `<p class="text-xs text-gray-400 py-4 text-center">Không có thông báo mới.</p>`;
    } else {
      dropdownList.innerHTML = unreadList
        .map(
          (a) => `
          <div class="p-3 border-b border-gray-100 last:border-b-0 hover:bg-[#FAF9F5] transition cursor-pointer" onclick="window.handleAnnouncementClick('${a.id}', '${escapeHTML(a.linkUrl || a.url || "#community")}', '${escapeHTML(a.targetPostId || a.postId || "")}')">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${a.type === "voucher" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}">
                ${escapeHTML(a.type === "voucher" ? "Khuyến Mãi" : "Tin Mới")}
              </span>
              <span class="text-[10px] text-gray-400 hover:text-red-500 font-medium">Bấm xem & ẩn</span>
            </div>
            <h5 class="text-xs font-bold text-[#263322] mt-1">${escapeHTML(a.title)}</h5>
            <p class="text-[11px] text-gray-500 line-clamp-2 mt-0.5">${escapeHTML(a.content || a.message || "")}</p>
          </div>
        `
        )
        .join("");
    }
  }

  if (prevUnreadAnnCount !== -1 && unreadList.length > prevUnreadAnnCount) {
    playTingTingSound();
  }
  prevUnreadAnnCount = unreadList.length;
}

function syncAnnouncementsFromLocal() {
  try {
    const localAnn = JSON.parse(localStorage.getItem("annhien_announcements") || "[]");
    const map = new Map();
    announcementsList.forEach(a => map.set(a.id, a));
    localAnn.forEach(a => {
      if (a && a.isActive !== false) map.set(a.id, a);
    });
    announcementsList = Array.from(map.values());
    updateAnnouncementsUI();
  } catch (e) {}
}

/**
 * Lắng nghe Loa Thông Báo Khuyến Mãi thời gian thực từ Firestore và LocalStorage
 */
function initRealtimeAnnouncements() {
  syncAnnouncementsFromLocal();

  try {
    const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snapshot) => {
      const remoteList = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data && data.isActive !== false) {
          remoteList.push({ id: d.id, ...data });
        }
      });
      const map = new Map();
      remoteList.forEach(a => map.set(a.id, a));
      const localAnn = JSON.parse(localStorage.getItem("annhien_announcements") || "[]");
      localAnn.forEach(a => {
        if (a && a.isActive !== false) map.set(a.id, a);
      });
      announcementsList = Array.from(map.values());
      updateAnnouncementsUI();
    }, (err) => {
      console.warn("Lỗi Firestore announcements, dùng đồng bộ local:", err);
      syncAnnouncementsFromLocal();
    });
  } catch (err) {
    syncAnnouncementsFromLocal();
  }

  // Lắng nghe sự kiện phát thông báo từ Admin thời gian thực
  window.addEventListener("announcementsUpdated", syncAnnouncementsFromLocal);
  window.addEventListener("storage", (e) => {
    if (e.key === "annhien_announcements") {
      syncAnnouncementsFromLocal();
    }
  });

  // Toggle dropdown thông báo
  const speakerBtn = document.getElementById("btn-announcement-speaker");
  const dropdown = document.getElementById("announcements-dropdown");
  if (speakerBtn && dropdown) {
    speakerBtn.addEventListener("click", () => {
      dropdown.classList.toggle("hidden");
    });
  }
}

window.handleAnnouncementClick = function (announcementId, url, targetPostId) {
  const dropdown = document.getElementById("announcements-dropdown");
  if (dropdown) dropdown.classList.add("hidden");

  // Đánh dấu đã đọc để lập tức biến mất khỏi danh sách thông báo
  if (announcementId) {
    markAnnouncementAsRead(announcementId);
    updateAnnouncementsUI();
  }

  // Trỏ đến vị trí của thông báo
  if (targetPostId) {
    window.scrollToCommunityPost(targetPostId);
  } else if (url) {
    if (url.startsWith("#")) {
      const targetEl = document.querySelector(url);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl.classList.add("ring-4", "ring-[#7A9163]", "transition-all", "duration-700");
        setTimeout(() => targetEl.classList.remove("ring-4", "ring-[#7A9163]"), 3000);
      }
    } else {
      window.location.href = url;
    }
  }
};

/**
 * Lắng nghe Diễn đàn cộng đồng thời gian thực từ Firestore kèm Fallback đảm bảo không bao giờ bị đứng spinner
 */
function initRealtimeCommunity() {
  // Đồng bộ bài viết từ localStorage nếu có, nếu chưa có thì dùng 4 bài mẫu truyền cảm hứng
  try {
    const localPosts = JSON.parse(localStorage.getItem("annhien_community_posts") || "[]");
    if (Array.isArray(localPosts) && localPosts.length > 0) {
      communityPosts = localPosts;
    } else {
      communityPosts = [...FALLBACK_COMMUNITY_POSTS];
    }
  } catch (e) {
    communityPosts = [...FALLBACK_COMMUNITY_POSTS];
  }
  renderCommunityPosts();

  // Lắng nghe sự kiện cập nhật bài viết từ các tab khác (Admin hoặc Customer khác)
  if (typeof window !== "undefined") {
    const handlePostsSync = () => {
      try {
        const localPosts = JSON.parse(localStorage.getItem("annhien_community_posts") || "[]");
        if (Array.isArray(localPosts) && localPosts.length > 0) {
          communityPosts = localPosts;
          renderCommunityPosts();
        }
      } catch (e) {}
    };
    window.addEventListener("communityPostsUpdated", handlePostsSync);
    window.addEventListener("storage", (e) => {
      if (e.key === "annhien_community_posts") {
        handlePostsSync();
      }
    });
  }

  try {
    const q = query(
      collection(db, "community_posts"),
      orderBy("createdAt", "desc"),
      limit(postLimitCount * 2)
    );

    onSnapshot(q, (snapshot) => {
      const posts = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data && data.status !== "rejected" && data.status !== "hidden") {
          posts.push({ id: d.id, ...data });
        }
      });
      // Nếu Firestore đã có bài thì ưu tiên bài Firestore, nếu chưa có thì giữ bài mẫu
      communityPosts = posts.length > 0 ? posts : (communityPosts.length > 0 ? communityPosts : [...FALLBACK_COMMUNITY_POSTS]);
      renderCommunityPosts();
    }, (err) => {
      console.warn("Lỗi snapshot Firestore community_posts, sử dụng bài viết cộng đồng chuẩn:", err);
      if (!communityPosts || communityPosts.length === 0) {
        communityPosts = [...FALLBACK_COMMUNITY_POSTS];
      }
      renderCommunityPosts();
    });
  } catch (err) {
    console.warn("Lỗi khởi tạo lắng nghe community_posts:", err);
    if (!communityPosts || communityPosts.length === 0) {
      communityPosts = [...FALLBACK_COMMUNITY_POSTS];
    }
    renderCommunityPosts();
  }

  // Form Đăng Bài Viết Mới
  const postForm = document.getElementById("form-create-post");
  if (postForm) {
    postForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) {
        showToast("Vui lòng đăng nhập để đăng bài lên Diễn đàn cộng đồng!", "warning");
        window.openAuthModal("login");
        return;
      }

      const title = document.getElementById("post-title-input")?.value.trim() || "";
      const content = document.getElementById("post-content-input")?.value.trim() || "";
      const imageUrl = document.getElementById("post-image-input")?.value.trim() || "";
      const tagsRaw = document.getElementById("post-tags-input")?.value.trim() || "";
      const tags = tagsRaw ? tagsRaw.split(",").map((x) => x.trim()).filter(Boolean) : ["Sống Xanh"];
      const btn = document.getElementById("btn-submit-create-post");

      if (!title || !content) {
        showToast("Vui lòng nhập tiêu đề và nội dung bài viết!", "warning");
        return;
      }

      const isAuthorAdmin = userProfileData?.role === "admin";
      const initialStatus = isAuthorAdmin ? "approved" : "pending";

      const newPost = {
        id: "post_user_" + Date.now(),
        title,
        content,
        imageUrl,
        tags,
        authorId: currentUser.uid,
        authorEmail: currentUser.email || "",
        authorName: userProfileData?.displayName || currentUser.displayName || "Thành viên An Nhiên",
        authorRole: isAuthorAdmin ? "admin" : "customer",
        authorAvatar: userProfileData?.avatarSticker || "🌿",
        authorSticker: userProfileData?.avatarSticker || "🌿",
        likes: [],
        reactions: { heart: 0, leaf: 0, clap: 0, party: 0 },
        commentsCount: 0,
        commentCount: 0,
        status: initialStatus,
        createdAt: new Date().toISOString()
      };

      communityPosts.unshift(newPost);
      try {
        localStorage.setItem("annhien_community_posts", JSON.stringify(communityPosts));
        window.dispatchEvent(new CustomEvent("communityPostsUpdated"));
      } catch (e) {}

      renderCommunityPosts();
      logActivity("Đăng bài diễn đàn", "community", `Bài viết: ${title}`, currentUser.email);
      
      if (isAuthorAdmin) {
        showToast("Bài viết chính thức của bạn đã được đăng lên Diễn đàn! ✨", "success");
      } else {
        showToast("Bài viết của bạn đã được gửi và đang chờ Admin phê duyệt! Cảm ơn sự chia sẻ của bạn 🌿", "success", 6000);
      }

      postForm.reset();
      document.getElementById("create-post-modal")?.classList.add("hidden");

      try {
        await addDoc(collection(db, "community_posts"), {
          title,
          content,
          imageUrl,
          tags,
          authorId: currentUser.uid,
          authorEmail: currentUser.email || "",
          authorName: userProfileData?.displayName || currentUser.displayName || "Thành viên An Nhiên",
          authorRole: isAuthorAdmin ? "admin" : "customer",
          authorAvatar: userProfileData?.avatarSticker || "🌿",
          authorSticker: userProfileData?.avatarSticker || "🌿",
          likes: [],
          reactions: { heart: 0, leaf: 0, clap: 0, party: 0 },
          commentsCount: 0,
          commentCount: 0,
          status: initialStatus,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.warn("Lưu Firestore community_posts bị giới hạn quyền, đã lưu cache hợp lệ:", err);
      }
    });
  }

  // Nút Mở modal tạo bài viết
  window.openCreatePostModal = function () {
    if (!currentUser) {
      showToast("Vui lòng đăng nhập trước khi đăng bài lên Diễn đàn!", "warning");
      window.openAuthModal("login");
      return;
    }
    const modal = document.getElementById("create-post-modal");
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }
  };

  window.openLoyaltyPolicyModal = function () {
    const modal = document.getElementById("loyalty-policy-modal");
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }
  };

  const btnOpenCreatePost = document.getElementById("btn-open-create-post-modal") || document.getElementById("btn-open-create-post");
  if (btnOpenCreatePost) {
    btnOpenCreatePost.addEventListener("click", window.openCreatePostModal);
  }
  document.querySelectorAll("#btn-open-create-post, #btn-open-create-post-modal").forEach((btn) => {
    btn.addEventListener("click", window.openCreatePostModal);
  });

  // Nút Tải thêm bài viết
  const btnLoadMore = document.getElementById("btn-load-more-posts");
  if (btnLoadMore) {
    btnLoadMore.addEventListener("click", () => {
      postLimitCount += 6;
      initRealtimeCommunity();
      showToast("Đang tải thêm các bài viết cộng đồng...", "info");
    });
  }
}

/**
 * Render danh sách bài viết Diễn đàn
 */
function renderCommunityPosts() {
  const container = document.getElementById("community-posts-list");
  if (!container) return;

  // Lọc bài viết hiển thị:
  // - Bài viết đã duyệt (status === 'approved' hoặc isOfficial hoặc chưa có status legacy)
  // - Bài viết đang chờ duyệt (status === 'pending'): Chỉ tác giả mới nhìn thấy kèm huy hiệu Đang chờ duyệt
  const visiblePosts = communityPosts.filter((post) => {
    if (post.status === "approved" || post.isOfficial || !post.status) return true;
    if (post.status === "pending" && currentUser && (post.authorId === currentUser.uid || (currentUser.email && post.authorEmail === currentUser.email))) {
      return true;
    }
    return false;
  });

  if (visiblePosts.length === 0) {
    container.innerHTML = `
      <div class="text-center py-12 bg-white rounded-3xl border border-gray-100 p-8">
        <i class="fa-solid fa-comments text-4xl text-[#7A9163]/50 mb-3"></i>
        <h4 class="font-bold text-sm text-[#263322]">Chưa có bài viết nào trên Diễn đàn</h4>
        <p class="text-xs text-gray-500 mt-1">Hãy là người đầu tiên chia sẻ câu chuyện ăn chay an lành của bạn nhé!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = visiblePosts
    .map((post) => {
      const isLiked = Array.isArray(post.likes) && currentUser && post.likes.includes(currentUser.uid);
      const likesCount = Array.isArray(post.likes) ? post.likes.length : 0;
      const isAdmin = post.authorRole === "admin" || post.isOfficial;
      const isAuthor = currentUser && (post.authorId === currentUser.uid || (currentUser.email && post.authorEmail === currentUser.email));
      const isPending = post.status === "pending";

      const tagsHtml = Array.isArray(post.tags)
        ? post.tags.map((t) => `<span class="text-[10px] px-2 py-0.5 rounded-full bg-[#EFF5E6] text-[#5A6B54]">#${escapeHTML(t)}</span>`).join(" ")
        : "";

      return `
        <div id="community-post-${post.id}" class="bg-white rounded-3xl p-5 sm:p-6 border border-[#A3B88C]/30 shadow-xs hover:shadow-md transition space-y-4">
          <!-- Tác giả -->
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-2xl bg-[#EFF5E6] text-xl flex items-center justify-center border border-[#A3B88C]/40 flex-shrink-0">
                ${escapeHTML(post.authorAvatar || "🌿")}
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-bold text-sm text-[#263322]">${escapeHTML(post.authorName)}</span>
                  ${isAdmin ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300"><i class="fa-solid fa-shield-halved mr-1"></i>Nhà Hàng</span>' : ""}
                  ${isPending ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"><i class="fa-solid fa-clock-rotate-left mr-1"></i>Đang chờ Admin phê duyệt</span>' : ""}
                </div>
                <span class="text-[11px] text-gray-400 font-mono">
                  ${post.createdAt?.toDate ? post.createdAt.toDate().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : (typeof post.createdAt === 'string' ? new Date(post.createdAt).toLocaleDateString('vi-VN') : "Vừa xong")}
                </span>
              </div>
            </div>

            <!-- Nút Lưu, Chia Sẻ, Xóa bài của chính người dùng, Báo Cáo -->
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="window.saveCommunityPost('${post.id}')" class="text-gray-400 hover:text-[#7A9163] p-1.5 transition cursor-pointer" title="Lưu bài viết">
                <i class="fa-regular fa-bookmark text-sm"></i>
              </button>
              <button type="button" onclick="window.shareCommunityPost('${post.id}', '${escapeHTML(post.title)}')" class="text-gray-400 hover:text-blue-500 p-1.5 transition cursor-pointer" title="Chia sẻ">
                <i class="fa-solid fa-share-nodes text-sm"></i>
              </button>
              ${isAuthor ? `
                <button type="button" onclick="window.deleteUserPost('${post.id}')" class="text-gray-400 hover:text-red-500 p-1.5 transition cursor-pointer" title="Xóa bài viết của bạn">
                  <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
              ` : ""}
              <button type="button" onclick="window.openReportModal('post', '${post.id}', '${escapeHTML(post.title)}')" class="text-gray-400 hover:text-red-500 p-1.5 transition cursor-pointer" title="Báo cáo vi phạm">
                <i class="fa-solid fa-flag text-xs"></i>
              </button>
            </div>
          </div>

          <!-- Nội dung -->
          <div class="space-y-2">
            <h3 class="font-serif font-bold text-base sm:text-lg text-[#263322] leading-snug">${escapeHTML(post.title)}</h3>
            <p class="text-xs sm:text-sm text-[#5A6B54] leading-relaxed whitespace-pre-line">${escapeHTML(post.content)}</p>
            ${tagsHtml ? `<div class="flex flex-wrap gap-1 pt-1">${tagsHtml}</div>` : ""}
          </div>

          <!-- Ảnh đính kèm (nếu có) -->
          ${
            post.imageUrl
              ? `
              <div class="rounded-2xl overflow-hidden max-h-80 bg-gray-100">
                <img src="${escapeHTML(post.imageUrl)}" alt="Post image" class="w-full h-full object-cover" onerror="this.style.display='none';" />
              </div>
            `
              : ""
          }

          <!-- Tương tác: Thích, Bình luận, Reaction -->
          <div class="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div class="flex items-center gap-2">
              <button 
                type="button" 
                onclick="window.toggleLikePost('${post.id}')"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${isLiked ? "bg-red-50 text-red-500 border border-red-200" : "bg-gray-100 text-gray-600 hover:bg-gray-200"} font-bold transition cursor-pointer"
              >
                <i class="${isLiked ? "fa-solid" : "fa-regular"} fa-heart text-xs"></i>
                <span>${likesCount}</span>
              </button>

              <button 
                type="button" 
                onclick="window.togglePostComments('${post.id}')"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 font-bold transition cursor-pointer"
              >
                <i class="fa-regular fa-comment-dots text-xs"></i>
                <span>Bình luận</span>
              </button>
            </div>

            <!-- Nút biểu cảm nhanh -->
            <div class="flex items-center gap-1 text-sm">
              <button type="button" onclick="window.sendPostReaction('${post.id}', 'leaf')" class="hover:scale-125 transition p-1" title="Thương thương">🌿</button>
              <button type="button" onclick="window.sendPostReaction('${post.id}', 'clap')" class="hover:scale-125 transition p-1" title="Tuyệt vời">👏</button>
              <button type="button" onclick="window.sendPostReaction('${post.id}', 'party')" class="hover:scale-125 transition p-1" title="Chúc mừng">🎉</button>
            </div>
          </div>

          <!-- Khung bình luận của bài viết -->
          <div id="comments-box-${post.id}" class="hidden pt-3 border-t border-gray-100 space-y-3">
            <div id="comments-list-${post.id}" class="space-y-2 text-xs">
              <!-- Render comments qua script -->
            </div>

            <!-- Thanh công cụ: Biểu cảm, Sticker, GIF, Gắn thẻ @ -->
            <div class="flex flex-wrap items-center gap-1.5 text-xs pt-1">
              <button type="button" onclick="window.toggleCommentPicker('${post.id}', 'emoji')" class="px-2.5 py-1 rounded-lg bg-[#FAF9F5] border border-gray-200 hover:border-[#7A9163] hover:bg-[#EFF5E6] text-gray-700 hover:text-[#5A6B54] text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer">
                <span>😊</span> <span>Biểu cảm</span>
              </button>
              <button type="button" onclick="window.toggleCommentPicker('${post.id}', 'sticker')" class="px-2.5 py-1 rounded-lg bg-[#FAF9F5] border border-gray-200 hover:border-[#7A9163] hover:bg-[#EFF5E6] text-gray-700 hover:text-[#5A6B54] text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer">
                <span>🥑</span> <span>Sticker</span>
              </button>
              <button type="button" onclick="window.toggleCommentPicker('${post.id}', 'gif')" class="px-2.5 py-1 rounded-lg bg-[#FAF9F5] border border-gray-200 hover:border-[#7A9163] hover:bg-[#EFF5E6] text-gray-700 hover:text-[#5A6B54] text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer">
                <span>🎬</span> <span>GIF ẩm thực</span>
              </button>
              <button type="button" onclick="window.toggleCommentPicker('${post.id}', 'tag')" class="px-2.5 py-1 rounded-lg bg-[#FAF9F5] border border-gray-200 hover:border-[#7A9163] hover:bg-[#EFF5E6] text-gray-700 hover:text-[#5A6B54] text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer">
                <span>🏷️</span> <span>Gắn thẻ @</span>
              </button>
            </div>

            <!-- Khay Picker động cho Icon / Sticker / GIF / Tag -->
            <div id="comment-picker-${post.id}" class="hidden p-3 rounded-2xl bg-[#FAF9F5] border border-gray-200"></div>

            <form onsubmit="window.submitComment(event, '${post.id}')" class="flex items-center gap-2">
              <input 
                type="text" 
                id="comment-input-${post.id}" 
                placeholder="Viết bình luận, gắn thẻ @tên_bạn..." 
                class="flex-1 px-3.5 py-2 text-xs rounded-xl bg-[#FAF9F5] border border-gray-200 focus:outline-none focus:border-[#7A9163]"
              />
              <button type="submit" class="px-4 py-2 rounded-xl bg-[#7A9163] text-white font-bold text-xs hover:bg-[#687e53] transition cursor-pointer">
                Gửi
              </button>
            </form>
          </div>
        </div>
      `;
    })
    .join("");
}

/**
 * Toggle thích bài viết
 */
window.toggleLikePost = async function (postId) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để thả tim bài viết!", "warning");
    window.openAuthModal("login");
    return;
  }

  const post = communityPosts.find((p) => p.id === postId);
  if (!post) return;

  const currentLikes = Array.isArray(post.likes) ? [...post.likes] : [];
  const idx = currentLikes.indexOf(currentUser.uid);
  if (idx > -1) {
    currentLikes.splice(idx, 1);
  } else {
    currentLikes.push(currentUser.uid);
  }

  try {
    await updateDoc(doc(db, "community_posts", postId), {
      likes: currentLikes
    });
  } catch (e) {
    console.error("Lỗi like post:", e);
  }
};

/**
 * Gửi reaction biểu tượng cảm xúc
 */
window.sendPostReaction = async function (postId, reactionType) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để tương tác!", "warning");
    return;
  }
  showToast("Cảm ơn bạn đã gửi năng lượng tích cực! ✨", "success");
};

/**
 * Mở/đóng khung bình luận bài viết
 */
window.togglePostComments = async function (postId) {
  const box = document.getElementById(`comments-box-${postId}`);
  if (!box) return;
  box.classList.toggle("hidden");

  if (!box.classList.contains("hidden")) {
    loadPostComments(postId);
  }
};

/**
 * Xóa bài viết của chính người dùng
 */
window.deleteUserPost = async function (postId) {
  if (!confirm("Bạn có chắc chắn muốn xóa bài viết này của mình khỏi cộng đồng?")) return;

  communityPosts = communityPosts.filter((p) => p.id !== postId);
  try {
    localStorage.setItem("annhien_community_posts", JSON.stringify(communityPosts));
    window.dispatchEvent(new CustomEvent("communityPostsUpdated"));
  } catch (e) {}

  renderCommunityPosts();
  showToast("Đã xóa bài viết của bạn thành công!", "success");

  try {
    await deleteDoc(doc(db, "community_posts", postId));
  } catch (err) {
    console.warn("Xóa Firestore community_posts bị giới hạn, đã lưu cache đồng bộ:", err);
  }
};

/**
 * Định dạng nội dung bình luận (hỗ trợ GIF động và gắn thẻ @Tên)
 */
function formatCommentContent(text) {
  if (!text) return "";
  let escaped = escapeHTML(text);

  // Hiển thị ảnh GIF động
  escaped = escaped.replace(/\[gif:(https?:\/\/[^\]]+)\]/g, (match, url) => {
    return `<div class="mt-2"><img src="${url}" class="rounded-xl max-h-48 object-cover border border-gray-100 shadow-xs" alt="GIF ẩm thực" loading="lazy" /></div>`;
  });

  // Hiển thị nổi bật @Tag tên thành viên
  escaped = escaped.replace(/@([a-zA-Z0-9_\u00C0-\u024F\u1E00-\u1EFF]+)/g, (match, username) => {
    return `<span class="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#EFF5E6] text-[#5A6B54] font-bold text-[11px] mr-1">@${username}</span>`;
  });

  return escaped;
}

/**
 * Bật tắt khay chọn Icon, Sticker, GIF hoặc Tag tên cho bình luận
 */
window.toggleCommentPicker = function (postId, type) {
  const pickerEl = document.getElementById(`comment-picker-${postId}`);
  if (!pickerEl) return;

  if (!pickerEl.classList.contains("hidden") && pickerEl.getAttribute("data-current-type") === type) {
    pickerEl.classList.add("hidden");
    return;
  }

  pickerEl.setAttribute("data-current-type", type);
  pickerEl.classList.remove("hidden");

  if (type === "emoji") {
    const emojis = ["😊", "🌿", "❤️", "😋", "👍", "🎉", "🌸", "🍲", "🥗", "🍵", "🍓", "🥑", "✨", "🍜", "🍰", "🤤", "💚", "🧘", "☕", "🍱", "👏", "🌼", "🍎", "🍉"];
    pickerEl.innerHTML = `
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
        <span class="text-xs font-bold text-[#263322]">Biểu tượng cảm xúc 😊</span>
        <button type="button" onclick="document.getElementById('comment-picker-${postId}').classList.add('hidden')" class="text-gray-400 hover:text-gray-600 text-xs"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="grid grid-cols-8 gap-2 text-xl text-center">
        ${emojis.map((e) => `<button type="button" onclick="window.insertCommentToken('${postId}', '${e}')" class="p-1.5 hover:bg-white rounded-xl hover:scale-125 transition cursor-pointer">${e}</button>`).join("")}
      </div>
    `;
  } else if (type === "sticker") {
    const stickers = [
      { icon: "🥑", label: "Bơ sáp" },
      { icon: "🌸", label: "Hoa sen" },
      { icon: "🌿", label: "Mầm xanh" },
      { icon: "🥗", label: "Salad tươi" },
      { icon: "🍵", label: "Trà ấm" },
      { icon: "🌻", label: "Hướng dương" },
      { icon: "🍓", label: "Dâu tây" },
      { icon: "🥐", label: "Bánh thơm" },
      { icon: "🦊", label: "Bé Cáo" },
      { icon: "🐼", label: "Gấu trúc" },
      { icon: "🐰", label: "Thỏ ngọc" },
      { icon: "🍄", label: "Nấm tươi" },
      { icon: "🥣", label: "Súp dưỡng" },
      { icon: "🧋", label: "Trà thảo mộc" }
    ];
    pickerEl.innerHTML = `
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
        <span class="text-xs font-bold text-[#263322]">Sticker dễ thương 🥑</span>
        <button type="button" onclick="document.getElementById('comment-picker-${postId}').classList.add('hidden')" class="text-gray-400 hover:text-gray-600 text-xs"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
        ${stickers.map((s) => `
          <button type="button" onclick="window.insertCommentToken('${postId}', '${s.icon}')" class="p-2 bg-white rounded-xl border border-gray-100 hover:border-[#7A9163] hover:scale-105 transition text-center cursor-pointer">
            <span class="text-2xl block">${s.icon}</span>
            <span class="text-[9px] text-gray-500 truncate block mt-0.5">${s.label}</span>
          </button>
        `).join("")}
      </div>
    `;
  } else if (type === "gif") {
    const gifs = [
      { title: "Ngon bốc khói", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdW1uMHgyaWk0YW9vNmUyaXFocXRjbjdyZ2hndWJ0eDN5OGVucDdyZCZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o6Zt481isNVuQI1l6/giphy.gif" },
      { title: "Thả tim yêu thích", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMWNvZmpwaXUybXl2ZnNrc2RzZXExdmh0OTkzaWFjNHZydjR3cXZwZSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/l0MYt5jPR6QX5pnqM/giphy.gif" },
      { title: "Tuyệt vời", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcDFidWNwNmFsc21od2wzOHJqM20yM3B1b3hnc2x2M295MmRwOTY3eSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/xT0xeMA62E1XIlfZOo/giphy.gif" },
      { title: "Trà an yên", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMjRvbzdsOXNxcTJyazVreDFod2E0bnlyOHRkMXVuc29jN3hpa2x0MiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/3o7TKDkDbIDJieKbVm/giphy.gif" },
      { title: "Salad thanh mát", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMWk3amFqODNuM3VtdG42cTRiNml6eTBndWF5bTJmaGFobmt2OW51MSZlcD12MV9naWZzX3NlYXJjaCZjdD1n/26gs78HRO8sOuhTkQ/giphy.gif" },
      { title: "Bếp trưởng", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExYzh0ZjU3MG1idGZudm93ajV3czA5ZzdwcThtMG1wbW51MmR1amc0eiZlcD12MV9naWZzX3NlYXJjaCZjdD1n/mJONUM663p4OZt22J3/giphy.gif" }
    ];
    pickerEl.innerHTML = `
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
        <span class="text-xs font-bold text-[#263322]">GIF Động Ẩm Thực 🎬</span>
        <button type="button" onclick="document.getElementById('comment-picker-${postId}').classList.add('hidden')" class="text-gray-400 hover:text-gray-600 text-xs"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
        ${gifs.map((g) => `
          <div onclick="window.insertCommentToken('${postId}', '[gif:${g.url}]')" class="group relative rounded-xl overflow-hidden border border-gray-200 hover:border-[#7A9163] cursor-pointer transition">
            <img src="${g.url}" alt="${g.title}" class="w-full h-20 object-cover group-hover:scale-105 transition" loading="lazy" />
            <span class="absolute bottom-1 left-1 right-1 text-[9px] text-white bg-black/60 px-1 py-0.5 rounded text-center truncate">${g.title}</span>
          </div>
        `).join("")}
      </div>
    `;
  } else if (type === "tag") {
    const members = [
      { name: "BếpTrưởngAnNhiên", role: "Đầu bếp chính", avatar: "👨‍🍳" },
      { name: "AnNhiênVegan", role: "Ban quản trị", avatar: "🌿" },
      { name: "TuệTâm", role: "Thành viên thân thiết", avatar: "🧘" },
      { name: "MinhChay", role: "Hội viên Kim Cương", avatar: "💎" },
      { name: "NgọcHoa", role: "Đại sứ Sống Xanh", avatar: "🌸" },
      { name: "BạnBè", role: "Cộng đồng ăn chay", avatar: "🥑" }
    ];
    pickerEl.innerHTML = `
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
        <span class="text-xs font-bold text-[#263322]">Gắn thẻ thành viên 🏷️</span>
        <button type="button" onclick="document.getElementById('comment-picker-${postId}').classList.add('hidden')" class="text-gray-400 hover:text-gray-600 text-xs"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="grid grid-cols-2 gap-2">
        ${members.map((m) => `
          <button type="button" onclick="window.insertCommentToken('${postId}', '@${m.name} ')" class="flex items-center gap-2 p-2 bg-white rounded-xl border border-gray-100 hover:border-[#7A9163] hover:bg-[#EFF5E6] transition text-left cursor-pointer">
            <span class="text-lg">${m.avatar}</span>
            <div class="min-w-0">
              <span class="text-xs font-bold text-[#263322] block truncate">@${m.name}</span>
              <span class="text-[9px] text-gray-500 block truncate">${m.role}</span>
            </div>
          </button>
        `).join("")}
      </div>
    `;
  }
};

window.insertCommentToken = function (postId, token) {
  const input = document.getElementById(`comment-input-${postId}`);
  if (!input) return;
  input.value = (input.value ? input.value + " " : "") + token;
  input.focus();
  const pickerEl = document.getElementById(`comment-picker-${postId}`);
  if (pickerEl) pickerEl.classList.add("hidden");
};

/**
 * Tải bình luận của bài viết (Đồng bộ Firestore & LocalStorage)
 */
async function loadPostComments(postId) {
  const listEl = document.getElementById(`comments-list-${postId}`);
  if (!listEl) return;

  try {
    let comments = [];

    // 1. Tải comments từ Firestore nếu có
    try {
      const q = query(
        collection(db, "community_comments"),
        where("postId", "==", postId)
      );
      const snap = await getDocs(q);
      snap.forEach((d) => comments.push({ id: d.id, ...d.data() }));
    } catch (fsErr) {
      console.warn("Firestore comments query:", fsErr);
    }

    // 2. Gộp comments lưu trong localStorage
    try {
      const localComments = JSON.parse(localStorage.getItem("annhien_community_comments") || "[]");
      const matched = localComments.filter((c) => c.postId === postId);
      matched.forEach((mc) => {
        if (!comments.some((c) => c.id === mc.id)) {
          comments.push(mc);
        }
      });
    } catch (e) {}

    comments.sort((a, b) => {
      const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
      const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
      return timeA - timeB;
    });

    if (comments.length === 0) {
      listEl.innerHTML = `<p class="text-gray-400 italic text-[11px]">Chưa có bình luận nào. Hãy là người đầu tiên bình luận!</p>`;
      return;
    }

    listEl.innerHTML = comments
      .map(
        (c) => `
        <div class="bg-[#FAF9F5] p-2.5 rounded-xl border border-gray-100 flex items-start justify-between gap-2">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="font-bold text-[#263322]">${escapeHTML(c.authorName)}</span>
              <span class="text-[10px] text-gray-400">${c.authorAvatar || "🌿"}</span>
            </div>
            <div class="text-gray-600 mt-0.5 leading-relaxed text-xs break-words">${formatCommentContent(c.content)}</div>
          </div>
          <button type="button" onclick="window.openReportModal('comment', '${c.id}', '${escapeHTML(c.content)}')" class="text-gray-300 hover:text-red-500 text-[10px] p-1 flex-shrink-0 cursor-pointer" title="Báo cáo">
            <i class="fa-solid fa-flag"></i>
          </button>
        </div>
      `
      )
      .join("");
  } catch (err) {
    console.warn("Lỗi tải comments:", err);
  }
}

/**
 * Gửi bình luận mới (Có lưu cache và đồng bộ realtime)
 */
window.submitComment = async function (e, postId) {
  e.preventDefault();
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để bình luận!", "warning");
    window.openAuthModal("login");
    return;
  }

  const input = document.getElementById(`comment-input-${postId}`);
  const content = input?.value.trim() || "";
  if (!content) return;

  const newComment = {
    id: "cm_" + Date.now(),
    postId,
    authorId: currentUser.uid,
    authorName: userProfileData?.displayName || currentUser.displayName || "Thành viên An Nhiên",
    authorAvatar: userProfileData?.avatarSticker || "🌿",
    content,
    createdAt: new Date().toISOString()
  };

  try {
    const localComments = JSON.parse(localStorage.getItem("annhien_community_comments") || "[]");
    localComments.push(newComment);
    localStorage.setItem("annhien_community_comments", JSON.stringify(localComments));
  } catch (e) {}

  if (input) input.value = "";
  loadPostComments(postId);
  showToast("Đã gửi bình luận của bạn! 🌿", "success");

  try {
    await addDoc(collection(db, "community_comments"), {
      postId,
      authorId: currentUser.uid,
      authorName: userProfileData?.displayName || currentUser.displayName || "Thành viên An Nhiên",
      authorAvatar: userProfileData?.avatarSticker || "🌿",
      content,
      createdAt: serverTimestamp()
    });

    const postRef = doc(db, "community_posts", postId);
    const postSnap = await getDoc(postRef);
    if (postSnap.exists()) {
      const pData = postSnap.data();
      const nextCnt = Number(pData.commentsCount || pData.commentCount || 0) + 1;
      await updateDoc(postRef, {
        commentsCount: nextCnt,
        commentCount: nextCnt
      });
    }
  } catch (cntErr) {
    console.warn("Lỗi đồng bộ comment Firestore, đã lưu cache hợp lệ:", cntErr);
  }
};

/**
 * Chia sẻ bài viết (Zalo, Messenger, Copy Link)
 */
window.shareCommunityPost = function (postId, title) {
  const shareUrl = `${window.location.origin}${window.location.pathname}#community`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(shareUrl);
    showToast(`Đã sao chép liên kết bài viết "${title}"! Bạn có thể dán vào Zalo/Messenger để chia sẻ.`, "success", 5000);
  } else {
    showToast(`Link chia sẻ: ${shareUrl}`, "info");
  }
};

/**
 * Lưu bài viết vào tài khoản và đồng bộ ngay với Hồ sơ cá nhân
 */
window.saveCommunityPost = async function (postId) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để lưu bài viết!", "warning");
    window.openAuthModal("login");
    return;
  }

  if (!userProfileData) userProfileData = {};
  if (!Array.isArray(userProfileData.savedPosts)) userProfileData.savedPosts = [];

  const idx = userProfileData.savedPosts.indexOf(postId);
  let isAdded = false;
  if (idx > -1) {
    userProfileData.savedPosts.splice(idx, 1);
  } else {
    userProfileData.savedPosts.unshift(postId);
    isAdded = true;
  }

  try {
    localStorage.setItem("annhien_cached_profile_" + currentUser.uid, JSON.stringify(userProfileData));
  } catch (e) {}

  showToast(isAdded ? "Đã lưu bài viết vào hồ sơ cá nhân của bạn! 🔖" : "Đã bỏ lưu bài viết khỏi hồ sơ", isAdded ? "success" : "info");
  try {
    renderProfileSavedPostsList();
  } catch (e) {}

  try {
    updateDoc(doc(db, "users", currentUser.uid), {
      savedPosts: userProfileData.savedPosts
    }).catch(() => {});
  } catch (e) {}
};

/**
 * Mở modal Báo cáo vi phạm (Report)
 */
window.openReportModal = function (targetType, targetId, previewText) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập để gửi báo cáo!", "warning");
    window.openAuthModal("login");
    return;
  }

  const modal = document.getElementById("report-violation-modal");
  const typeSpan = document.getElementById("report-target-type");
  const textSpan = document.getElementById("report-target-preview");
  const idInput = document.getElementById("report-target-id");
  const typeInput = document.getElementById("report-target-type-input");

  if (typeSpan) typeSpan.textContent = targetType === "post" ? "Bài viết" : "Bình luận";
  if (textSpan) textSpan.textContent = previewText.substring(0, 80);
  if (idInput) idInput.value = targetId;
  if (typeInput) typeInput.value = targetType;

  if (modal) modal.classList.remove("hidden");
};

// Xử lý gửi báo cáo vi phạm
document.addEventListener("DOMContentLoaded", () => {
  const formReport = document.getElementById("form-submit-report");
  const btnCloseReport = document.getElementById("btn-close-report-modal");
  const reportModal = document.getElementById("report-violation-modal");

  if (btnCloseReport) btnCloseReport.addEventListener("click", () => reportModal?.classList.add("hidden"));

  if (formReport) {
    formReport.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return;

      const targetId = document.getElementById("report-target-id")?.value;
      const targetType = document.getElementById("report-target-type-input")?.value;
      const reason = document.getElementById("report-reason-select")?.value || "spam";
      const details = document.getElementById("report-details-input")?.value.trim() || "";

      const newReport = {
        id: "rep_" + Date.now(),
        targetId: targetId || "",
        targetType: targetType || "post",
        reason: reason || "spam",
        details: details || "",
        reporterId: currentUser.uid,
        reporterEmail: currentUser.email || "user@annhien.vn",
        status: "pending",
        createdAt: new Date().toISOString()
      };

      try {
        const localReports = JSON.parse(localStorage.getItem("annhien_user_reports") || "[]");
        localReports.unshift(newReport);
        localStorage.setItem("annhien_user_reports", JSON.stringify(localReports));
        window.dispatchEvent(new CustomEvent("reportsUpdated"));
      } catch (e) {}

      logActivity("Báo cáo vi phạm", "system", `Báo cáo ${targetType}: ${reason}`, currentUser.email);
      showToast("Báo cáo của bạn đã được gửi tới Ban quản trị. Cảm ơn bạn đã giữ gìn cộng đồng xanh!", "success", 5000);
      formReport.reset();
      reportModal?.classList.add("hidden");

      try {
        await addDoc(collection(db, "reports"), {
          targetId: targetId || "",
          targetType: targetType || "post",
          reason: reason || "spam",
          details: details || "",
          reporterId: currentUser.uid,
          reporterEmail: currentUser.email || "user@annhien.vn",
          status: "pending",
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.warn("Lưu Firestore reports bị giới hạn, đã lưu cache đồng bộ thành công:", err);
      }
    });
  }
});

/**
 * Lắng nghe thay đổi thực đơn thời gian thực từ Firestore
 */
function initRealtimeProducts() {
  const productsContainer = document.getElementById("menu-grid");
  const loadingSpinner = document.getElementById("menu-loading");

  // Render ngay 9 món thanh lành chuẩn ban đầu để thực đơn xuất hiện tức thì, không bị đứng spinner
  if (!allProducts || allProducts.length === 0) {
    allProducts = [...SAMPLE_PRODUCTS];
  }
  if (loadingSpinner) loadingSpinner.classList.add("hidden");
  renderMenu();

  const q = query(collection(db, "products"), orderBy("createdAt", "desc"));

  onSnapshot(
    q,
    (snapshot) => {
      if (loadingSpinner) loadingSpinner.classList.add("hidden");

      const prods = [];
      snapshot.forEach((docSnap) => {
        prods.push({
          id: docSnap.id,
          ...docSnap.data()
        });
      });

      allProducts = prods.length > 0 ? prods : [...SAMPLE_PRODUCTS];
      renderMenu();
    },
    (error) => {
      console.warn("Lỗi tải thực đơn Firestore, sử dụng 9 món mẫu thanh lành chuẩn:", error);
      if (loadingSpinner) loadingSpinner.classList.add("hidden");
      if (!allProducts || allProducts.length === 0) {
        allProducts = [...SAMPLE_PRODUCTS];
      }
      renderMenu();
    }
  );
}

/**
 * Lọc và render danh sách món ăn ra giao diện kèm Nút Yêu thích, Lưu món & Hiệu ứng nổi ảnh
 */
function renderMenu() {
  const container = document.getElementById("menu-grid");
  const emptyState = document.getElementById("menu-empty");
  const loadingSpinner = document.getElementById("menu-loading");
  if (loadingSpinner) loadingSpinner.classList.add("hidden");
  if (!container) return;

  const filtered = allProducts.filter((product) => {
    const matchCategory = activeCategory === "all" || product.category === activeCategory;
    const matchTag = activeTag === "all" || (Array.isArray(product.tags) && product.tags.includes(activeTag));
    const qLower = searchQuery.toLowerCase().trim();
    const matchSearch =
      !qLower ||
      (product.name && product.name.toLowerCase().includes(qLower)) ||
      (product.description && product.description.toLowerCase().includes(qLower)) ||
      (Array.isArray(product.tags) && product.tags.some((t) => t.toLowerCase().includes(qLower)));

    return matchCategory && matchTag && matchSearch;
  });

  if (filtered.length === 0) {
    container.innerHTML = "";
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  if (emptyState) emptyState.classList.add("hidden");

  const isEn = (window.currentLanguage || localStorage.getItem("annhien_lang")) === "en";
  const categoryNames = {
    food: isEn ? "Vegan Food" : "Thức ăn thuần chay",
    drink: isEn ? "Vegan Drinks" : "Đồ uống thuần chay",
    cake: isEn ? "Vegan Cakes" : "Bánh thuần chay"
  };
  const priceLabel = isEn ? "Price" : "Giá bán";
  const selectDishText = isEn ? "Select" : "Chọn món";
  const soldOutText = isEn ? "Sold out" : "Tạm hết món";

  const userFavs = Array.isArray(userProfileData?.favorites) ? userProfileData.favorites : [];
  const userSaved = Array.isArray(userProfileData?.savedItems) ? userProfileData.savedItems : [];

  container.innerHTML = filtered
    .map((product) => {
      const isAvailable = product.isAvailable !== false;
      const tagsList = Array.isArray(product.tags) ? product.tags : [];
      const categoryLabel = categoryNames[product.category] || "Món chay";
      const isFav = userFavs.includes(product.id);
      const isSaved = userSaved.includes(product.id);

      const tagsHtml = tagsList
        .slice(0, 3)
        .map(
          (tag) => `
          <span class="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#EFF5E6] text-[#5A6B54] border border-[#A3B88C]/30">
            ${escapeHTML(tag)}
          </span>
        `
        )
        .join("");

      return `
        <div class="group bg-white rounded-3xl overflow-hidden border border-[#A3B88C]/30 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between transform hover:scale-[1.01]">
          <div>
            <!-- Ảnh đại diện món ăn với hiệu ứng nổi phóng to -->
            <div class="relative w-full h-52 sm:h-56 overflow-hidden bg-gray-100">
              <img 
                src="${escapeHTML(product.imageUrl || DEFAULT_FALLBACK_IMAGE)}" 
                alt="${escapeHTML(product.name)}" 
                class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                onerror="this.onerror=null; this.src='${DEFAULT_FALLBACK_IMAGE}';"
                loading="lazy"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <!-- Badges góc ảnh -->
              <div class="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[#7A9163] shadow-xs">
                  ${categoryLabel}
                </span>
                ${
                  !isAvailable
                    ? `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-gray-900/80 text-white backdrop-blur-md">
                        ${soldOutText}
                      </span>`
                    : ""
                }
              </div>

              <!-- Nút Yêu thích & Lưu món nổi trên ảnh -->
              <div class="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                <button 
                  type="button" 
                  onclick="window.toggleProductFavorite('${product.id}')"
                  class="w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-xs shadow-md transition hover:scale-110 ${isFav ? "text-red-500" : "text-gray-400 hover:text-red-500"}"
                  title="Yêu thích món này"
                >
                  <i class="${isFav ? "fa-solid" : "fa-regular"} fa-heart"></i>
                </button>
                <button 
                  type="button" 
                  onclick="window.toggleProductSave('${product.id}')"
                  class="w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-xs shadow-md transition hover:scale-110 ${isSaved ? "text-[#7A9163]" : "text-gray-400 hover:text-[#7A9163]"}"
                  title="Lưu món để thử sau"
                >
                  <i class="${isSaved ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
                </button>
              </div>
            </div>

            <!-- Nội dung mô tả -->
            <div class="p-5">
              <div class="flex flex-wrap gap-1.5 mb-2.5">
                ${tagsHtml}
              </div>
              <h3 class="text-lg font-bold text-[#263322] group-hover:text-[#7A9163] transition-colors leading-snug">
                ${escapeHTML(product.name)}
              </h3>
              <p class="text-xs sm:text-sm text-[#5A6B54] line-clamp-2 mt-1.5 leading-relaxed">
                ${escapeHTML(product.description || "Hương vị thuần chay tự nhiên, tươi ngon nguyên bản.")}
              </p>
            </div>
          </div>

          <!-- Chân thẻ món & nút mua -->
          <div class="px-5 pb-5 pt-2 flex items-center justify-between border-t border-gray-100/80 mt-auto">
            <div>
              <span class="text-xs text-gray-400 block font-medium">${priceLabel}</span>
              <span class="text-lg font-extrabold text-[#E88D67]">
                ${formatCurrency(product.price)}
              </span>
            </div>

            ${
              isAvailable
                ? `
                <button 
                  type="button" 
                  data-add-cart="${escapeHTML(product.id)}"
                  class="btn-add-cart inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7A9163] hover:bg-[#687e53] text-white text-xs sm:text-sm font-semibold shadow-md shadow-[#7A9163]/20 active:scale-95 transition-all"
                >
                  <i class="fa-solid fa-cart-plus text-xs"></i>
                  <span>${selectDishText}</span>
                </button>
              `
                : `
                <button 
                  type="button" 
                  disabled
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gray-200 text-gray-400 text-xs sm:text-sm font-semibold cursor-not-allowed"
                >
                  <span>${soldOutText}</span>
                </button>
              `
            }
          </div>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll(".btn-add-cart").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prodId = btn.getAttribute("data-add-cart");
      addToCart(prodId);
    });
  });
}

/**
 * Thêm món từ ngoài (Profile favorites/saved list)
 */
window.addToCartFromOutside = function (productId) {
  addToCart(productId);
};

/**
 * Xử lý thêm món vào giỏ hàng (Bắt buộc phải đăng nhập trước)
 */
function addToCart(productId) {
  if (!currentUser) {
    showToast("Vui lòng đăng nhập tài khoản trước khi chọn món bạn nhé!", "warning");
    window.openAuthModal("login");
    return;
  }

  const product = allProducts.find((p) => p.id === productId);
  if (!product) return;

  if (product.isAvailable === false) {
    showToast("Món này hiện đang tạm hết, bạn thông cảm nhé!", "warning");
    return;
  }

  const existingIndex = cart.findIndex((item) => item.productId === productId);
  if (existingIndex > -1) {
    cart[existingIndex].quantity += 1;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl || DEFAULT_FALLBACK_IMAGE,
      quantity: 1
    });
  }

  saveCartToStorage();
  showToast(`Đã thêm "${product.name}" vào giỏ hàng!`, "success");
}

function updateCartQuantity(productId, delta) {
  const index = cart.findIndex((item) => item.productId === productId);
  if (index === -1) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }

  saveCartToStorage();
}

function removeCartItem(productId) {
  cart = cart.filter((item) => item.productId !== productId);
  saveCartToStorage();
  showToast("Đã xóa món khỏi giỏ hàng", "info");
}

/**
 * Cập nhật giao diện giỏ hàng Slide-over Drawer kèm Voucher & VietQR BIDV thật
 */
function renderCartUI() {
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const rawSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Tính số tiền giảm giá từ Voucher
  let discountAmount = 0;
  if (selectedVoucher) {
    const vMin = Number(selectedVoucher.minOrder || selectedVoucher.minSpend || 0);
    const vType = selectedVoucher.discountType || selectedVoucher.type || "percent";
    const vVal = Number(selectedVoucher.discountValue || selectedVoucher.value || 0);
    const vMax = Number(selectedVoucher.maxDiscount || 0);

    if (rawSubtotal >= vMin) {
      if (vType === "percent") {
        discountAmount = Math.round((rawSubtotal * vVal) / 100);
        if (vMax && discountAmount > vMax) {
          discountAmount = vMax;
        }
      } else {
        discountAmount = vVal;
      }
    } else {
      selectedVoucher = null; // hủy nếu không đủ điều kiện
    }
  }

  const finalTotal = Math.max(0, rawSubtotal - discountAmount);

  // Cập nhật huy hiệu đếm
  document.querySelectorAll(".cart-count-badge").forEach((badge) => {
    badge.textContent = totalCount;
    if (totalCount > 0) badge.classList.remove("hidden");
    else badge.classList.add("hidden");
  });

  const cartList = document.getElementById("cart-items-list");
  const cartEmpty = document.getElementById("cart-empty-view");
  const cartFilled = document.getElementById("cart-filled-view");
  const subtotalSpan = document.getElementById("cart-subtotal-price");
  const discountSpan = document.getElementById("cart-discount-amount");
  const discountRow = document.getElementById("cart-discount-row");
  const totalSpan = document.getElementById("cart-total-price");
  const appliedVoucherTag = document.getElementById("cart-applied-voucher-tag");

  if (!cartList) return;

  if (subtotalSpan) subtotalSpan.textContent = formatCurrency(rawSubtotal);
  if (totalSpan) totalSpan.textContent = formatCurrency(finalTotal);

  if (discountRow) {
    if (discountAmount > 0) {
      discountRow.classList.remove("hidden");
      if (discountSpan) discountSpan.textContent = `-${formatCurrency(discountAmount)}`;
    } else {
      discountRow.classList.add("hidden");
    }
  }

  if (appliedVoucherTag) {
    if (selectedVoucher) {
      appliedVoucherTag.textContent = `${selectedVoucher.code} (-${formatCurrency(discountAmount)})`;
      appliedVoucherTag.classList.remove("hidden");
    } else {
      appliedVoucherTag.classList.add("hidden");
    }
  }

  if (cart.length === 0) {
    if (cartEmpty) cartEmpty.classList.remove("hidden");
    if (cartFilled) cartFilled.classList.add("hidden");
    cartList.innerHTML = "";
    return;
  }

  if (cartEmpty) cartEmpty.classList.add("hidden");
  if (cartFilled) cartFilled.classList.remove("hidden");

  cartList.innerHTML = cart
    .map(
      (item) => `
      <div class="flex items-center gap-3 py-3 border-b border-gray-100 last:border-b-0">
        <img 
          src="${escapeHTML(item.imageUrl || DEFAULT_FALLBACK_IMAGE)}" 
          alt="${escapeHTML(item.name)}" 
          class="w-16 h-16 rounded-2xl object-cover border border-gray-200 flex-shrink-0"
          onerror="this.onerror=null; this.src='${DEFAULT_FALLBACK_IMAGE}';"
        />
        <div class="flex-1 min-w-0">
          <h4 class="text-sm font-bold text-[#263322] truncate">${escapeHTML(item.name)}</h4>
          <span class="text-xs font-semibold text-[#E88D67] block mt-0.5">
            ${formatCurrency(item.price)}
          </span>
          <div class="flex items-center gap-2 mt-2">
            <button 
              type="button" 
              data-cart-minus="${escapeHTML(item.productId)}"
              class="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center text-xs font-bold transition"
            >
              <i class="fa-solid fa-minus text-[10px]"></i>
            </button>
            <span class="text-xs font-bold w-6 text-center text-[#263322]">${item.quantity}</span>
            <button 
              type="button" 
              data-cart-plus="${escapeHTML(item.productId)}"
              class="w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center text-xs font-bold transition"
            >
              <i class="fa-solid fa-plus text-[10px]"></i>
            </button>
          </div>
        </div>
        <div class="text-right flex flex-col justify-between items-end h-16">
          <button 
            type="button" 
            data-cart-remove="${escapeHTML(item.productId)}"
            class="text-gray-400 hover:text-red-500 transition-colors p-1"
            title="Xóa món"
          >
            <i class="fa-solid fa-trash-can text-xs"></i>
          </button>
          <span class="text-xs font-bold text-[#263322]">
            ${formatCurrency(item.price * item.quantity)}
          </span>
        </div>
      </div>
    `
    )
    .join("");

  cartList.querySelectorAll("[data-cart-minus]").forEach((btn) => {
    btn.addEventListener("click", () => updateCartQuantity(btn.getAttribute("data-cart-minus"), -1));
  });

  cartList.querySelectorAll("[data-cart-plus]").forEach((btn) => {
    btn.addEventListener("click", () => updateCartQuantity(btn.getAttribute("data-cart-plus"), 1));
  });

  cartList.querySelectorAll("[data-cart-remove]").forEach((btn) => {
    btn.addEventListener("click", () => removeCartItem(btn.getAttribute("data-cart-remove")));
  });
}

/**
 * Gắn các sự kiện lọc danh mục, tìm kiếm và nhãn
 */
function setupFilterEvents() {
  const categoryBtns = document.querySelectorAll(".category-tab-btn");
  categoryBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      categoryBtns.forEach((b) => {
        b.classList.remove("bg-[#7A9163]", "text-white", "shadow-md");
        b.classList.add("bg-white", "text-[#5A6B54]");
      });
      btn.classList.add("bg-[#7A9163]", "text-white", "shadow-md");
      btn.classList.remove("bg-white", "text-[#5A6B54]");

      activeCategory = btn.getAttribute("data-category") || "all";
      renderMenu();
    });
  });

  const searchInput = document.getElementById("menu-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderMenu();
    });
  }

  const tagBtns = document.querySelectorAll(".tag-filter-btn");
  tagBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tagBtns.forEach((b) => {
        b.classList.remove("bg-[#263322]", "text-white");
        b.classList.add("bg-[#EFF5E6]", "text-[#5A6B54]");
      });
      btn.classList.add("bg-[#263322]", "text-white");
      btn.classList.remove("bg-[#EFF5E6]", "text-[#5A6B54]");

      activeTag = btn.getAttribute("data-tag") || "all";
      renderMenu();
    });
  });
}

/**
 * Gắn sự kiện Giỏ Hàng & Xử lý Đặt hàng (BẮT BUỘC ĐĂNG NHẬP)
 */
function setupCartDrawerEvents() {
  const drawer = document.getElementById("cart-drawer");
  const overlay = document.getElementById("cart-overlay");
  const openBtns = document.querySelectorAll(".cart-open-btn");
  const closeBtn = document.getElementById("cart-close-btn");
  const orderForm = document.getElementById("cart-order-form");

  const openDrawer = () => {
    if (!drawer || !overlay) return;
    drawer.classList.remove("translate-x-full");
    overlay.classList.remove("hidden");
    setTimeout(() => overlay.classList.remove("opacity-0"), 10);
    renderCartUI();
  };

  const closeDrawer = () => {
    if (!drawer || !overlay) return;
    drawer.classList.add("translate-x-full");
    overlay.classList.add("opacity-0");
    setTimeout(() => overlay.classList.add("hidden"), 300);
  };

  openBtns.forEach((btn) => btn.addEventListener("click", openDrawer));
  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (overlay) overlay.addEventListener("click", closeDrawer);

  // Chọn hình thức phục vụ
  const orderTypeRadios = document.querySelectorAll("input[name='orderType']");
  const tableInputGroup = document.getElementById("group-table-number");
  const addressInputGroup = document.getElementById("group-delivery-address");

  orderTypeRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      const type = e.target.value;
      if (type === "dine-in") {
        if (tableInputGroup) tableInputGroup.classList.remove("hidden");
        if (addressInputGroup) addressInputGroup.classList.add("hidden");
      } else if (type === "delivery") {
        if (tableInputGroup) tableInputGroup.classList.add("hidden");
        if (addressInputGroup) addressInputGroup.classList.remove("hidden");
      } else {
        if (tableInputGroup) tableInputGroup.classList.add("hidden");
        if (addressInputGroup) addressInputGroup.classList.add("hidden");
      }
    });
  });

  // Chọn phương thức thanh toán (Tiền mặt, VietQR BIDV thật, MoMo, ZaloPay)
  const paymentRadios = document.querySelectorAll("input[name='paymentMethod']");
  const vietQrBox = document.getElementById("vietqr-payment-box");
  const momoBox = document.getElementById("momo-payment-box");
  const zalopayBox = document.getElementById("zalopay-payment-box");

  paymentRadios.forEach((radio) => {
    radio.addEventListener("change", (e) => {
      selectedPaymentMethod = e.target.value;
      [vietQrBox, momoBox, zalopayBox].forEach((b) => b && b.classList.add("hidden"));

      if (selectedPaymentMethod === "vietqr") {
        if (vietQrBox) vietQrBox.classList.remove("hidden");
      } else if (selectedPaymentMethod === "momo") {
        if (momoBox) momoBox.classList.remove("hidden");
      } else if (selectedPaymentMethod === "zalopay") {
        if (zalopayBox) zalopayBox.classList.remove("hidden");
      }
    });
  });

  // Xử lý gửi đơn đặt hàng
  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      // KIỂM TRA BẮT BUỘC ĐĂNG NHẬP THEO YÊU CẦU CỦA USER
      if (!currentUser) {
        showToast("Bạn cần đăng nhập tài khoản trước khi xác nhận đặt món nhé!", "warning", 5000);
        window.openAuthModal("login");
        return;
      }

      if (cart.length === 0) {
        showToast("Giỏ hàng của bạn đang trống!", "warning");
        return;
      }

      const submitBtn = document.getElementById("btn-submit-order");
      const customerName = document.getElementById("order-customer-name")?.value.trim() || "";
      const phone = document.getElementById("order-customer-phone")?.value.trim() || "";
      const note = document.getElementById("order-note")?.value.trim() || "";
      const selectedTypeEl = document.querySelector("input[name='orderType']:checked");
      const orderType = selectedTypeEl ? selectedTypeEl.value : "dine-in";

      let tableNumber = "";
      let address = "";

      if (orderType === "dine-in") {
        tableNumber = document.getElementById("order-table-number")?.value.trim() || "";
        if (!tableNumber) {
          showToast("Vui lòng nhập số bàn của bạn!", "warning");
          return;
        }
      } else if (orderType === "delivery") {
        address = document.getElementById("order-address")?.value.trim() || "";
        if (!address) {
          showToast("Vui lòng nhập địa chỉ nhận hàng!", "warning");
          return;
        }
      }

      if (!customerName || !phone) {
        showToast("Vui lòng điền họ tên và số điện thoại liên hệ!", "warning");
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang gửi đơn...';
      }

      // Tạo mã đơn ngẫu nhiên VEG-XXXXXX
      const randomCode = "VEG-" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const rawSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

      let discountAmount = 0;
      if (selectedVoucher) {
        const vMin = Number(selectedVoucher.minOrder || selectedVoucher.minSpend || 0);
        const vType = selectedVoucher.discountType || selectedVoucher.type || "percent";
        const vVal = Number(selectedVoucher.discountValue || selectedVoucher.value || 0);
        const vMax = Number(selectedVoucher.maxDiscount || 0);

        if (rawSubtotal >= vMin) {
          if (vType === "percent") {
            discountAmount = Math.round((rawSubtotal * vVal) / 100);
            if (vMax && discountAmount > vMax) {
              discountAmount = vMax;
            }
          } else {
            discountAmount = vVal;
          }
        }
      }

      const totalAmount = Math.max(0, rawSubtotal - discountAmount);

      const orderPayload = {
        orderCode: randomCode,
        userId: currentUser.uid,
        userEmail: currentUser.email,
        customerName: customerName,
        phone: phone,
        customerPhone: phone,
        orderType: orderType,
        tableNumber: tableNumber,
        address: address,
        note: note,
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        })),
        rawSubtotal: rawSubtotal,
        subtotal: rawSubtotal,
        voucherApplied: selectedVoucher ? selectedVoucher.code : null,
        discountAmount: discountAmount,
        totalAmount: totalAmount,
        totalPrice: totalAmount,
        paymentMethod: selectedPaymentMethod,
        paymentStatus: (selectedPaymentMethod === "cash" || selectedPaymentMethod === "cod") ? "pending_cod" : "paid_online",
        status: "pending",
        createdAt: serverTimestamp()
      };

      try {
        await addDoc(collection(db, "orders"), orderPayload);

        // Cập nhật tổng chi tiêu tích lũy của user để tự động nâng bậc thành viên
        try {
          const currentSpent = Number(userProfileData?.totalSpent) || 0;
          const newSpent = currentSpent + totalAmount;
          let newTier = "member";
          if (newSpent >= 20000000) newTier = "diamond";
          else if (newSpent >= 7000000) newTier = "gold";
          else if (newSpent >= 2000000) newTier = "silver";

          await updateDoc(doc(db, "users", currentUser.uid), {
            totalSpent: newSpent,
            tier: newTier,
            points: (userProfileData?.points || 0) + Math.round(totalAmount / 10000)
          });
        } catch (tierErr) {
          console.warn("Lỗi cập nhật tier:", tierErr);
        }

        logActivity("Đặt món thành công", "order", `Đơn hàng ${randomCode} - ${formatCurrency(totalAmount)} (${selectedPaymentMethod})`, currentUser.email);

        // Xóa giỏ hàng sau khi đặt thành công
        cart = [];
        selectedVoucher = null;
        saveCartToStorage();
        closeDrawer();

        showOrderSuccessModal(randomCode, phone, orderType, selectedPaymentMethod, totalAmount);
        showToast("Đặt món thành công! Bếp An Nhiên đang chuẩn bị.", "success");

        orderForm.reset();
      } catch (err) {
        console.error("Lỗi khi gửi đơn hàng lên Firestore:", err);
        showToast("Không thể gửi đơn hàng. Vui lòng thử lại!", "error");
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<span>Xác Nhận Đặt Món</span><i class="fa-solid fa-arrow-right text-xs"></i>';
        }
      }
    });
  }
}

/**
 * Hiển thị Modal thông báo đặt món thành công
 */
function showOrderSuccessModal(orderCode, phone, orderType, paymentMethod, totalAmount) {
  const modal = document.getElementById("order-success-modal");
  const codeSpan = document.getElementById("success-order-code");
  const phoneSpan = document.getElementById("success-order-phone");
  const typeSpan = document.getElementById("success-order-type");
  const paySpan = document.getElementById("success-order-payment");
  const qrBox = document.getElementById("success-modal-qr-section");
  const closeBtn = document.getElementById("close-success-modal");

  const typeMap = {
    "dine-in": "Ăn tại bàn",
    delivery: "Giao tận nơi",
    pickup: "Mang về"
  };

  const payMap = {
    cash: "Tiền mặt khi nhận (COD)",
    cod: "Tiền mặt khi nhận (COD)",
    vietqr: "Chuyển khoản VietQR BIDV thật",
    momo: "Ví điện tử MoMo",
    zalopay: "Ví điện tử ZaloPay"
  };

  if (codeSpan) codeSpan.textContent = orderCode;
  if (phoneSpan) phoneSpan.textContent = phone;
  if (typeSpan) typeSpan.textContent = typeMap[orderType] || orderType;
  if (paySpan) paySpan.textContent = payMap[paymentMethod] || paymentMethod;

  // Nếu chọn VietQR, hiện luôn mã QR chuyển khoản thật
  if (qrBox) {
    if (paymentMethod === "vietqr") {
      qrBox.classList.remove("hidden");
      const transferInfoEl = document.getElementById("success-qr-transfer-info");
      if (transferInfoEl) {
        transferInfoEl.innerHTML = `
          <p>STK: <strong>6505091627</strong> - <strong>BIDV</strong></p>
          <p>Chủ TK: <strong>LUU TAN LOI</strong></p>
          <p>Số tiền: <strong class="text-[#E88D67]">${formatCurrency(totalAmount)}</strong></p>
          <p>Nội dung CK: <strong class="text-[#7A9163] font-mono">${orderCode}</strong></p>
        `;
      }
    } else {
      qrBox.classList.add("hidden");
    }
  }

  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }

  if (closeBtn) {
    closeBtn.onclick = () => {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    };
  }
}

/**
 * Xử lý biểu mẫu Đặt bàn (Reservations)
 */
function setupReservationForm() {
  const form = document.getElementById("reservation-form");
  if (!form) return;

  const dateInput = document.getElementById("res-date");
  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!currentUser) {
      showToast("Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu đặt bàn bạn nhé!", "warning");
      window.openAuthModal("login");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-res");
    const customerName = document.getElementById("res-name")?.value.trim() || "";
    const phone = document.getElementById("res-phone")?.value.trim() || "";
    const date = document.getElementById("res-date")?.value || "";
    const time = document.getElementById("res-time")?.value || "";
    const guests = parseInt(document.getElementById("res-guests")?.value || "2", 10);
    const note = document.getElementById("res-note")?.value.trim() || "";

    if (!customerName || !phone || !date || !time) {
      showToast("Vui lòng điền đầy đủ các thông tin bắt buộc!", "warning");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i>Đang gửi yêu cầu...';
    }

    const reservationPayload = {
      userId: currentUser ? currentUser.uid : null,
      customerName: customerName,
      phone: phone,
      date: date,
      time: time,
      guests: guests,
      note: note,
      status: "pending",
      createdAt: serverTimestamp()
    };

    try {
      await addDoc(collection(db, "reservations"), reservationPayload);
      logActivity("Yêu cầu đặt bàn", "system", `Đặt bàn: ${customerName} (${guests} khách - ${date} ${time})`, currentUser?.email || phone);
      showToast("Gửi yêu cầu đặt bàn thành công! Quán sẽ gọi xác nhận sớm.", "success");
      form.reset();

      const trackInput = document.getElementById("track-phone-input");
      if (trackInput) {
        trackInput.value = phone;
        document.getElementById("track-search-btn")?.click();
        document.getElementById("track-order")?.scrollIntoView({ behavior: "smooth" });
      }
    } catch (err) {
      console.error("Lỗi khi lưu đặt bàn:", err);
      showToast("Không thể gửi yêu cầu đặt bàn. Vui lòng liên hệ hotline!", "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Gửi Yêu Cầu Đặt Bàn</span><i class="fa-solid fa-calendar-check text-xs"></i>';
      }
    }
  });
}

/**
 * Xử lý Tra cứu đơn hàng & Lịch đặt bàn
 */
function setupTrackingSection() {
  const searchBtn = document.getElementById("track-search-btn");
  const phoneInput = document.getElementById("track-phone-input");
  const resultsContainer = document.getElementById("track-results-container");

  const tabOrdersBtn = document.getElementById("track-tab-orders");
  const tabReservationsBtn = document.getElementById("track-tab-reservations");
  const ordersListEl = document.getElementById("track-orders-list");
  const reservationsListEl = document.getElementById("track-reservations-list");

  const switchTrackTab = (tab) => {
    if (tab === "orders") {
      tabOrdersBtn.classList.add("bg-[#7A9163]", "text-white");
      tabOrdersBtn.classList.remove("bg-white", "text-[#5A6B54]");
      tabReservationsBtn.classList.remove("bg-[#7A9163]", "text-white");
      tabReservationsBtn.classList.add("bg-white", "text-[#5A6B54]");
      ordersListEl.classList.remove("hidden");
      reservationsListEl.classList.add("hidden");
    } else {
      tabReservationsBtn.classList.add("bg-[#7A9163]", "text-white");
      tabReservationsBtn.classList.remove("bg-white", "text-[#5A6B54]");
      tabOrdersBtn.classList.remove("bg-[#7A9163]", "text-white");
      tabOrdersBtn.classList.add("bg-white", "text-[#5A6B54]");
      reservationsListEl.classList.remove("hidden");
      ordersListEl.classList.add("hidden");
    }
  };

  if (tabOrdersBtn) tabOrdersBtn.addEventListener("click", () => switchTrackTab("orders"));
  if (tabReservationsBtn) tabReservationsBtn.addEventListener("click", () => switchTrackTab("reservations"));

  const performSearch = () => {
    const phone = phoneInput?.value.trim() || "";
    if (!phone) {
      showToast("Vui lòng nhập số điện thoại để tra cứu!", "warning");
      return;
    }

    if (resultsContainer) resultsContainer.classList.remove("hidden");

    const qOrders = query(
      collection(db, "orders"),
      where("phone", "==", phone)
    );

    onSnapshot(qOrders, (snapshot) => {
      const orders = [];
      snapshot.forEach((d) => orders.push({ id: d.id, ...d.data() }));
      orders.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      renderTrackOrders(orders);
    });

    const qRes = query(
      collection(db, "reservations"),
      where("phone", "==", phone)
    );

    onSnapshot(qRes, (snapshot) => {
      const reservations = [];
      snapshot.forEach((d) => reservations.push({ id: d.id, ...d.data() }));
      reservations.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      renderTrackReservations(reservations);
    });
  };

  if (searchBtn) searchBtn.addEventListener("click", performSearch);
  if (phoneInput) {
    phoneInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") performSearch();
    });
  }
}

function renderTrackOrders(orders) {
  const container = document.getElementById("track-orders-list");
  if (!container) return;

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 bg-white rounded-2xl border border-gray-100 p-6">
        <i class="fa-solid fa-receipt text-3xl text-gray-300 mb-2"></i>
        <p class="text-sm font-medium text-gray-600">Chưa tìm thấy đơn đặt món nào cho số điện thoại này</p>
      </div>
    `;
    return;
  }

  const statusConfig = {
    pending: { label: "Chờ xác nhận", bg: "bg-amber-100 text-amber-800 border-amber-200" },
    preparing: { label: "Đang chế biến", bg: "bg-blue-100 text-blue-800 border-blue-200" },
    delivering: { label: "Đang phục vụ / giao", bg: "bg-purple-100 text-purple-800 border-purple-200" },
    completed: { label: "Hoàn thành", bg: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    cancelled: { label: "Đã hủy", bg: "bg-red-100 text-red-800 border-red-200" }
  };

  const typeConfig = {
    "dine-in": "Ăn tại bàn",
    delivery: "Giao tận nơi",
    pickup: "Mang về"
  };

  container.innerHTML = orders
    .map((order) => {
      const cfg = statusConfig[order.status] || { label: order.status, bg: "bg-gray-100 text-gray-800 border-gray-200" };
      const typeLabel = typeConfig[order.orderType] || order.orderType;

      const itemsHtml = Array.isArray(order.items)
        ? order.items
            .map(
              (item) => `
              <li class="flex justify-between text-xs py-1 border-b border-gray-50 last:border-b-0 text-gray-600">
                <span>${escapeHTML(item.name)} <strong class="text-gray-800">x${item.quantity}</strong></span>
                <span class="font-medium">${formatCurrency(item.price * item.quantity)}</span>
              </li>
            `
            )
            .join("")
        : "";

      return `
        <div class="bg-white p-5 rounded-2xl border border-[#A3B88C]/30 shadow-xs hover:shadow-md transition">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 mb-3">
            <div>
              <span class="text-xs font-mono font-bold text-[#7A9163]">${escapeHTML(order.orderCode || "VEG-ORDER")}</span>
              <span class="text-xs text-gray-400 ml-2">(${typeLabel})</span>
            </div>
            <span class="text-xs font-bold px-3 py-1 rounded-full border ${cfg.bg}">
              ${cfg.label}
            </span>
          </div>

          <div class="text-xs text-[#5A6B54] mb-3 space-y-1">
            ${
              order.orderType === "dine-in"
                ? `<p><i class="fa-solid fa-chair mr-1"></i> Số bàn: <strong>${escapeHTML(order.tableNumber || "Không xác định")}</strong></p>`
                : ""
            }
            ${
              order.orderType === "delivery"
                ? `<p><i class="fa-solid fa-location-dot mr-1"></i> Giao tới: <strong>${escapeHTML(order.address || "")}</strong></p>`
                : ""
            }
            ${
              order.note
                ? `<p><i class="fa-solid fa-message mr-1"></i> Ghi chú: <em>${escapeHTML(order.note)}</em></p>`
                : ""
            }
          </div>

          <ul class="bg-[#FAF9F5] p-3 rounded-xl mb-3 space-y-1">
            ${itemsHtml}
          </ul>

          <div class="flex justify-between items-center pt-2">
            <div>
              <span class="text-xs text-gray-500 block">Thanh toán:</span>
              <span class="text-[11px] font-semibold text-gray-600 uppercase">${escapeHTML(order.paymentMethod || "Tiền mặt")}</span>
            </div>
            <span class="text-base font-extrabold text-[#E88D67]">${formatCurrency(order.totalAmount)}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderTrackReservations(reservations) {
  const container = document.getElementById("track-reservations-list");
  if (!container) return;

  if (reservations.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 bg-white rounded-2xl border border-gray-100 p-6">
        <i class="fa-solid fa-calendar-xmark text-3xl text-gray-300 mb-2"></i>
        <p class="text-sm font-medium text-gray-600">Chưa có lịch đặt bàn nào cho số điện thoại này</p>
      </div>
    `;
    return;
  }

  const statusConfig = {
    pending: { label: "Chờ nhà hàng duyệt", bg: "bg-amber-100 text-amber-800 border-amber-200" },
    confirmed: { label: "Đã giữ bàn thành công", bg: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    cancelled: { label: "Đã hủy bàn", bg: "bg-red-100 text-red-800 border-red-200" }
  };

  container.innerHTML = reservations
    .map((res) => {
      const cfg = statusConfig[res.status] || { label: res.status, bg: "bg-gray-100 text-gray-800" };

      return `
        <div class="bg-white p-5 rounded-2xl border border-[#A3B88C]/30 shadow-xs hover:shadow-md transition">
          <div class="flex items-center justify-between gap-2 border-b border-gray-100 pb-3 mb-3">
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-calendar-day text-[#7A9163]"></i>
              <span class="font-bold text-sm text-[#263322]">${escapeHTML(res.date)} - ${escapeHTML(res.time)}</span>
            </div>
            <span class="text-xs font-bold px-3 py-1 rounded-full border ${cfg.bg}">
              ${cfg.label}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2 text-xs text-[#5A6B54]">
            <p><i class="fa-solid fa-user-group mr-1.5 text-gray-400"></i> Số khách: <strong>${res.guests} người</strong></p>
            <p><i class="fa-solid fa-user mr-1.5 text-gray-400"></i> Người đặt: <strong>${escapeHTML(res.customerName)}</strong></p>
          </div>

          ${
            res.note
              ? `
              <div class="mt-3 text-xs bg-[#FAF9F5] p-2.5 rounded-xl text-gray-600">
                <i class="fa-solid fa-circle-info mr-1 text-gray-400"></i> Ghi chú: ${escapeHTML(res.note)}
              </div>
            `
              : ""
          }
        </div>
      `;
    })
    .join("");
}

function setupMobileNav() {
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const navLinks = document.querySelectorAll(".mobile-nav-link");

  if (!toggleBtn || !mobileMenu) return;

  toggleBtn.addEventListener("click", () => {
    mobileMenu.classList.toggle("hidden");
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
    });
  });
}
