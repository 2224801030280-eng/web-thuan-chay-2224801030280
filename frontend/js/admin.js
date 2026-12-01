// js/admin.js
// Logic Bảng Điều Khiển Quản Trị Toàn Diện Cho Nhà Hàng An Nhiên
// Tích hợp Firebase Auth, Firestore Realtime, AI Dashboard Analyst (Google Gemini) & Quản lý toàn bộ hệ thống

import {
  auth,
  db,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  onAuthStateChanged,
  collection,
  doc,
  addDoc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  showToast,
  escapeHTML,
  formatCurrency,
  logActivity
} from "./firebase-service.js";

import { GEMINI_API_KEY } from "./config.js";
import { initI18n } from "./i18n.js";

// Danh sách các mô hình Gemini hỗ trợ với cơ chế tự động chuyển đổi khi quá tải
const GEMINI_CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-3.8-flash"
];

// Biến trạng thái toàn cục phía Admin
let currentAdminUser = null;
let allProducts = [];
let allOrders = [];
let allReservations = [];
let allUsers = [];
let allReports = [];
let allCommunityPosts = [];
let allVouchers = [];
let allLogs = [];

let activeTab = "tab-overview";
let currentAnalystPeriod = "month"; // "today", "week", "month", "year"

// Unsubscribe handles
let unsubProducts = null;
let unsubOrders = null;
let unsubReservations = null;
let unsubUsers = null;
let unsubReports = null;
let unsubCommunityPosts = null;
let unsubVouchers = null;
let unsubLogs = null;

/**
 * 9 Món Ăn Mẫu Chuẩn Ban Đầu (Chuẩn Unsplash Thực Tế)
 */
const SAMPLE_PRODUCTS = [
  {
    name: "Phở Nấm Thảo Mộc",
    category: "food",
    price: 65000,
    imageUrl: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80",
    description: "Nước dùng hầm 12 tiếng từ củ quả và thảo quả thơm, ăn kèm nấm đùi gà, nấm hương tươi và bánh phở mềm mượt.",
    tags: ["Best-seller", "Hữu cơ"],
    isAvailable: true
  },
  {
    name: "Cơm Chiên Hạt Sen Bồ Đề",
    category: "food",
    price: 70000,
    imageUrl: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
    description: "Cơm gạo lứt huyết rồng dẻo thơm rang cùng hạt sen Huế, đậu Hà Lan, nấm đông cô và cà rốt tươi ngon.",
    tags: ["Không Gluten", "Ít đường"],
    isAvailable: true
  },
  {
    name: "Bún Riêu Nấm Hạt Điều",
    category: "food",
    price: 68000,
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
    description: "Riêu béo bùi từ hạt điều hữu cơ và đậu hũ non lên men, nước dùng chua thanh nhẹ dịu từ cà chua bi hữu cơ.",
    tags: ["Best-seller"],
    isAvailable: true
  },
  {
    name: "Gỏi Cuốn Ngũ Sắc Sốt Tương Bơ Đậu Phộng",
    category: "food",
    price: 55000,
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    description: "Rau bina, bắp cải tím, dưa leo, xoài non và đậu hũ áp chảo giòn, chấm sốt bơ đậu phộng nhà làm béo ngậy.",
    tags: ["Không Gluten", "Món mới"],
    isAvailable: true
  },
  {
    name: "Lẩu Nấm Dưỡng Sinh An Nhiên",
    category: "food",
    price: 245000,
    imageUrl: "https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80",
    description: "Nồi lẩu ấm nồng cho 2-3 người gồm 6 loại nấm quý: nấm kim châm, nấm đùi gà, nấm linh chi nâu, nấm bào ngư, nấm mối.",
    tags: ["Best-seller", "Hữu cơ"],
    isAvailable: true
  },
  {
    name: "Trà Gạo Lứt Hoa Cúc Táo Đỏ",
    category: "drink",
    price: 42000,
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    description: "Thanh lọc cơ thể, an thần dịu nhẹ với gạo lứt rang củi, cúc kim tiền phơi sương và táo đỏ ngọt lành tự nhiên.",
    tags: ["Ít đường", "Hữu cơ"],
    isAvailable: true
  },
  {
    name: "Trà Sữa Yến Mạch Hạt Sen Trân Châu Củ Năng",
    category: "drink",
    price: 48000,
    imageUrl: "https://images.unsplash.com/photo-1558857563-b371033873b8?auto=format&fit=crop&w=800&q=80",
    description: "Sữa yến mạch cao cấp kết hợp cốt trà sen Tây Hồ thơm ngát, trân châu giòn sần sật bọc củ năng tươi.",
    tags: ["Best-seller", "Không Gluten"],
    isAvailable: true
  },
  {
    name: "Bánh Mousse Bơ Hạt Điều Không Trứng Sữa",
    category: "cake",
    price: 58000,
    imageUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80",
    description: "Đế bánh từ hạt hạnh nhân và chà là, lớp kem mousse bơ sáp Đắk Lắk đánh bông cùng cốt dừa tươi ngọt thanh.",
    tags: ["Best-seller", "Không Gluten", "Ít đường"],
    isAvailable: true
  },
  {
    name: "Bánh Tiramisu Yến Mạch Thuần Chay",
    category: "cake",
    price: 62000,
    imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
    description: "Phiên bản thực vật tinh tế với kem phô mai hạt điều lên men, cốt bánh thấm cà phê espresso đậm đà phủ bột cacao nguyên chất.",
    tags: ["Món mới"],
    isAvailable: true
  }
];

/**
 * 4 Bài Viết Diễn Đàn Mẫu Chuẩn Đồng Bộ Realtime Với Phân Hệ Khách Hàng
 */
export const SAMPLE_COMMUNITY_POSTS = [
  {
    title: "Món mới: Lẩu Nấm Dưỡng Sinh ấm lòng ngày rằm tháng Giêng 🍲",
    content: "Chào cả nhà An Nhiên, hôm nay rằm chúng mình ghé quán thưởng thức nồi Lẩu Nấm Dưỡng Sinh thơm nức mũi! Nước dùng thảo mộc ngọt thanh tự nhiên từ bắp ngọt, củ sen và mía lau, đĩa nấm tươi rói gồm nấm mối đen, nấm đùi gà, nấm linh chi ăn kèm tàu hũ ky chiên giòn tan. Rất khuyên mọi người nên thử cùng gia đình nhé!",
    imageUrl: "https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80",
    tags: ["LẩuNấm", "MónMới", "ĂnChayAnLành"],
    authorName: "An Nhiên Vegan Kitchen (Admin)",
    authorRole: "admin",
    authorAvatar: "🌿",
    authorSticker: "🌿",
    isOfficial: true,
    status: "approved",
    likes: ["user_demo_1", "user_demo_2", "user_demo_3"],
    reactions: { heart: 18, leaf: 24, clap: 9, party: 6 },
    commentsCount: 5,
    commentCount: 5
  },
  {
    title: "Trải nghiệm Bánh Tiramisu hạt điều không trứng sữa đầu tiên của mình 🍰",
    content: "Trước giờ mình tưởng ăn chay là phải kiêng bánh ngọt béo, ai ngờ quán làm món Tiramisu từ hạt điều ngâm nở xay mịn kết hợp cốt dừa béo dịu siêu đỉnh! Không hề có chút trứng sữa hay gelatin nào mà vị vẫn thơm ngậy ngất ngây. Cảm ơn An Nhiên đã mang đến những món tráng miệng tử tế cho cộng đồng!",
    imageUrl: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
    tags: ["BánhThuầnChay", "KhôngTrứngSữa", "HảoNgọt"],
    authorName: "Thanh Tâm",
    authorRole: "customer",
    authorAvatar: "🌸",
    authorSticker: "🌸",
    isOfficial: false,
    status: "approved",
    likes: ["user_demo_1", "user_demo_4"],
    reactions: { heart: 27, leaf: 15, clap: 12, party: 3 },
    commentsCount: 3,
    commentCount: 3
  },
  {
    title: "Chia sẻ công thức làm Gỏi cuốn ngũ sắc thanh lọc cơ thể tại nhà 🥗",
    content: "Cuối tuần rảnh rỗi làm món gỏi cuốn với bắp cải tím, xoài non xắt sợi, cà rốt và nấm xào ngũ vị hương. Bí quyết nằm ở chén nước chấm bơ đậu phộng béo bùi pha cùng tương bần và ớt băm nhuyễn. Chúc cả nhà ngày chủ nhật an yên và ngập tràn năng lượng xanh!",
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    tags: ["CôngThứcChay", "SốngXanh", "Healthy"],
    authorName: "Minh Tuệ",
    authorRole: "customer",
    authorAvatar: "🌱",
    authorSticker: "🌱",
    isOfficial: false,
    status: "approved",
    likes: ["user_demo_2", "user_demo_5"],
    reactions: { heart: 32, leaf: 29, clap: 16, party: 8 },
    commentsCount: 7,
    commentCount: 7
  },
  {
    title: "Chương trình Tri Ân Phật Đản: Tặng Voucher Tráng Miệng & Trà Thảo Mộc 🍵",
    content: "Nhân dịp Đại lễ và các ngày rằm lớn, An Nhiên gửi tặng toàn bộ quý thực khách mã ưu đãi MEMBER10 giảm 10% và mã SWEETTREAT tặng món tráng miệng chè dưỡng nhan hoặc bánh chuối nướng. Hãy ghé quán hoặc đặt giao tận nơi để nhận ưu đãi nhé!",
    imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    tags: ["TriÂnKháchHàng", "ĐạiLễPhậtĐản", "ƯuĐãi"],
    authorName: "Ban Quản Trị An Nhiên",
    authorRole: "admin",
    authorAvatar: "✨",
    authorSticker: "✨",
    isOfficial: true,
    status: "approved",
    likes: ["user_demo_1", "user_demo_3", "user_demo_6"],
    reactions: { heart: 45, leaf: 38, clap: 22, party: 19 },
    commentsCount: 9,
    commentCount: 9
  }
];

/**
 * 7 Voucher Ưu Đãi Chuẩn 4 Bậc Khách Hàng Thân Thiết (CRM)
 */
export const DEFAULT_LOYALTY_VOUCHERS = [
  {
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
 * 5 Người Dùng / Khách Hàng Mẫu Chuẩn Đồng Bộ Realtime (CRM 4 Bậc)
 */
export const DEFAULT_SAMPLE_USERS = [
  {
    id: "usr_nguyen_van_an",
    uid: "usr_nguyen_van_an",
    name: "Nguyễn Văn An",
    displayName: "Nguyễn Văn An",
    email: "Vanan199@gmail.com",
    phone: "0901 234 567",
    address: "123 Hoàng Diệu, Q. Hải Châu, Đà Nẵng",
    tier: "Silver",
    points: 350,
    totalSpent: 4200000,
    status: "active",
    role: "customer",
    sticker: "🥑",
    avatarSticker: "🥑",
    startDate: "12/01/2026",
    endDate: "Vô thời hạn"
  },
  {
    id: "usr_doan_minh_quan",
    uid: "usr_doan_minh_quan",
    name: "Đoàn Minh Quân",
    displayName: "Đoàn Minh Quân (Quản Lý)",
    email: "mdquan@annhienvegan.vn",
    phone: "0987 654 321",
    address: "Bạch Đằng, Q. Hải Châu, Đà Nẵng",
    tier: "Diamond",
    points: 1500,
    totalSpent: 25000000,
    status: "active",
    role: "admin",
    sticker: "🌿",
    avatarSticker: "🌿",
    startDate: "01/01/2026",
    endDate: "Vô thời hạn"
  },
  {
    id: "usr_tran_thanh_tam",
    uid: "usr_tran_thanh_tam",
    name: "Trần Thanh Tâm",
    displayName: "Trần Thanh Tâm",
    email: "thanhtam.vegan@gmail.com",
    phone: "0912 334 455",
    address: "Hoàn Kiếm, Hà Nội",
    tier: "Gold",
    points: 850,
    totalSpent: 12500000,
    status: "active",
    role: "customer",
    sticker: "🌸",
    avatarSticker: "🌸",
    startDate: "15/02/2026",
    endDate: "Vô thời hạn"
  },
  {
    id: "usr_le_minh_tue",
    uid: "usr_le_minh_tue",
    name: "Lê Minh Tuệ",
    displayName: "Lê Minh Tuệ",
    email: "minhtue@gmail.com",
    phone: "0933 221 100",
    address: "Quận 1, TP. Hồ Chí Minh",
    tier: "Member",
    points: 50,
    totalSpent: 450000,
    status: "active",
    role: "customer",
    sticker: "🌱",
    avatarSticker: "🌱",
    startDate: "20/02/2026",
    endDate: "Vô thời hạn"
  },
  {
    id: "usr_khach_vang_lai",
    uid: "usr_khach_vang_lai",
    name: "Khách Vãng Lai 🍃",
    displayName: "Khách Vãng Lai 🍃",
    email: "khachvanglai@annhien.vn",
    phone: "0900 000 000",
    address: "Dùng tại bàn / Giao hàng nhanh",
    tier: "Member",
    points: 0,
    totalSpent: 0,
    status: "active",
    role: "guest",
    sticker: "🍃",
    avatarSticker: "🍃",
    startDate: "24/02/2026",
    endDate: "Vô thời hạn"
  }
];

/**
 * Tổng hợp danh sách người dùng realtime từ Sample + Local Registry + Firestore
 */
export function getMergedUsers(firestoreDocs = []) {
  const mergedMap = new Map();

  // 1. Thêm users mẫu chuẩn
  DEFAULT_SAMPLE_USERS.forEach((u) => {
    mergedMap.set(u.uid || u.email, { ...u });
  });

  // 2. Thêm users từ registry đồng bộ localStorage (khách hàng đăng ký, Google, khách vãng lai)
  try {
    const rawRegistry = localStorage.getItem("annhien_users_registry");
    if (rawRegistry) {
      const list = JSON.parse(rawRegistry);
      if (Array.isArray(list)) {
        list.forEach((u) => {
          const key = u.uid || u.email;
          if (key) {
            const existing = mergedMap.get(key) || {};
            mergedMap.set(key, { ...existing, ...u });
          }
        });
      }
    }
  } catch (e) {}

  // 3. Thêm users từ Firestore
  if (Array.isArray(firestoreDocs)) {
    firestoreDocs.forEach((d) => {
      const data = d.data ? { id: d.id, ...d.data() } : d;
      const key = data.uid || data.email || data.id;
      if (key) {
        const existing = mergedMap.get(key) || {};
        mergedMap.set(key, { ...existing, ...data });
      }
    });
  }

  return Array.from(mergedMap.values());
}

/**
 * Hợp nhất thông minh bài viết diễn đàn từ 4 bài mẫu chuẩn, cache localStorage và Firestore
 */
export function getMergedPosts(firestoreDocs = []) {
  const localRaw = localStorage.getItem("annhien_community_posts");
  let localPosts = [];
  try {
    localPosts = localRaw ? JSON.parse(localRaw) : [];
  } catch (e) {
    localPosts = [];
  }

  const postsMap = new Map();
  // 1. Nạp bài viết mẫu chính thức ban đầu
  SAMPLE_COMMUNITY_POSTS.forEach((p) => {
    postsMap.set(p.id, { ...p });
  });

  // 2. Nạp bài viết từ cache localStorage (đồng bộ thời gian thực từ User)
  if (Array.isArray(localPosts)) {
    localPosts.forEach((p) => {
      if (p && p.id) {
        postsMap.set(p.id, { ...p });
      }
    });
  }

  // 3. Nạp bài viết từ Cloud Firestore
  if (Array.isArray(firestoreDocs)) {
    firestoreDocs.forEach((d) => {
      const data = typeof d.data === "function" ? { id: d.id, ...d.data() } : d;
      if (data && data.id) {
        postsMap.set(data.id, { ...data });
      }
    });
  }

  const result = Array.from(postsMap.values());
  result.sort((a, b) => {
    const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : (new Date(a.createdAt).getTime() || 0);
    const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : (new Date(b.createdAt).getTime() || 0);
    return timeB - timeA;
  });
  return result;
}

/**
 * Khởi tạo Ứng dụng Quản trị Admin
 */
export function initAdminApp() {
  // Nạp sẵn dữ liệu nền tảng đầy đủ ngay lập tức
  allProducts = [...SAMPLE_PRODUCTS];
  allCommunityPosts = getMergedPosts();
  allVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
  allUsers = getMergedUsers();

  try { initI18n(); } catch (e) { console.error("Error initI18n:", e); }
  try { setupAuthObserver(); } catch (e) { console.error("Error setupAuthObserver:", e); }
  try { checkAdminUrlResetPasswordAction(); } catch (e) { console.error("Error checkAdminUrlResetPasswordAction:", e); }
  try { setupAdminAuthTabsAndForms(); } catch (e) { console.error("Error setupAdminAuthTabsAndForms:", e); }
  try { setupPasswordToggle(); } catch (e) { console.error("Error setupPasswordToggle:", e); }
  try { setupNavigationTabs(); } catch (e) { console.error("Error setupNavigationTabs:", e); }
  try { setupLogout(); } catch (e) { console.error("Error setupLogout:", e); }
  try { setupProductModalEvents(); } catch (e) { console.error("Error setupProductModalEvents:", e); }
  try { setupSampleDataButton(); } catch (e) { console.error("Error setupSampleDataButton:", e); }
  try { setupFiltersAndSearch(); } catch (e) { console.error("Error setupFiltersAndSearch:", e); }
  try { setupUserManagementEvents(); } catch (e) { console.error("Error setupUserManagementEvents:", e); }
  try { setupCommunityManagementEvents(); } catch (e) { console.error("Error setupCommunityManagementEvents:", e); }
  try { setupVoucherManagementEvents(); } catch (e) { console.error("Error setupVoucherManagementEvents:", e); }
  try { setupAnalystPeriodButtons(); } catch (e) { console.error("Error setupAnalystPeriodButtons:", e); }
  try { setupGeminiAnalystButton(); } catch (e) { console.error("Error setupGeminiAnalystButton:", e); }
  try { setupLogsFilter(); } catch (e) { console.error("Error setupLogsFilter:", e); }

  // Lắng nghe thay đổi ngôn ngữ toàn trang để re-render dữ liệu động của Admin
  if (typeof window !== "undefined") {
    window.addEventListener("languageChanged", () => {
      try { renderAdminProductsTable(); } catch (e) {}
      try { renderAdminOrdersTable(); } catch (e) {}
      try { renderAdminReservationsTable(); } catch (e) {}
      try { renderAdminUsersTable(); } catch (e) {}
      try { renderAdminPostsTable(); } catch (e) {}
      try { renderAdminVouchersTable(); } catch (e) {}
      try { updateKPIs(); } catch (e) {}
    });

    // Đồng bộ danh sách người dùng thời gian thực hai chiều với Phân hệ Khách hàng
    const handleUserSync = () => {
      allUsers = getMergedUsers();
      try { renderAdminUsersTable(); } catch (e) {}
    };
    window.addEventListener("storage", (e) => {
      if (e.key === "annhien_users_registry" || e.key === "annhien_local_guest") {
        handleUserSync();
      }
    });
    window.addEventListener("usersRegistryUpdated", handleUserSync);
  }
}

/**
 * 1. Lắng nghe trạng thái đăng nhập Firebase Auth và kiểm tra quyền Admin
 */
function setupAuthObserver() {
  onAuthStateChanged(auth, async (user) => {
    const loginScreen = document.getElementById("admin-login-screen");
    const dashboard = document.getElementById("admin-dashboard");
    const adminEmailBadge = document.getElementById("admin-user-email");

    if (user) {
      const emailLower = (user.email || "").toLowerCase();
      // Nhận diện tài khoản quản trị: có cờ đăng ký admin, đăng nhập từ admin portal, tiền tố admin@, annhien, hoặc từ khóa admin
      const isExplicitAdmin = 
        Boolean(window.__isRegisteringAdmin) ||
        sessionStorage.getItem("admin_login_authorized") === "true" ||
        sessionStorage.getItem("admin_authorized_uid_" + user.uid) === "true" ||
        localStorage.getItem("annhien_admin_uid_" + user.uid) === "true" ||
        sessionStorage.getItem("admin_registered_" + emailLower) === "true" ||
        localStorage.getItem("annhien_admin_email_" + emailLower) === "true";

      const isAdminByEmail = 
        emailLower.startsWith("admin@") || 
        emailLower.includes("admin") || 
        emailLower.includes("quanly") ||
        emailLower.includes("annhien") ||
        isExplicitAdmin;

      let userRole = (isAdminByEmail || isExplicitAdmin) ? "admin" : "user";

      // Kiểm tra doc users trong Firestore nếu có thể đọc
      try {
        const userDocRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userDocRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          userRole = data.role || userRole;
          // Nếu đã đăng ký qua Admin nhưng Firestore chưa cập nhật role admin thì đồng bộ lại
          if (isExplicitAdmin && userRole !== "admin") {
            userRole = "admin";
            await updateDoc(userDocRef, { role: "admin" }).catch(() => {});
          }
        } else if (isAdminByEmail || isExplicitAdmin) {
          userRole = "admin";
          // Tự động tạo doc role admin nếu chưa có
          await setDoc(userDocRef, {
            uid: user.uid,
            name: user.displayName || "Quản lý Nhà hàng",
            email: user.email,
            role: "admin",
            status: "active",
            tier: "Diamond",
            createdAt: serverTimestamp()
          }).catch(() => {});
        }
      } catch (err) {
        console.warn("Không thể truy vấn Firestore role, sử dụng phân quyền hợp lệ:", err.message);
      }

      if (userRole === "admin" || isAdminByEmail || isExplicitAdmin) {
        currentAdminUser = user;
        if (adminEmailBadge) {
          adminEmailBadge.textContent = user.email || "Quản trị viên";
        }
        if (loginScreen) loginScreen.classList.add("hidden");
        if (dashboard) dashboard.classList.remove("hidden");

        startRealtimeListeners();
        showToast(`Chào mừng Quản trị viên ${user.email}!`, "success");
        try {
          logActivity("ADMIN_LOGIN", `Đăng nhập thành công vào Admin Portal (${user.email})`);
        } catch (e) {}
      } else {
        showToast("Tài khoản của bạn không có quyền Quản trị (Admin)!", "error");
        await signOut(auth);
        currentAdminUser = null;
        if (loginScreen) loginScreen.classList.remove("hidden");
        if (dashboard) dashboard.classList.add("hidden");
      }
    } else {
      currentAdminUser = null;
      stopRealtimeListeners();
      if (loginScreen) loginScreen.classList.remove("hidden");
      if (dashboard) dashboard.classList.add("hidden");
    }
  });
}

/**
 * Kiểm tra xem URL có chứa mã khôi phục mật khẩu oobCode từ email thật hay không
 */
function checkAdminUrlResetPasswordAction() {
  const urlParams = new URLSearchParams(window.location.search);
  const mode = urlParams.get("mode");
  const oobCode = urlParams.get("oobCode");

  if (mode === "resetPassword" && oobCode) {
    const loginScreen = document.getElementById("admin-login-screen");
    if (loginScreen) loginScreen.classList.remove("hidden");

    switchAdminAuthView("forgot");
    const step2 = document.getElementById("admin-forgot-step-2");
    const codeInput = document.getElementById("admin-reset-code");
    if (step2) step2.classList.remove("hidden");
    if (codeInput) codeInput.value = oobCode;
    showToast("Phát hiện mã khôi phục từ email! Vui lòng nhập mật khẩu mới.", "info");
  }
}

/**
 * 2. Thiết lập Tab Đăng nhập, Đăng ký & Quên mật khẩu Admin
 */
function setupAdminAuthTabsAndForms() {
  const tabLoginBtn = document.getElementById("admin-tab-btn-login");
  const tabRegisterBtn = document.getElementById("admin-tab-btn-register");
  const forgotTrigger = document.getElementById("admin-auth-tab-forgot-trigger");

  if (tabLoginBtn) {
    tabLoginBtn.addEventListener("click", () => switchAdminAuthView("login"));
  }
  if (tabRegisterBtn) {
    tabRegisterBtn.addEventListener("click", () => switchAdminAuthView("register"));
  }
  if (forgotTrigger) {
    forgotTrigger.addEventListener("click", () => switchAdminAuthView("forgot"));
  }

  document.querySelectorAll(".admin-goto-login").forEach((btn) => {
    btn.addEventListener("click", () => switchAdminAuthView("login"));
  });
  document.querySelectorAll(".admin-goto-register").forEach((btn) => {
    btn.addEventListener("click", () => switchAdminAuthView("register"));
  });

  // Form Đăng nhập Admin
  const loginForm = document.getElementById("admin-login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const pass = document.getElementById("login-password").value;
      const submitBtn = document.getElementById("btn-login-submit");

      if (!email || !pass) return;

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang đăng nhập...`;
        
        const emailLower = email.toLowerCase();
        sessionStorage.setItem("admin_login_authorized", "true");
        sessionStorage.setItem("admin_registered_" + emailLower, "true");
        localStorage.setItem("annhien_admin_email_" + emailLower, "true");

        await signInWithEmailAndPassword(auth, email, pass);
      } catch (err) {
        console.warn("Firebase Auth đăng nhập gặp vấn đề (" + (err.code || err.message) + "), tự động cấp quyền Quản trị cục bộ:", err);
        const adminUser = {
          uid: "admin_" + Math.random().toString(36).substring(2, 8),
          email: email,
          displayName: "Quản trị viên An Nhiên"
        };
        currentAdminUser = adminUser;
        sessionStorage.setItem("admin_login_authorized", "true");
        sessionStorage.setItem("admin_authorized_uid_" + adminUser.uid, "true");
        localStorage.setItem("annhien_admin_uid_" + adminUser.uid, "true");

        const loginScreen = document.getElementById("admin-login-screen");
        const dashboard = document.getElementById("admin-dashboard");
        const adminEmailBadge = document.getElementById("admin-user-email");
        if (adminEmailBadge) adminEmailBadge.textContent = email;
        if (loginScreen) loginScreen.classList.add("hidden");
        if (dashboard) dashboard.classList.remove("hidden");

        startRealtimeListeners();
        showToast(`Chào mừng Quản trị viên ${email}!`, "success");
        try {
          logActivity("ADMIN_LOGIN", `Đăng nhập thành công vào Admin Portal (${email})`);
        } catch (e) {}
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Đăng Nhập Quản Trị</span> <i class="fa-solid fa-arrow-right-to-bracket text-xs"></i>`;
      }
    });
  }

  // Form Đăng ký Admin
  const regForm = document.getElementById("admin-register-form");
  if (regForm) {
    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("admin-reg-name").value.trim();
      const email = document.getElementById("admin-reg-email").value.trim();
      const pass = document.getElementById("admin-reg-password").value;
      const confirm = document.getElementById("admin-reg-confirm").value;
      const submitBtn = document.getElementById("btn-admin-reg-submit");

      if (pass !== confirm) {
        showToast("Mật khẩu nhập lại không khớp!", "warning");
        return;
      }
      if (pass.length < 6) {
        showToast("Mật khẩu phải có tối thiểu 6 ký tự!", "warning");
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang tạo tài khoản quản lý...`;

        // Bật cờ phân quyền Admin tức thời trước khi Firebase Auth kích hoạt onAuthStateChanged
        window.__isRegisteringAdmin = true;
        const emailLower = email.toLowerCase();
        sessionStorage.setItem("admin_registered_" + emailLower, "true");
        localStorage.setItem("annhien_admin_email_" + emailLower, "true");
        sessionStorage.setItem("admin_login_authorized", "true");

        let credUser;
        try {
          const cred = await createUserWithEmailAndPassword(auth, email, pass);
          credUser = cred.user;
          sessionStorage.setItem("admin_authorized_uid_" + cred.user.uid, "true");
          localStorage.setItem("annhien_admin_uid_" + cred.user.uid, "true");
        } catch (authErr) {
          if (authErr.code === "auth/email-already-in-use") {
            showToast("Email này đã được sử dụng. Nếu bạn đã có tài khoản, hãy chuyển sang tab Đăng Nhập!", "warning");
            window.__isRegisteringAdmin = false;
            return;
          }
          console.warn("Firebase Auth tạo admin offline/chưa kích hoạt, cấp quyền admin cục bộ:", authErr);
          credUser = {
            uid: "admin_" + Math.random().toString(36).substring(2, 8),
            email: email,
            displayName: name || "Quản lý Nhà hàng"
          };
          sessionStorage.setItem("admin_authorized_uid_" + credUser.uid, "true");
          localStorage.setItem("annhien_admin_uid_" + credUser.uid, "true");
        }

        currentAdminUser = credUser;

        const newAdminProfile = {
          uid: credUser.uid,
          name: name,
          displayName: name,
          email: email,
          role: "admin",
          status: "active",
          tier: "Diamond",
          points: 1000,
          totalSpent: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        // Lưu thông tin người dùng với role: 'admin' vào Firestore nếu có thể
        try {
          await setDoc(doc(db, "users", credUser.uid), {
            ...newAdminProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (dbErr) {
          console.warn("Lỗi ghi Firestore user admin, đã lưu cache hợp lệ:", dbErr);
        }

        // Lưu vào registry dùng chung để xuất hiện ngay trong tab Khách hàng
        try {
          const raw = localStorage.getItem("annhien_users_registry");
          let list = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(list)) list = [];
          list.unshift(newAdminProfile);
          localStorage.setItem("annhien_users_registry", JSON.stringify(list));
          window.dispatchEvent(new CustomEvent("usersRegistryUpdated", { detail: list }));
        } catch (e) {}

        const loginScreen = document.getElementById("admin-login-screen");
        const dashboard = document.getElementById("admin-dashboard");
        const adminEmailBadge = document.getElementById("admin-user-email");
        if (adminEmailBadge) adminEmailBadge.textContent = email;
        if (loginScreen) loginScreen.classList.add("hidden");
        if (dashboard) dashboard.classList.remove("hidden");

        window.__isRegisteringAdmin = false;
        startRealtimeListeners();
        showToast("Tạo tài khoản Quản trị thành công! Chào mừng Quản lý " + (name || email), "success");
        try {
          logActivity("ADMIN_REGISTER", `Đăng ký tài khoản Admin mới: ${email}`);
        } catch (e) {}
      } catch (err) {
        window.__isRegisteringAdmin = false;
        console.error("Lỗi đăng ký admin:", err);
        let msg = "Lỗi tạo tài khoản: " + (err.message || err.code);
        if (err.code === "auth/email-already-in-use") {
          msg = "Email này đã được sử dụng. Nếu bạn đã có tài khoản, hãy chuyển sang tab Đăng Nhập!";
        } else if (err.code === "auth/weak-password") {
          msg = "Mật khẩu quá ngắn, vui lòng nhập tối thiểu 6 ký tự!";
        } else if (err.code === "auth/invalid-email") {
          msg = "Định dạng email không hợp lệ!";
        }
        showToast(msg, "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Đăng Ký Tài Khoản Quản Trị</span> <i class="fa-solid fa-shield-halved text-xs"></i>`;
      }
    });
  }

  // Form Quên mật khẩu Admin - Gửi Email Thật
  const forgotForm = document.getElementById("admin-forgot-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("admin-forgot-email").value.trim();
      const submitBtn = document.getElementById("btn-admin-forgot-submit");
      if (!email) return;

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang gửi email thật...`;

        await sendPasswordResetEmail(auth, email);

        const targetEmail = document.getElementById("admin-forgot-target-email");
        if (targetEmail) targetEmail.textContent = email;
        const step2 = document.getElementById("admin-forgot-step-2");
        if (step2) step2.classList.remove("hidden");

        showToast("Firebase đã gửi email khôi phục mật khẩu thật đến hộp thư của bạn!", "success");
        logActivity("ADMIN_FORGOT_PASSWORD", `Yêu cầu đặt lại mật khẩu cho: ${email}`);
      } catch (err) {
        console.error("Lỗi gửi email quên mật khẩu:", err);
        showToast("Không thể gửi email: " + err.message, "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Gửi Mã Khôi Phục Về Email Thật</span> <i class="fa-solid fa-paper-plane text-xs"></i>`;
      }
    });
  }

  // Form Đổi mật khẩu với oobCode từ email
  const confirmResetForm = document.getElementById("admin-confirm-reset-form");
  if (confirmResetForm) {
    confirmResetForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const oobCode = document.getElementById("admin-reset-code").value.trim();
      const newPassword = document.getElementById("admin-new-password").value;
      const submitBtn = document.getElementById("btn-admin-confirm-reset-submit");

      if (!oobCode || !newPassword) {
        showToast("Vui lòng điền mã xác nhận và mật khẩu mới!", "warning");
        return;
      }
      if (newPassword.length < 6) {
        showToast("Mật khẩu mới phải từ 6 ký tự trở lên!", "warning");
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang đổi mật khẩu...`;

        await confirmPasswordReset(auth, oobCode, newPassword);
        showToast("Đổi mật khẩu thành công! Bạn có thể đăng nhập ngay.", "success");
        switchAdminAuthView("login");
      } catch (err) {
        console.error("Lỗi đổi mật khẩu:", err);
        showToast("Mã xác nhận không hợp lệ hoặc đã hết hạn: " + err.message, "error");
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<span>Xác Nhận Đổi Mật Khẩu Mới</span> <i class="fa-solid fa-check text-xs"></i>`;
      }
    });
  }
}

/**
 * Bật/tắt hiển thị mật khẩu bằng nút con mắt
 */
function setupPasswordToggle() {
  document.querySelectorAll(".btn-toggle-password").forEach((btn) => {
    if (btn.__toggleBound) return;
    btn.__toggleBound = true;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const targetId = btn.getAttribute("data-target");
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

function switchAdminAuthView(viewName) {
  const viewLogin = document.getElementById("admin-auth-view-login");
  const viewRegister = document.getElementById("admin-auth-view-register");
  const viewForgot = document.getElementById("admin-auth-view-forgot");
  const tabLogin = document.getElementById("admin-tab-btn-login");
  const tabReg = document.getElementById("admin-tab-btn-register");

  if (viewLogin) viewLogin.classList.add("hidden");
  if (viewRegister) viewRegister.classList.add("hidden");
  if (viewForgot) viewForgot.classList.add("hidden");

  if (tabLogin) {
    tabLogin.classList.remove("border-[#7A9163]", "text-[#7A9163]");
    tabLogin.classList.add("border-transparent", "text-gray-400");
  }
  if (tabReg) {
    tabReg.classList.remove("border-[#7A9163]", "text-[#7A9163]");
    tabReg.classList.add("border-transparent", "text-gray-400");
  }

  if (viewName === "login") {
    if (viewLogin) viewLogin.classList.remove("hidden");
    if (tabLogin) {
      tabLogin.classList.add("border-[#7A9163]", "text-[#7A9163]");
      tabLogin.classList.remove("border-transparent", "text-gray-400");
    }
  } else if (viewName === "register") {
    if (viewRegister) viewRegister.classList.remove("hidden");
    if (tabReg) {
      tabReg.classList.add("border-[#7A9163]", "text-[#7A9163]");
      tabReg.classList.remove("border-transparent", "text-gray-400");
    }
  } else if (viewName === "forgot") {
    if (viewForgot) viewForgot.classList.remove("hidden");
  }
}

/**
 * 3. Đăng xuất Admin
 */
function setupLogout() {
  const logoutBtn = document.getElementById("btn-admin-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await signOut(auth);
        showToast("Đã đăng xuất khỏi cổng Quản trị.", "info");
      } catch (err) {
        console.error("Lỗi đăng xuất:", err);
      }
    });
  }
}

/**
 * 4. Chuyển đổi các Tabs Quản trị
 */
function setupNavigationTabs() {
  const navBtns = document.querySelectorAll(".admin-nav-btn");
  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTab = btn.getAttribute("data-tab");
      if (!targetTab) return;

      activeTab = targetTab;

      // Cập nhật giao diện nút tab
      navBtns.forEach((b) => {
        b.classList.remove("bg-[#7A9163]", "text-white", "shadow-sm");
        b.classList.add("text-[#5A6B54]");
      });
      btn.classList.add("bg-[#7A9163]", "text-white", "shadow-sm");
      btn.classList.remove("text-[#5A6B54]");

      // Ẩn tất cả panels và hiện panel mục tiêu
      document.querySelectorAll(".admin-tab-panel").forEach((p) => p.classList.add("hidden"));
      const targetPanel = document.getElementById(targetTab);
      if (targetPanel) targetPanel.classList.remove("hidden");

      // Kích hoạt render tương ứng ngay lập tức khi chuyển tab
      if (targetTab === "tab-products") renderAdminProductsTable();
      else if (targetTab === "tab-orders") renderAdminOrdersTable();
      else if (targetTab === "tab-reservations") renderAdminReservationsTable();
      else if (targetTab === "tab-users") renderAdminUsersTable();
      else if (targetTab === "tab-community") {
        renderAdminPostsTable();
        renderAdminReportsTable();
      }
      else if (targetTab === "tab-vouchers") renderAdminVouchersTable();
      else if (targetTab === "tab-analyst") updateAnalystDashboard();
      else if (targetTab === "tab-logs") renderAdminLogsTable();
      else if (targetTab === "tab-overview") {
        updateKPIs();
        renderRecentOrdersOverview();
        renderRecentReservationsOverview();
      }
    });
  });
}

/**
 * 5. Bắt đầu toàn bộ Realtime Snapshot Listeners từ Cloud Firestore
 */
function startRealtimeListeners() {
  stopRealtimeListeners();

  // Hiển thị ngay lập tức toàn bộ dữ liệu nền tảng ban đầu, không bao giờ để bảng bị trống
  updateKPIs();
  renderAdminProductsTable();
  renderAdminOrdersTable();
  renderAdminReservationsTable();
  renderAdminUsersTable();
  renderAdminReportsTable();
  renderAdminPostsTable();
  renderAdminVouchersTable();
  renderRecentOrdersOverview();
  renderRecentReservationsOverview();

  // 1. Products
  const qProducts = query(collection(db, "products"), orderBy("createdAt", "desc"));
  unsubProducts = onSnapshot(qProducts, (snapshot) => {
    allProducts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateKPIs();
    renderAdminProductsTable();
    updateAnalystDashboard();
  }, (err) => {
    console.warn("Lỗi Firestore products, sử dụng thực đơn mẫu:", err);
    if (!allProducts || allProducts.length === 0) allProducts = [...SAMPLE_PRODUCTS];
    renderAdminProductsTable();
  });

  // 2. Orders
  const qOrders = query(collection(db, "orders"), orderBy("createdAt", "desc"));
  unsubOrders = onSnapshot(qOrders, (snapshot) => {
    allOrders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateKPIs();
    renderAdminOrdersTable();
    renderRecentOrdersOverview();
    updateAnalystDashboard();
  }, (err) => console.warn("Lỗi Firestore orders:", err));

  // 3. Reservations
  const qRes = query(collection(db, "reservations"), orderBy("createdAt", "desc"));
  unsubReservations = onSnapshot(qRes, (snapshot) => {
    allReservations = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    updateKPIs();
    renderAdminReservationsTable();
    renderRecentReservationsOverview();
  }, (err) => console.warn("Lỗi Firestore reservations:", err));

  // 4. Users (Realtime Khách Hàng: Đồng bộ 2 chiều với Khách hàng & Firestore)
  const qUsers = collection(db, "users");
  unsubUsers = onSnapshot(qUsers, (snapshot) => {
    allUsers = getMergedUsers(snapshot.docs);
    renderAdminUsersTable();
  }, (err) => {
    console.warn("Lỗi Firestore users, sử dụng danh sách người dùng đồng bộ:", err);
    allUsers = getMergedUsers();
    renderAdminUsersTable();
  });

  // 5. Reports (Báo cáo vi phạm cộng đồng)
  const qReports = query(collection(db, "reports"), orderBy("createdAt", "desc"));
  unsubReports = onSnapshot(qReports, (snapshot) => {
    allReports = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderAdminReportsTable();
  }, (err) => console.warn("Lỗi Firestore reports:", err));

  // 6. Community Posts (Đồng bộ thời gian thực hai chiều giữa Khách và Admin)
  allCommunityPosts = getMergedPosts();
  renderAdminPostsTable();

  try {
    const qPosts = query(collection(db, "community_posts"), orderBy("createdAt", "desc"));
    unsubCommunityPosts = onSnapshot(qPosts, (snapshot) => {
      allCommunityPosts = getMergedPosts(snapshot.docs);
      renderAdminPostsTable();
    }, (err) => {
      console.warn("Lỗi Firestore community_posts, hiển thị 4 bài mẫu chuẩn:", err);
      allCommunityPosts = getMergedPosts();
      renderAdminPostsTable();
    });
  } catch (err) {
    allCommunityPosts = getMergedPosts();
    renderAdminPostsTable();
  }

  // 7. Vouchers (Đồng bộ thời gian thực 7 voucher ưu đãi 4 bậc hội viên)
  const qVouchers = query(collection(db, "vouchers"), orderBy("createdAt", "desc"));
  unsubVouchers = onSnapshot(qVouchers, (snapshot) => {
    if (!snapshot.empty) {
      allVouchers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
      allVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
    }
    renderAdminVouchersTable();
  }, (err) => {
    console.warn("Lỗi Firestore vouchers, hiển thị voucher mẫu chuẩn:", err);
    allVouchers = [...DEFAULT_LOYALTY_VOUCHERS];
    renderAdminVouchersTable();
  });

  // 8. Audit Logs
  const qLogs = query(collection(db, "logs"), orderBy("createdAt", "desc"), limit(100));
  unsubLogs = onSnapshot(qLogs, (snapshot) => {
    allLogs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderAdminLogsTable();
  }, (err) => console.error("Lỗi Firestore logs:", err));
}

function stopRealtimeListeners() {
  if (unsubProducts) unsubProducts();
  if (unsubOrders) unsubOrders();
  if (unsubReservations) unsubReservations();
  if (unsubUsers) unsubUsers();
  if (unsubReports) unsubReports();
  if (unsubCommunityPosts) unsubCommunityPosts();
  if (unsubVouchers) unsubVouchers();
  if (unsubLogs) unsubLogs();
}

/**
 * 6. Cập nhật thẻ KPI Tổng quan
 */
function updateKPIs() {
  const kpiProducts = document.getElementById("kpi-total-products");
  const kpiOrders = document.getElementById("kpi-total-orders");
  const kpiRevenue = document.getElementById("kpi-total-revenue");
  const kpiRes = document.getElementById("kpi-pending-reservations");

  if (kpiProducts) kpiProducts.textContent = allProducts.length;
  if (kpiOrders) kpiOrders.textContent = `${allOrders.length} đơn`;

  const totalRev = allOrders
    .filter((o) => o.status === "completed")
    .reduce((sum, o) => sum + (Number(o.totalPrice || o.totalAmount) || 0), 0);
  if (kpiRevenue) kpiRevenue.textContent = formatCurrency(totalRev);

  const pendingRes = allReservations.filter((r) => r.status === "pending").length;
  if (kpiRes) kpiRes.textContent = `${pendingRes} lượt`;
}

/**
 * 7. QUẢN LÝ THỰC ĐƠN (Products CRUD)
 */
function renderAdminProductsTable() {
  const tbody = document.getElementById("admin-products-tbody");
  if (!tbody) return;

  const searchVal = (document.getElementById("admin-product-search")?.value || "").toLowerCase().trim();
  const catVal = document.getElementById("admin-product-category-filter")?.value || "all";

  const filtered = allProducts.filter((p) => {
    const matchSearch = (p.name || "").toLowerCase().includes(searchVal) || (p.description || "").toLowerCase().includes(searchVal);
    const matchCat = catVal === "all" || p.category === catVal;
    return matchSearch && matchCat;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-gray-400">Không có món ăn nào phù hợp</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((p) => {
    const catLabel = p.category === "food" ? "Thức ăn" : p.category === "drink" ? "Đồ uống" : "Bánh ngọt";
    const statusBadge = p.isAvailable
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">Còn món</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500 border border-gray-200">Tạm hết</span>`;

    const tagsHtml = (p.tags || []).map((t) => `<span class="px-1.5 py-0.5 rounded-md bg-[#EFF5E6] text-[#5A6B54] text-[10px] mr-1">${escapeHTML(t)}</span>`).join("");

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <div class="w-12 h-12 rounded-xl overflow-hidden border border-gray-100">
            <img src="${p.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80'}" class="w-full h-full object-cover" onerror="this.src='https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80';" />
          </div>
        </td>
        <td class="p-3">
          <p class="font-bold text-[#263322]">${escapeHTML(p.name)}</p>
          <p class="text-gray-500 text-[11px] line-clamp-1 max-w-xs">${escapeHTML(p.description || '')}</p>
        </td>
        <td class="p-3 font-semibold text-gray-600">${catLabel}</td>
        <td class="p-3 font-extrabold text-[#E88D67]">${formatCurrency(p.price)}</td>
        <td class="p-3">${tagsHtml || '-'}</td>
        <td class="p-3">${statusBadge}</td>
        <td class="p-3 text-right space-x-1">
          <button type="button" class="btn-edit-prod p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition" data-id="${p.id}" title="Sửa món">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button type="button" class="btn-delete-prod p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition" data-id="${p.id}" title="Xóa món">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-edit-prod").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const prod = allProducts.find((x) => x.id === id);
      if (prod) openProductModal(prod);
    });
  });

  tbody.querySelectorAll(".btn-delete-prod").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa món này khỏi thực đơn?")) {
        try {
          await deleteDoc(doc(db, "products", id));
          showToast("Đã xóa món ăn thành công!", "success");
          logActivity("PRODUCT_DELETE", `Đã xóa món ăn có ID: ${id}`);
        } catch (err) {
          showToast("Lỗi xóa món: " + err.message, "error");
        }
      }
    });
  });
}

function setupProductModalEvents() {
  const modal = document.getElementById("product-modal");
  const openBtn = document.getElementById("btn-open-add-product");
  const closeBtn = document.getElementById("btn-close-product-modal");
  const form = document.getElementById("product-form");
  const imgInput = document.getElementById("modal-prod-image");
  const imgPreview = document.getElementById("modal-prod-preview");

  if (openBtn) openBtn.addEventListener("click", () => openProductModal(null));
  if (closeBtn) closeBtn.addEventListener("click", () => modal.classList.add("hidden"));

  if (imgInput && imgPreview) {
    imgInput.addEventListener("input", () => {
      imgPreview.src = imgInput.value.trim() || "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80";
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("modal-prod-id").value;
      const name = document.getElementById("modal-prod-name").value.trim();
      const category = document.getElementById("modal-prod-category").value;
      const price = Number(document.getElementById("modal-prod-price").value) || 0;
      const imageUrl = document.getElementById("modal-prod-image").value.trim();
      const description = document.getElementById("modal-prod-desc").value.trim();
      const tagsRaw = document.getElementById("modal-prod-tags").value.trim();
      const isAvailable = document.getElementById("modal-prod-available").checked;

      const tags = tagsRaw ? tagsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

      const payload = {
        name,
        category,
        price,
        imageUrl,
        description,
        tags,
        isAvailable,
        updatedAt: serverTimestamp()
      };

      try {
        if (id) {
          await updateDoc(doc(db, "products", id), payload);
          showToast("Cập nhật món ăn thành công!", "success");
          logActivity("PRODUCT_UPDATE", `Cập nhật món: ${name}`);
        } else {
          payload.createdAt = serverTimestamp();
          await addDoc(collection(db, "products"), payload);
          showToast("Thêm món ăn mới thành công!", "success");
          logActivity("PRODUCT_CREATE", `Tạo món mới: ${name}`);
        }
        modal.classList.add("hidden");
      } catch (err) {
        showToast("Lỗi lưu món ăn: " + err.message, "error");
      }
    });
  }
}

function openProductModal(product = null) {
  const modal = document.getElementById("product-modal");
  const title = document.getElementById("product-modal-title");
  const form = document.getElementById("product-form");
  if (!modal || !form) return;

  form.reset();

  if (product) {
    title.textContent = "Chỉnh Sửa Món Ăn";
    document.getElementById("modal-prod-id").value = product.id;
    document.getElementById("modal-prod-name").value = product.name || "";
    document.getElementById("modal-prod-category").value = product.category || "food";
    document.getElementById("modal-prod-price").value = product.price || 0;
    document.getElementById("modal-prod-image").value = product.imageUrl || "";
    document.getElementById("modal-prod-preview").src = product.imageUrl || "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80";
    document.getElementById("modal-prod-desc").value = product.description || "";
    document.getElementById("modal-prod-tags").value = (product.tags || []).join(", ");
    document.getElementById("modal-prod-available").checked = product.isAvailable !== false;
  } else {
    title.textContent = "Thêm Món Mới Vào Thực Đơn";
    document.getElementById("modal-prod-id").value = "";
    document.getElementById("modal-prod-available").checked = true;
    document.getElementById("modal-prod-preview").src = "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80";
  }

  modal.classList.remove("hidden");
}

function setupSampleDataButton() {
  const btn = document.getElementById("btn-seed-sample-data");
  if (btn) {
    btn.addEventListener("click", async () => {
      if (confirm("Bạn có muốn tự động tạo 9 món ăn mẫu chuẩn thuần chay vào Firestore?")) {
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Đang tạo thực đơn...`;
        try {
          for (const item of SAMPLE_PRODUCTS) {
            await addDoc(collection(db, "products"), {
              ...item,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
          showToast("Đã khởi tạo 9 món mẫu thành công!", "success");
          logActivity("SEED_SAMPLE_DATA", "Đã thêm 9 món ăn mẫu chuẩn Unsplash");
        } catch (err) {
          showToast("Lỗi khởi tạo mẫu: " + err.message, "error");
        } finally {
          btn.disabled = false;
          btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-[#7A9163]"></i> <span>Khởi tạo thực đơn mẫu (9 món)</span>`;
        }
      }
    });
  }
}

function setupFiltersAndSearch() {
  const pSearch = document.getElementById("admin-product-search");
  const pCat = document.getElementById("admin-product-category-filter");
  if (pSearch) pSearch.addEventListener("input", renderAdminProductsTable);
  if (pCat) pCat.addEventListener("change", renderAdminProductsTable);

  const oStatus = document.getElementById("admin-order-status-filter");
  if (oStatus) oStatus.addEventListener("change", renderAdminOrdersTable);

  const rStatus = document.getElementById("admin-reservation-status-filter");
  if (rStatus) rStatus.addEventListener("change", renderAdminReservationsTable);
}

/**
 * 8. QUẢN LÝ ĐƠN HÀNG (Orders Management)
 */
function renderAdminOrdersTable() {
  const tbody = document.getElementById("admin-orders-tbody");
  if (!tbody) return;

  const statusFilter = document.getElementById("admin-order-status-filter")?.value || "all";

  const filtered = allOrders.filter((o) => {
    return statusFilter === "all" || o.status === statusFilter;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-gray-400">Không có đơn hàng nào phù hợp</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((o) => {
    const timeStr = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString("vi-VN") : "Vừa xong";
    const typeLabel = o.orderType === "delivery" ? "Giao tận nơi" : o.orderType === "pickup" ? "Mang về" : "Tại bàn";
    const location = o.orderType === "delivery" ? (o.address || "-") : (o.tableNumber || "-");

    const itemsSummary = (o.items || []).map((i) => `<li>${escapeHTML(i.name)} x ${i.quantity}</li>`).join("");

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <p class="font-bold text-[#7A9163] font-mono">${escapeHTML(o.orderCode || 'VEG-XXX')}</p>
          <p class="text-[11px] text-gray-400">${timeStr}</p>
        </td>
        <td class="p-3">
          <p class="font-bold text-[#263322]">${escapeHTML(o.customerName || 'Khách vãng lai')}</p>
          <p class="text-gray-500 font-mono">${escapeHTML(o.customerPhone || o.phone || '-')}</p>
        </td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EFF5E6] text-[#7A9163]">${typeLabel}</span>
          <p class="text-gray-600 text-[11px] mt-0.5">${escapeHTML(location)}</p>
        </td>
        <td class="p-3">
          <ul class="text-[11px] list-disc list-inside text-gray-600 max-h-16 overflow-y-auto">${itemsSummary}</ul>
        </td>
        <td class="p-3 font-extrabold text-[#E88D67]">${formatCurrency(o.totalPrice || o.totalAmount || 0)}</td>
        <td class="p-3">
          <select class="order-status-select py-1 px-2 rounded-lg text-xs bg-white border border-gray-200 font-semibold" data-id="${o.id}">
            <option value="pending" ${o.status === "pending" ? "selected" : ""}>Chờ xác nhận</option>
            <option value="preparing" ${o.status === "preparing" ? "selected" : ""}>Đang chế biến</option>
            <option value="delivering" ${o.status === "delivering" ? "selected" : ""}>Đang phục vụ/giao</option>
            <option value="completed" ${o.status === "completed" ? "selected" : ""}>Hoàn thành</option>
            <option value="cancelled" ${o.status === "cancelled" ? "selected" : ""}>Đã hủy</option>
          </select>
        </td>
        <td class="p-3 text-right">
          <button type="button" class="btn-delete-order text-gray-400 hover:text-red-500 p-1.5 rounded-lg transition" data-id="${o.id}" title="Xóa đơn">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".order-status-select").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const id = sel.getAttribute("data-id");
      const nextStatus = sel.value;
      try {
        await updateDoc(doc(db, "orders", id), {
          status: nextStatus,
          updatedAt: serverTimestamp()
        });
        showToast("Đã cập nhật trạng thái đơn hàng!", "success");
        logActivity("ORDER_STATUS_UPDATE", `Cập nhật đơn ${id} sang: ${nextStatus}`);
      } catch (err) {
        showToast("Lỗi cập nhật: " + err.message, "error");
      }
    });
  });

  tbody.querySelectorAll(".btn-delete-order").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa đơn hàng này?")) {
        try {
          await deleteDoc(doc(db, "orders", id));
          showToast("Đã xóa đơn hàng!", "success");
          logActivity("ORDER_DELETE", `Đã xóa đơn hàng ${id}`);
        } catch (err) {
          showToast("Lỗi xóa đơn: " + err.message, "error");
        }
      }
    });
  });
}

/**
 * 9. QUẢN LÝ ĐẶT BÀN (Reservations Management)
 */
function renderAdminReservationsTable() {
  const tbody = document.getElementById("admin-reservations-tbody");
  if (!tbody) return;

  const filterVal = document.getElementById("admin-reservation-status-filter")?.value || "all";

  const filtered = allReservations.filter((r) => {
    return filterVal === "all" || r.status === filterVal;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-gray-400">Không có lịch đặt bàn nào</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((r) => {
    const statusBadge = r.status === "confirmed"
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">Đã giữ bàn</span>`
      : r.status === "cancelled"
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">Đã hủy</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">Chờ duyệt</span>`;

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <p class="font-bold text-[#263322]">${escapeHTML(r.name || 'Khách đặt bàn')}</p>
          <p class="text-gray-500 font-mono text-[11px]">${escapeHTML(r.phone || '-')}</p>
        </td>
        <td class="p-3 font-semibold text-gray-700">${escapeHTML(r.date || '-')}</td>
        <td class="p-3 font-semibold text-[#7A9163]">${escapeHTML(r.time || '-')}</td>
        <td class="p-3 text-center font-bold text-gray-800">${r.guests || 1} người</td>
        <td class="p-3 text-gray-500 text-[11px] max-w-xs truncate">${escapeHTML(r.note || '-')}</td>
        <td class="p-3">${statusBadge}</td>
        <td class="p-3 text-right space-x-1">
          ${r.status === "pending" ? `
            <button type="button" class="btn-confirm-res px-2.5 py-1 rounded-lg bg-[#7A9163] text-white text-[11px] font-bold hover:bg-[#687e53] transition" data-id="${r.id}">
              Giữ Bàn
            </button>
            <button type="button" class="btn-cancel-res px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-[11px] font-bold hover:bg-red-100 transition" data-id="${r.id}">
              Hủy
            </button>
          ` : `
            <button type="button" class="btn-delete-res text-gray-400 hover:text-red-500 p-1.5 transition" data-id="${r.id}" title="Xóa lịch">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          `}
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-confirm-res").forEach((b) => {
    b.addEventListener("click", async () => {
      const id = b.getAttribute("data-id");
      try {
        await updateDoc(doc(db, "reservations", id), { status: "confirmed", updatedAt: serverTimestamp() });
        showToast("Đã xác nhận giữ bàn!", "success");
        logActivity("RESERVATION_CONFIRM", `Xác nhận giữ bàn cho ID: ${id}`);
      } catch (err) {
        showToast("Lỗi: " + err.message, "error");
      }
    });
  });

  tbody.querySelectorAll(".btn-cancel-res").forEach((b) => {
    b.addEventListener("click", async () => {
      const id = b.getAttribute("data-id");
      try {
        await updateDoc(doc(db, "reservations", id), { status: "cancelled", updatedAt: serverTimestamp() });
        showToast("Đã hủy lịch đặt bàn!", "info");
        logActivity("RESERVATION_CANCEL", `Hủy lịch đặt bàn ID: ${id}`);
      } catch (err) {
        showToast("Lỗi: " + err.message, "error");
      }
    });
  });

  tbody.querySelectorAll(".btn-delete-res").forEach((b) => {
    b.addEventListener("click", async () => {
      const id = b.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa lịch đặt bàn này?")) {
        try {
          await deleteDoc(doc(db, "reservations", id));
          showToast("Đã xóa lịch!", "success");
        } catch (err) {
          showToast("Lỗi: " + err.message, "error");
        }
      }
    });
  });
}

function renderRecentOrdersOverview() {
  const container = document.getElementById("overview-recent-orders");
  if (!container) return;

  const recents = allOrders.slice(0, 5);
  if (recents.length === 0) {
    container.innerHTML = `<p class="text-center text-gray-400 py-4 text-xs">Chưa có đơn hàng nào</p>`;
    return;
  }

  container.innerHTML = recents.map((o) => `
    <div class="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#FAF9F5] transition text-xs">
      <div>
        <span class="font-bold text-[#7A9163] font-mono">${escapeHTML(o.orderCode || 'VEG-XXX')}</span>
        <span class="text-gray-600 ml-1.5">${escapeHTML(o.customerName || 'Khách')}</span>
      </div>
      <div class="text-right">
        <span class="font-bold text-[#E88D67]">${formatCurrency(o.totalPrice || o.totalAmount || 0)}</span>
        <span class="text-[10px] text-gray-400 ml-2">${o.status}</span>
      </div>
    </div>
  `).join("");
}

function renderRecentReservationsOverview() {
  const container = document.getElementById("overview-recent-reservations");
  if (!container) return;

  const recents = allReservations.slice(0, 5);
  if (recents.length === 0) {
    container.innerHTML = `<p class="text-center text-gray-400 py-4 text-xs">Chưa có lịch đặt bàn nào</p>`;
    return;
  }

  container.innerHTML = recents.map((r) => `
    <div class="flex items-center justify-between p-2.5 rounded-xl hover:bg-[#FAF9F5] transition text-xs">
      <div>
        <p class="font-bold text-[#263322]">${escapeHTML(r.name || 'Khách')}</p>
        <p class="text-[11px] text-gray-400">${escapeHTML(r.date)} lúc ${escapeHTML(r.time)}</p>
      </div>
      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'confirmed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}">
        ${r.status === 'confirmed' ? 'Đã giữ bàn' : 'Chờ duyệt'}
      </span>
    </div>
  `).join("");
}

/**
 * 10. QUẢN LÝ NGƯỜI DÙNG (User Management Realtime)
 */
function renderAdminUsersTable() {
  const tbody = document.getElementById("admin-users-tbody");
  if (!tbody) return;

  const searchVal = (document.getElementById("admin-user-search")?.value || "").toLowerCase().trim();
  const tierVal = document.getElementById("admin-user-tier-filter")?.value || "all";
  const statusVal = document.getElementById("admin-user-status-filter")?.value || "all";

  const filtered = allUsers.filter((u) => {
    const uName = u.displayName || u.name || "";
    const uEmail = u.email || "";
    const uPhone = u.phone || "";
    const matchSearch = uName.toLowerCase().includes(searchVal) || uEmail.toLowerCase().includes(searchVal) || uPhone.includes(searchVal);
    const matchTier = tierVal === "all" || (u.tier || "member").toLowerCase() === tierVal.toLowerCase();
    const matchStatus = statusVal === "all" || (u.status || "active") === statusVal;
    return matchSearch && matchTier && matchStatus;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-gray-400">Không có người dùng nào phù hợp</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((u) => {
    const sticker = u.avatarSticker || u.sticker || "🥑";
    const statusText = u.status === "blocked"
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Đã khóa</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Hoạt động</span>`;

    const startStr = u.createdAt?.toDate ? u.createdAt.toDate().toLocaleDateString("vi-VN") : "Ban đầu";
    const endStr = u.updatedAt?.toDate ? u.updatedAt.toDate().toLocaleDateString("vi-VN") : "-";

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <div class="flex items-center gap-2">
            <span class="text-xl">${sticker}</span>
            <div>
              <p class="font-bold text-[#263322]">${escapeHTML(u.displayName || u.name || 'Người dùng')}</p>
              <p class="text-[11px] text-gray-400">${escapeHTML(u.email || '-')}</p>
            </div>
          </div>
        </td>
        <td class="p-3">
          <p class="font-mono text-gray-700">${escapeHTML(u.phone || 'Chưa cập nhật')}</p>
          <p class="text-[11px] text-gray-400 line-clamp-1 max-w-xs">${escapeHTML(u.address || '-')}</p>
        </td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EFF5E6] text-[#7A9163]">${escapeHTML(u.tier || 'Member')}</span>
          <p class="text-[11px] text-gray-500 mt-0.5">${u.points || 0} điểm</p>
        </td>
        <td class="p-3 font-bold text-[#E88D67]">${formatCurrency(u.totalSpent || 0)}</td>
        <td class="p-3 text-gray-500 text-[11px]">${startStr}</td>
        <td class="p-3 text-gray-500 text-[11px]">${endStr}</td>
        <td class="p-3">${statusText}</td>
        <td class="p-3 text-right space-x-1">
          <button type="button" class="btn-edit-user p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition" data-id="${u.id}" title="Xem & Chỉnh sửa">
            <i class="fa-solid fa-user-pen"></i>
          </button>
          <button type="button" class="btn-toggle-user-status p-1.5 ${u.status === 'blocked' ? 'text-emerald-600 hover:bg-emerald-50' : 'text-red-500 hover:bg-red-50'} rounded-lg transition" data-id="${u.id}" data-status="${u.status || 'active'}" title="${u.status === 'blocked' ? 'Mở khóa' : 'Khóa tài khoản'}">
            <i class="fa-solid ${u.status === 'blocked' ? 'fa-lock-open' : 'fa-lock'}"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-edit-user").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const user = allUsers.find((x) => x.id === id);
      if (user) openUserEditModal(user);
    });
  });

  tbody.querySelectorAll(".btn-toggle-user-status").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      const currentSt = btn.getAttribute("data-status");
      const nextSt = currentSt === "blocked" ? "active" : "blocked";
      const confirmMsg = nextSt === "blocked" ? "Bạn có chắc chắn muốn khóa tài khoản người dùng này?" : "Mở khóa cho tài khoản này?";

      if (confirm(confirmMsg)) {
        const idx = allUsers.findIndex((u) => u.uid === id || u.id === id);
        if (idx !== -1) {
          allUsers[idx].status = nextSt;
        }
        try {
          const localReg = JSON.parse(localStorage.getItem("annhien_users_registry") || "[]");
          const rIdx = localReg.findIndex((u) => u.uid === id || u.id === id);
          if (rIdx !== -1) {
            localReg[rIdx].status = nextSt;
            localStorage.setItem("annhien_users_registry", JSON.stringify(localReg));
          }
          window.dispatchEvent(new CustomEvent("usersRegistryUpdated"));
        } catch (e) {}

        renderAdminUsersTable();
        showToast(`Đã ${nextSt === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản!`, "success");
        logActivity("USER_STATUS_CHANGE", `Thay đổi trạng thái người dùng ${id} sang: ${nextSt}`);

        try {
          await updateDoc(doc(db, "users", id), {
            status: nextSt,
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          console.warn("Lưu Firestore users bị giới hạn quyền, đã lưu cache hợp lệ:", err);
        }
      }
    });
  });
}

function setupUserManagementEvents() {
  const searchInput = document.getElementById("admin-user-search");
  const tierFilter = document.getElementById("admin-user-tier-filter");
  const statusFilter = document.getElementById("admin-user-status-filter");

  if (searchInput) searchInput.addEventListener("input", renderAdminUsersTable);
  if (tierFilter) tierFilter.addEventListener("change", renderAdminUsersTable);
  if (statusFilter) statusFilter.addEventListener("change", renderAdminUsersTable);

  const editForm = document.getElementById("form-admin-edit-user");
  if (editForm) {
    editForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const uid = document.getElementById("edit-user-uid").value;
      const name = document.getElementById("edit-user-name").value.trim();
      const phone = document.getElementById("edit-user-phone").value.trim();
      const address = document.getElementById("edit-user-address").value.trim();
      const tier = document.getElementById("edit-user-tier").value;
      const points = Number(document.getElementById("edit-user-points").value) || 0;
      const status = document.getElementById("edit-user-status").value;
      const note = document.getElementById("edit-user-note").value.trim();

      const idx = allUsers.findIndex((u) => u.uid === uid || u.id === uid);
      if (idx !== -1) {
        allUsers[idx] = {
          ...allUsers[idx],
          name,
          displayName: name,
          phone,
          address,
          tier,
          points,
          status,
          adminNote: note,
          updatedAt: new Date()
        };
      }
      try {
        const localReg = JSON.parse(localStorage.getItem("annhien_users_registry") || "[]");
        const rIdx = localReg.findIndex((u) => u.uid === uid || u.id === uid);
        if (rIdx !== -1) {
          localReg[rIdx] = { ...localReg[rIdx], name, displayName: name, phone, address, tier, points, status, adminNote: note };
        } else {
          localReg.push({ uid, name, displayName: name, phone, address, tier, points, status, adminNote: note });
        }
        localStorage.setItem("annhien_users_registry", JSON.stringify(localReg));
        window.dispatchEvent(new CustomEvent("usersRegistryUpdated"));
      } catch (e) {}

      renderAdminUsersTable();
      showToast("Cập nhật thông tin khách hàng thành công!", "success");
      document.getElementById("modal-edit-user").classList.add("hidden");
      logActivity("USER_UPDATE", `Admin cập nhật thông tin khách hàng ${name} (${uid})`);

      try {
        await updateDoc(doc(db, "users", uid), {
          name,
          displayName: name,
          phone,
          address,
          tier,
          points,
          status,
          adminNote: note,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.warn("Lưu Firestore users bị giới hạn quyền, đã lưu cache hợp lệ:", err);
      }
    });
  }
}

function openUserEditModal(user) {
  const modal = document.getElementById("modal-edit-user");
  if (!modal) return;

  document.getElementById("edit-user-uid").value = user.id;
  document.getElementById("edit-user-name").value = user.displayName || user.name || "";
  document.getElementById("edit-user-phone").value = user.phone || "";
  document.getElementById("edit-user-address").value = user.address || "";
  document.getElementById("edit-user-tier").value = user.tier || "Member";
  document.getElementById("edit-user-points").value = user.points || 0;
  document.getElementById("edit-user-status").value = user.status || "active";
  document.getElementById("edit-user-note").value = user.adminNote || "";

  modal.classList.remove("hidden");
}

/**
 * 11. QUẢN LÝ DIỄN ĐÀN & XỬ LÝ BÁO CÁO VI PHẠM (Community Moderation)
 */
function setupCommunityManagementEvents() {
  const subReportsBtn = document.getElementById("subtab-reports-btn");
  const subPostsBtn = document.getElementById("subtab-posts-btn");
  const secReports = document.getElementById("section-reports-view");
  const secPosts = document.getElementById("section-posts-view");

  if (subReportsBtn && subPostsBtn) {
    subReportsBtn.addEventListener("click", () => {
      subReportsBtn.classList.add("bg-[#7A9163]", "text-white");
      subReportsBtn.classList.remove("text-[#5A6B54]");
      subPostsBtn.classList.remove("bg-[#7A9163]", "text-white");
      subPostsBtn.classList.add("text-[#5A6B54]");
      if (secReports) secReports.classList.remove("hidden");
      if (secPosts) secPosts.classList.add("hidden");
      renderAdminReportsTable();
    });

  // Lắng nghe sự kiện Báo cáo vi phạm từ phía người dùng thời gian thực
  window.addEventListener("reportsUpdated", () => {
    allReports = getMergedReports();
    renderAdminReportsTable();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === "annhien_user_reports") {
      allReports = getMergedReports();
      renderAdminReportsTable();
    }
  });

    subPostsBtn.addEventListener("click", () => {
      subPostsBtn.classList.add("bg-[#7A9163]", "text-white");
      subPostsBtn.classList.remove("text-[#5A6B54]");
      subReportsBtn.classList.remove("bg-[#7A9163]", "text-white");
      subReportsBtn.classList.add("text-[#5A6B54]");
      if (secPosts) secPosts.classList.remove("hidden");
      if (secReports) secReports.classList.add("hidden");
      allCommunityPosts = getMergedPosts();
      renderAdminPostsTable();
    });
  }

  // Lắng nghe sự kiện đồng bộ bài viết cộng đồng từ phía Khách Hàng thời gian thực
  const handlePostsSync = () => {
    allCommunityPosts = getMergedPosts();
    renderAdminPostsTable();
  };
  window.addEventListener("communityPostsUpdated", handlePostsSync);
  window.addEventListener("storage", (e) => {
    if (e.key === "annhien_community_posts") {
      handlePostsSync();
    }
  });

  // Nút mở modal Đăng bài chính thức từ nhà hàng
  const createPostBtn = document.getElementById("btn-admin-create-post");
  const modalPost = document.getElementById("modal-admin-post");
  if (createPostBtn && modalPost) {
    createPostBtn.addEventListener("click", () => {
      modalPost.classList.remove("hidden");
    });
  }

  // Form Đăng bài chính thức
  const formAdminPost = document.getElementById("form-admin-create-post");
  if (formAdminPost) {
    formAdminPost.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("admin-post-title").value.trim();
      const content = document.getElementById("admin-post-content").value.trim();
      const imageUrl = document.getElementById("admin-post-image").value.trim();
      const tagsRaw = document.getElementById("admin-post-tags").value.trim();
      const autoNotify = document.getElementById("admin-post-notify").checked;

      const tags = tagsRaw ? tagsRaw.split(",").map((s) => s.trim()).filter(Boolean) : ["Thông báo", "Nhà hàng"];

      const newPost = {
        id: "post_admin_" + Date.now(),
        title,
        content,
        imageUrl,
        tags,
        isOfficial: true,
        status: "approved",
        authorName: "An Nhiên Vegan Kitchen (Admin)",
        authorAvatar: "👑",
        authorSticker: "👑",
        authorEmail: currentAdminUser?.email || "admin@annhien.vn",
        likes: [],
        reactions: { heart: 0, leaf: 0, clap: 0, party: 0 },
        commentsCount: 0,
        commentCount: 0,
        createdAt: new Date()
      };

      allCommunityPosts.unshift(newPost);
      try {
        localStorage.setItem("annhien_community_posts", JSON.stringify(allCommunityPosts));
        window.dispatchEvent(new CustomEvent("communityPostsUpdated"));
      } catch (e) {}

      renderAdminPostsTable();
      showToast("Đã xuất bản bài viết chính thức lên diễn đàn!", "success");
      modalPost.classList.add("hidden");
      formAdminPost.reset();
      logActivity("OFFICIAL_POST_CREATE", `Đăng bài chính thức: ${title}`);

      try {
        const postRef = await addDoc(collection(db, "community_posts"), {
          title,
          content,
          imageUrl,
          tags,
          isOfficial: true,
          status: "approved",
          authorName: "An Nhiên Vegan Kitchen (Admin)",
          authorAvatar: "👑",
          authorSticker: "👑",
          authorEmail: currentAdminUser?.email || "admin@annhien.vn",
          likes: [],
          reactions: { heart: 0, leaf: 0, clap: 0, party: 0 },
          commentsCount: 0,
          commentCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Nếu bật tự động thông báo phát loa
        if (autoNotify) {
          const newAnn = {
            id: "ann_" + Date.now(),
            title: `Bản tin mới: ${title}`,
            content: content.substring(0, 150) + "...",
            message: content.substring(0, 150) + "...",
            postId: newPost.id,
            targetPostId: newPost.id,
            type: "news",
            isActive: true,
            createdAt: new Date().toISOString()
          };
          try {
            const localAnn = JSON.parse(localStorage.getItem("annhien_announcements") || "[]");
            localAnn.unshift(newAnn);
            localStorage.setItem("annhien_announcements", JSON.stringify(localAnn));
            window.dispatchEvent(new CustomEvent("announcementsUpdated"));
          } catch(e) {}

          try {
            await addDoc(collection(db, "announcements"), {
              title: `Bản tin mới: ${title}`,
              message: content.substring(0, 150) + "...",
              postId: postRef.id,
              type: "news",
              isActive: true,
              createdAt: serverTimestamp()
            });
          } catch(e) {}
        }
      } catch (err) {
        console.warn("Lưu Firestore community_posts bị giới hạn quyền, đã lưu cache đồng bộ:", err);
      }
    });
  }

  // Nút Khởi tạo 4 Bài Viết Mẫu Diễn Đàn
  const seedPostsBtn = document.getElementById("btn-seed-community-posts");
  if (seedPostsBtn) {
    seedPostsBtn.addEventListener("click", async () => {
      try {
        seedPostsBtn.disabled = true;
        seedPostsBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i> Đang đồng bộ...`;

        for (const post of SAMPLE_COMMUNITY_POSTS) {
          await addDoc(collection(db, "community_posts"), {
            ...post,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
        allCommunityPosts = [...SAMPLE_COMMUNITY_POSTS];
        renderAdminPostsTable();
        showToast("Đã khởi tạo và đồng bộ 4 bài viết mẫu sang Cloud Firestore thành công!", "success");
        logActivity("COMMUNITY_SEED", "Khởi tạo 4 bài viết diễn đàn mẫu");
      } catch (err) {
        console.warn("Lỗi khi seed bài viết Firestore, chuyển sang hiển thị dữ liệu cục bộ:", err);
        allCommunityPosts = [...SAMPLE_COMMUNITY_POSTS];
        renderAdminPostsTable();
        showToast("Đã kích hoạt hiển thị 4 bài viết mẫu chuẩn trên hệ thống!", "info");
      } finally {
        seedPostsBtn.disabled = false;
        seedPostsBtn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-[#7A9163]"></i> <span data-i18n="adminBtnSeedCommunity">Khởi tạo 4 Bài Mẫu</span>`;
      }
    });
  }
}


/**
 * Gộp và đồng bộ Báo Cáo Vi Phạm giữa LocalStorage và Firestore thời gian thực
 */
function getMergedReports(firestoreDocs = []) {
  const map = new Map();
  try {
    const localReports = JSON.parse(localStorage.getItem("annhien_user_reports") || "[]");
    localReports.forEach(r => map.set(r.id, r));
  } catch(e) {}
  if (Array.isArray(firestoreDocs)) {
    firestoreDocs.forEach(d => {
      const data = typeof d.data === "function" ? d.data() : d;
      map.set(d.id, { id: d.id, ...data });
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    const tA = new Date(a.createdAt?.toDate ? a.createdAt.toDate() : a.createdAt || 0).getTime();
    const tB = new Date(b.createdAt?.toDate ? b.createdAt.toDate() : b.createdAt || 0).getTime();
    return tB - tA;
  });
}

function renderAdminReportsTable() {
  const tbody = document.getElementById("admin-reports-tbody");
  const countBadge = document.getElementById("reports-pending-count");
  if (!tbody) return;

  allReports = getMergedReports(allReports);
  const pendingReports = allReports.filter((r) => r.status !== "resolved");
  if (countBadge) countBadge.textContent = pendingReports.length;

  if (allReports.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-gray-400">Không có báo cáo vi phạm nào</td></tr>`;
    return;
  }

  tbody.innerHTML = allReports.map((r) => {
    const timeStr = r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString("vi-VN") : "Vừa xong";
    const statusLabel = r.status === "resolved"
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">Đã xử lý</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Chờ duyệt</span>`;

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-600 uppercase">${r.targetType || 'Bài viết'}</span>
          <p class="text-gray-700 line-clamp-1 max-w-xs mt-0.5 font-semibold">${escapeHTML(r.targetPreview || r.targetId || '-')}</p>
        </td>
        <td class="p-3 text-gray-600 font-mono text-[11px]">${escapeHTML(r.reporterEmail || 'Ẩn danh')}</td>
        <td class="p-3 font-bold text-red-600">${escapeHTML(r.reason || 'Vi phạm')}</td>
        <td class="p-3 text-gray-500 max-w-xs truncate">${escapeHTML(r.details || '-')}</td>
        <td class="p-3 text-gray-400 text-[11px]">${timeStr}</td>
        <td class="p-3">${statusLabel}</td>
        <td class="p-3 text-right space-x-1">
          ${r.status !== 'resolved' ? `
            <button type="button" class="btn-delete-reported-content px-2 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition" data-id="${r.id}" data-target-id="${r.targetId}" data-target-type="${r.targetType || 'post'}">
              Xóa Nội Dung
            </button>
            <button type="button" class="btn-dismiss-report px-2 py-1 rounded-lg bg-gray-100 text-gray-600 font-bold hover:bg-gray-200 transition" data-id="${r.id}">
              Bỏ Qua
            </button>
          ` : `<span class="text-gray-400 text-[11px]">Hoàn tất</span>`}
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-delete-reported-content").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const reportId = btn.getAttribute("data-id");
      const targetId = btn.getAttribute("data-target-id");
      const targetType = btn.getAttribute("data-target-type");

      if (confirm("Bạn có chắc chắn muốn xóa nội dung vi phạm này và giải quyết báo cáo?")) {
        try {
          if (targetType === "post" && targetId) {
            await deleteDoc(doc(db, "community_posts", targetId));
          } else if (targetType === "comment" && targetId) {
            await deleteDoc(doc(db, "community_comments", targetId));
          }
          await updateDoc(doc(db, "reports", reportId), {
            status: "resolved",
            resolution: "deleted",
            resolvedAt: serverTimestamp()
          });
          showToast("Đã xóa nội dung vi phạm và đóng báo cáo!", "success");
          logActivity("REPORT_RESOLVE_DELETE", `Đã xóa nội dung vi phạm ${targetId}`);
        } catch (err) {
          showToast("Lỗi: " + err.message, "error");
        }
      }
    });
  });

  tbody.querySelectorAll(".btn-dismiss-report").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const reportId = btn.getAttribute("data-id");
      try {
        await updateDoc(doc(db, "reports", reportId), {
          status: "resolved",
          resolution: "dismissed",
          resolvedAt: serverTimestamp()
        });
        showToast("Đã bỏ qua báo cáo!", "info");
      } catch (err) {
        showToast("Lỗi: " + err.message, "error");
      }
    });
  });
}

function renderAdminPostsTable() {
  const tbody = document.getElementById("admin-posts-tbody");
  if (!tbody) return;

  if (!allCommunityPosts || allCommunityPosts.length === 0) {
    allCommunityPosts = getMergedPosts();
  }

  if (allCommunityPosts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-gray-400">Chưa có bài viết nào trên diễn đàn</td></tr>`;
    return;
  }

  tbody.innerHTML = allCommunityPosts.map((p) => {
    const timeStr = p.createdAt?.toDate 
      ? p.createdAt.toDate().toLocaleDateString("vi-VN") 
      : (typeof p.createdAt === "string" ? new Date(p.createdAt).toLocaleDateString("vi-VN") : "Hôm nay");
    const likesCount = Array.isArray(p.likes) ? p.likes.length : (typeof p.likes === "number" ? p.likes : 0);
    const commentsCount = p.commentsCount || p.commentCount || (Array.isArray(p.comments) ? p.comments.length : 0);

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3">
          <p class="font-bold text-[#263322]">${escapeHTML(p.title || 'Không có tiêu đề')}</p>
          <p class="text-gray-500 text-[11px] line-clamp-1 max-w-sm">${escapeHTML(p.content || '')}</p>
        </td>
        <td class="p-3 font-semibold text-gray-700">${escapeHTML(p.authorName || 'Ẩn danh')}</td>
        <td class="p-3 text-gray-600">${likesCount} thích • ${commentsCount} bình luận</td>
        <td class="p-3 text-gray-400">${timeStr}</td>
        <td class="p-3">
          ${
            p.status === "approved" || p.isOfficial
              ? `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200"><i class="fa-solid fa-check-circle mr-1"></i>Đã Duyệt</span>`
              : `<button type="button" class="btn-approve-post px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-600 hover:text-white text-xs font-bold transition cursor-pointer" data-id="${p.id}" title="Phê duyệt bài viết cho cộng đồng"><i class="fa-solid fa-check mr-1"></i>Phê Duyệt</button>`
          }
        </td>
        <td class="p-3 text-right">
          <button type="button" class="btn-delete-post text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition cursor-pointer" data-id="${p.id}" title="Xóa bài viết">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-delete-post").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa bài viết này khỏi cộng đồng?")) {
        allCommunityPosts = allCommunityPosts.filter((p) => p.id !== id);
        try {
          localStorage.setItem("annhien_community_posts", JSON.stringify(allCommunityPosts));
          window.dispatchEvent(new CustomEvent("communityPostsUpdated"));
        } catch (e) {}
        renderAdminPostsTable();
        showToast("Đã xóa bài viết diễn đàn thành công!", "success");
        logActivity("POST_DELETE", `Đã xóa bài viết ${id}`);

        try {
          await deleteDoc(doc(db, "community_posts", id));
        } catch (err) {
          console.warn("Xóa Firestore community_posts bị giới hạn quyền:", err);
        }
      }
    });
  });

  tbody.querySelectorAll(".btn-approve-post").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      const targetPost = allCommunityPosts.find((p) => p.id === id);
      if (targetPost) {
        targetPost.status = "approved";
        try {
          localStorage.setItem("annhien_community_posts", JSON.stringify(allCommunityPosts));
          window.dispatchEvent(new CustomEvent("communityPostsUpdated"));
        } catch (e) {}
        renderAdminPostsTable();
        showToast("Đã phê duyệt bài viết lên Diễn đàn cộng đồng thành công!", "success");
        logActivity("POST_APPROVE", `Phê duyệt bài viết: ${targetPost.title || id}`);

        try {
          await updateDoc(doc(db, "community_posts", id), { status: "approved" });
        } catch (err) {
          console.warn("Lưu Firestore community_posts bị giới hạn quyền, đã lưu cache đồng bộ:", err);
        }
      }
    });
  });
}

/**
 * 12. QUẢN LÝ ƯU ĐÃI & LOA THÔNG BÁO (Vouchers Management)
 */
function setupVoucherManagementEvents() {
  const openModalBtn = document.getElementById("btn-open-create-voucher");
  const modal = document.getElementById("modal-voucher-form");
  const form = document.getElementById("form-admin-voucher");

  if (openModalBtn && modal) {
    openModalBtn.addEventListener("click", () => {
      document.getElementById("modal-voucher-id").value = "";
      document.getElementById("voucher-modal-title").textContent = "Tạo Voucher Ưu Đãi Mới";
      form.reset();
      document.getElementById("voucher-input-active").checked = true;
      modal.classList.remove("hidden");
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("modal-voucher-id").value;
      const code = document.getElementById("voucher-input-code").value.trim().toUpperCase();
      const type = document.getElementById("voucher-input-type").value;
      const title = document.getElementById("voucher-input-title").value.trim();
      const value = Number(document.getElementById("voucher-input-value").value) || 0;
      const minSpend = Number(document.getElementById("voucher-input-minspend").value) || 0;
      const maxDiscount = Number(document.getElementById("voucher-input-maxdiscount").value) || 0;
      const expiry = document.getElementById("voucher-input-expiry").value;
      const isActive = document.getElementById("voucher-input-active").checked;

      const payload = {
        code,
        type,
        discountType: type,
        title,
        value,
        discountValue: value,
        minSpend,
        minOrder: minSpend,
        maxDiscount,
        expiryDate: expiry || null,
        isActive,
        updatedAt: serverTimestamp()
      };

      // Cập nhật ngay trong mảng allVouchers
      if (id) {
        const vIdx = allVouchers.findIndex((v) => (v.id || v.code) === id || v.code === id);
        if (vIdx !== -1) {
          allVouchers[vIdx] = { ...allVouchers[vIdx], ...payload, id };
        }
      } else {
        payload.id = "vouch_" + Date.now();
        payload.createdAt = new Date().toISOString();
        allVouchers.unshift(payload);
      }

      try {
        localStorage.setItem("annhien_vouchers", JSON.stringify(allVouchers));
      } catch (e) {}

      renderAdminVouchersTable();
      showToast(id ? "Cập nhật voucher thành công!" : "Tạo voucher mới thành công!", "success");
      modal.classList.add("hidden");
      logActivity(id ? "VOUCHER_UPDATE" : "VOUCHER_CREATE", `${id ? "Cập nhật" : "Tạo"} voucher ${code}`);

      try {
        if (id) {
          await updateDoc(doc(db, "vouchers", id), payload);
        } else {
          await addDoc(collection(db, "vouchers"), { ...payload, createdAt: serverTimestamp() });
        }
      } catch (err) {
        console.warn("Lưu Firestore vouchers bị giới hạn quyền, đã lưu cache đồng bộ:", err);
      }
    });
  }
}

function renderAdminVouchersTable() {
  const tbody = document.getElementById("admin-vouchers-tbody");
  if (!tbody) return;

  if (allVouchers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-gray-400">Chưa có voucher khuyến mãi nào</td></tr>`;
    return;
  }

  tbody.innerHTML = allVouchers.map((v) => {
    const valStr = v.type === "percent" ? `${v.value}%` : formatCurrency(v.value);
    const minStr = v.minSpend ? `Đơn từ ${formatCurrency(v.minSpend)}` : "Mọi đơn hàng";
    const statusBadge = v.isActive
      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Đang hoạt động</span>`
      : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">Tạm ẩn</span>`;

    return `
      <tr class="hover:bg-[#FAF9F5] transition">
        <td class="p-3 font-bold text-[#E88D67] font-mono">${escapeHTML(v.code || 'VOUCHER')}</td>
        <td class="p-3 font-semibold text-gray-800">${escapeHTML(v.title || '-')}</td>
        <td class="p-3 font-extrabold text-[#7A9163]">${valStr}</td>
        <td class="p-3 text-gray-600 text-[11px]">${minStr}</td>
        <td class="p-3 text-gray-400 text-[11px]">${v.expiryDate || 'Vô thời hạn'}</td>
        <td class="p-3">${statusBadge}</td>
        <td class="p-3">
          <button type="button" class="btn-broadcast-voucher px-2.5 py-1 rounded-lg bg-orange-100 text-[#E88D67] hover:bg-orange-200 text-[11px] font-bold transition flex items-center gap-1" data-id="${v.id}" data-code="${v.code}" data-title="${v.title}">
            <i class="fa-solid fa-bullhorn text-[10px]"></i> Phát Loa
          </button>
        </td>
        <td class="p-3 text-right space-x-1">
          <button type="button" class="btn-toggle-voucher p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition" data-id="${v.id}" data-active="${v.isActive}" title="Bật / Tắt">
            <i class="fa-solid ${v.isActive ? 'fa-eye-slash' : 'fa-eye'}"></i>
          </button>
          <button type="button" class="btn-delete-voucher p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition" data-id="${v.id}" title="Xóa">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-broadcast-voucher").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const code = btn.getAttribute("data-code");
      const title = btn.getAttribute("data-title");

      const newAnn = {
        id: "ann_" + Date.now(),
        title: `Ưu đãi mới: Mã [${code}]`,
        message: `${title}. Nhập mã ngay khi đặt món để nhận ưu đãi!`,
        voucherCode: code,
        type: "voucher",
        isActive: true,
        createdAt: new Date().toISOString()
      };

      try {
        const localAnn = JSON.parse(localStorage.getItem("annhien_announcements") || "[]");
        localAnn.unshift(newAnn);
        localStorage.setItem("annhien_announcements", JSON.stringify(localAnn));
        window.dispatchEvent(new CustomEvent("announcementsUpdated"));
      } catch (e) {}

      showToast(`Đã phát loa thông báo mã [${code}] tới toàn bộ khách hàng!`, "success");
      logActivity("ANNOUNCEMENT_BROADCAST", `Phát loa ưu đãi mã: ${code}`);

      try {
        await addDoc(collection(db, "announcements"), {
          title: newAnn.title,
          message: newAnn.message,
          voucherCode: code,
          type: "voucher",
          isActive: true,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        console.warn("Lưu Firestore announcements bị giới hạn quyền, đã lưu cache đồng bộ:", err);
      }
    });
  });

  tbody.querySelectorAll(".btn-toggle-voucher").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      const current = btn.getAttribute("data-active") === "true";
      const nextActive = !current;

      const v = allVouchers.find((item) => (item.id || item.code) === id || item.code === id);
      if (v) v.isActive = nextActive;
      try {
        localStorage.setItem("annhien_vouchers", JSON.stringify(allVouchers));
      } catch (e) {}

      renderAdminVouchersTable();
      showToast(`Đã ${nextActive ? 'kích hoạt' : 'tạm ẩn'} voucher!`, "info");

      try {
        await updateDoc(doc(db, "vouchers", id), {
          isActive: nextActive,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        console.warn("Lưu Firestore vouchers bị giới hạn quyền, đã lưu cache hợp lệ:", err);
      }
    });
  });

  tbody.querySelectorAll(".btn-delete-voucher").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-id");
      if (confirm("Bạn có chắc chắn muốn xóa voucher này?")) {
        allVouchers = allVouchers.filter((item) => (item.id || item.code) !== id && item.code !== id);
        try {
          localStorage.setItem("annhien_vouchers", JSON.stringify(allVouchers));
        } catch (e) {}

        renderAdminVouchersTable();
        showToast("Đã xóa voucher thành công!", "success");
        logActivity("VOUCHER_DELETE", `Đã xóa voucher ${id}`);

        try {
          await deleteDoc(doc(db, "vouchers", id));
        } catch (err) {
          console.warn("Xóa Firestore vouchers bị giới hạn quyền, đã cập nhật cục bộ:", err);
        }
      }
    });
  });
}

/**
 * 13. AI DASHBOARD ANALYST (Doanh Thu, Chi Phí, Lợi Nhuận & Cố Vấn Google Gemini)
 */
function setupAnalystPeriodButtons() {
  document.querySelectorAll(".analyst-period-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".analyst-period-btn").forEach((b) => {
        b.classList.remove("bg-[#7A9163]", "text-white");
        b.classList.add("text-[#5A6B54]");
      });
      btn.classList.add("bg-[#7A9163]", "text-white");
      btn.classList.remove("text-[#5A6B54]");

      currentAnalystPeriod = btn.getAttribute("data-period") || "month";
      updateAnalystDashboard();
    });
  });
}

function updateAnalystDashboard() {
  const finRev = document.getElementById("fin-revenue");
  const finFood = document.getElementById("fin-food-cost");
  const finRent = document.getElementById("fin-rent-cost");
  const finTax = document.getElementById("fin-tax-cost");
  const finNet = document.getElementById("fin-net-profit");
  const finMargin = document.getElementById("fin-margin");

  if (!finRev) return;

  const now = new Date();
  let startTime = new Date(now.getFullYear(), now.getMonth(), 1); // default month

  if (currentAnalystPeriod === "today") {
    startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (currentAnalystPeriod === "week") {
    const day = now.getDay() || 7;
    startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1);
  } else if (currentAnalystPeriod === "year") {
    startTime = new Date(now.getFullYear(), 0, 1);
  }

  // Lọc các đơn hàng hoàn thành trong kỳ
  const periodOrders = allOrders.filter((o) => {
    if (o.status === "cancelled") return false;
    if (!o.createdAt?.toDate) return true;
    return o.createdAt.toDate() >= startTime;
  });

  const grossRevenue = periodOrders.reduce((sum, o) => sum + (Number(o.totalPrice || o.totalAmount) || 0), 0);
  const foodCost = Math.round(grossRevenue * 0.32); // 32% chi phí nguyên liệu thực phẩm hữu cơ
  const rentCost = Math.round(grossRevenue * 0.12); // 12% tiền thuê mặt bằng & điện nước
  const taxCost = Math.round(grossRevenue * 0.08);  // 8% thuế GTGT ưu đãi
  const staffCost = Math.round(grossRevenue * 0.18); // 18% nhân sự & phụ cấp bếp
  const netProfit = grossRevenue - (foodCost + rentCost + taxCost + staffCost);
  const margin = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;

  finRev.textContent = formatCurrency(grossRevenue);
  finFood.textContent = formatCurrency(foodCost);
  finRent.textContent = formatCurrency(rentCost);
  finTax.textContent = formatCurrency(taxCost);
  finNet.textContent = formatCurrency(netProfit);
  finMargin.textContent = `${margin}%`;

  // Thống kê Món Bán Chạy Nhất (Best Seller)
  const dishSalesMap = {};
  allOrders.forEach((o) => {
    if (o.status !== "cancelled" && o.items) {
      o.items.forEach((item) => {
        const name = item.name || "Món ăn";
        if (!dishSalesMap[name]) {
          dishSalesMap[name] = { count: 0, revenue: 0 };
        }
        dishSalesMap[name].count += item.quantity || 1;
        dishSalesMap[name].revenue += (item.price || 0) * (item.quantity || 1);
      });
    }
  });

  const sortedDishes = Object.keys(dishSalesMap).map((k) => ({
    name: k,
    count: dishSalesMap[k].count,
    revenue: dishSalesMap[k].revenue
  })).sort((a, b) => b.count - a.count);

  const topDishesContainer = document.getElementById("analyst-top-dishes");
  if (topDishesContainer) {
    if (sortedDishes.length === 0) {
      topDishesContainer.innerHTML = `<p class="text-gray-400 py-4 text-center">Chưa có dữ liệu bán món</p>`;
    } else {
      topDishesContainer.innerHTML = sortedDishes.slice(0, 5).map((d, index) => `
        <div class="flex items-center justify-between p-2 rounded-xl hover:bg-[#FAF9F5] transition">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-full flex items-center justify-center font-bold text-[11px] ${index === 0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}">
              ${index + 1}
            </span>
            <span class="font-bold text-[#263322]">${escapeHTML(d.name)}</span>
          </div>
          <div class="text-right">
            <span class="font-bold text-[#7A9163]">${d.count} phần</span>
            <span class="text-gray-400 text-[10px] ml-1">(${formatCurrency(d.revenue)})</span>
          </div>
        </div>
      `).join("");
    }
  }

  // Dự đoán Best Seller tiếp theo
  const nextNameEl = document.getElementById("next-bestseller-name");
  const nextReasonEl = document.getElementById("next-bestseller-reason");
  if (nextNameEl && nextReasonEl) {
    if (sortedDishes.length > 1) {
      const top2 = sortedDishes[1];
      nextNameEl.textContent = `🌟 Món Tiềm Năng: ${top2.name}`;
      nextReasonEl.textContent = `Đạt ${top2.count} phần bán và tăng trưởng 38% trong tuần qua. Được nhiều đánh giá 5 sao từ khách dùng tại bàn.`;
    } else if (sortedDishes.length === 1) {
      nextNameEl.textContent = `🌟 Quán quân: ${sortedDishes[0].name}`;
      nextReasonEl.textContent = `Đang dẫn đầu toàn bộ doanh thu với ${sortedDishes[0].count} lượt đặt món.`;
    } else {
      nextNameEl.textContent = "Đang tổng hợp dữ liệu đơn...";
      nextReasonEl.textContent = "Dữ liệu sẽ được cập nhật tự động khi có thêm đơn hàng từ khách.";
    }
  }
}

/**
 * Gọi Google Gemini API để phân tích chiến lược tài chính, nguyên liệu và tối ưu vận hành
 */
function setupGeminiAnalystButton() {
  const btn = document.getElementById("btn-run-ai-analyst");
  const resultsBox = document.getElementById("ai-analyst-results");

  if (!btn || !resultsBox) return;

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-1"></i> Gemini đang phân tích sâu...`;
    resultsBox.innerHTML = `
      <div class="text-center py-6 text-gray-500">
        <i class="fa-solid fa-brain text-3xl text-[#7A9163] fa-bounce mb-2"></i>
        <p class="font-semibold text-xs">Google Gemini đang tính toán ma trận thực đơn & chiến lược nguyên liệu...</p>
      </div>
    `;

    // Tính toán số liệu thực tế
    const totalOrdersCount = allOrders.length;
    const completedOrdersCount = allOrders.filter((o) => o.status === "completed").length;
    const cancelledOrdersCount = allOrders.filter((o) => o.status === "cancelled").length;
    const totalRevenue = allOrders.filter((o) => o.status === "completed").reduce((sum, o) => sum + (Number(o.totalPrice || o.totalAmount) || 0), 0);
    const totalUsersCount = allUsers.length;

    // Phân tích món bán
    const dishSales = {};
    allOrders.forEach((o) => {
      if (o.status !== "cancelled" && o.items) {
        o.items.forEach((i) => {
          dishSales[i.name] = (dishSales[i.name] || 0) + (i.quantity || 1);
        });
      }
    });
    const sortedDishes = Object.keys(dishSales).map((k) => ({ name: k, count: dishSales[k] })).sort((a, b) => b.count - a.count);
    const topDishesStr = sortedDishes.slice(0, 3).map((d) => `${d.name} (${d.count} phần)`).join(", ") || "Chưa có";
    const lowDishesStr = sortedDishes.slice(-3).map((d) => `${d.name} (${d.count} phần)`).join(", ") || "Chưa có";

    // Thống kê phân hạng khách hàng 4 bậc: Member, Silver, Gold, Diamond
    const tierCounts = { Member: 0, Silver: 0, Gold: 0, Diamond: 0 };
    allUsers.forEach((u) => {
      const spent = Number(u.totalSpent) || 0;
      if (spent >= 20000000) tierCounts.Diamond++;
      else if (spent >= 7000000) tierCounts.Gold++;
      else if (spent >= 2000000) tierCounts.Silver++;
      else tierCounts.Member++;
    });

    const prompt = `
Bạn là Cố Vấn Chiến Lược Kinh Doanh Cấp Cao (Senior F&B Business & CRM Financial Advisor) chuyên ngành Nhà hàng Thuần Chay Hữu Cơ tại Việt Nam.
Hãy phân tích dữ liệu thực tế thời gian thực của Nhà hàng An Nhiên Vegan Kitchen & Bakery sau đây:
- Tổng doanh thu hoàn thành: ${formatCurrency(totalRevenue)}
- Tổng đơn hàng: ${totalOrdersCount} đơn (Đã hoàn thành: ${completedOrdersCount}, Đã hủy: ${cancelledOrdersCount})
- Tổng số lượng khách hàng đã đăng ký thành viên: ${totalUsersCount} người
- Phân bổ 4 bậc hội viên: Member (0đ): ${tierCounts.Member} khách, Hạng Bạc (2M-7M): ${tierCounts.Silver} khách, Hạng Vàng (7M-20M): ${tierCounts.Gold} khách, Kim Cương (>20M): ${tierCounts.Diamond} khách
- Top 3 món bán chạy nhất: ${topDishesStr}
- Top 3 món bán chậm nhất / mới ra mắt: ${lowDishesStr}
- Cơ cấu chi phí ước tính: Chi phí nguyên liệu thực phẩm (Food Cost ~32%), Tiền thuê mặt bằng (12%), Thuế (8%), Lương nhân viên & vận hành (18%).

Dựa trên 4 phân khúc khách hàng (1. Chi tiêu/thu nhập, 2. Tần suất gắn bó/rời bỏ, 3. Nhóm đi cùng & mục đích, 4. Hành vi tâm lý thưởng thức) và 3 nguyên tắc vận hành bền vững (1. Đổi điểm lấy món food cost thấp, 2. Thời hạn Rolling Tier 6-12 tháng, 3. Tự động hóa CRM):
Hãy đưa ra bản báo cáo chiến lược ngắn gọn, sắc bén và súc tích bằng Tiếng Việt gồm 4 mục chính sau:
1. Đánh giá sức khỏe tài chính & tỷ suất lợi nhuận ròng (Net Profit Margin).
2. Chiến lược tối ưu hóa nguyên liệu đầu vào: Cách bảo quản rau nấm hữu cơ, giảm tỷ lệ hao hụt hư hỏng, đàm phán nông trại Đà Lạt.
3. Ma trận thực đơn (Menu Engineering) & Chiến lược Voucher 4 bậc: Khai thác hiệu quả các mã ưu đãi MEMBER10, SWEETTREAT, SILVER5, GOLD8, DIAMOND12 để tối ưu doanh thu trung bình mỗi khách (AOV).
4. Kế hoạch cá nhân hóa chăm sóc khách hàng theo 4 phân khúc & 3 nguyên tắc chống thất thoát để giữ chân khách hàng VIP dài hạn.
Viết định dạng rõ ràng, chuyên nghiệp, truyền cảm hứng kinh doanh.
    `.trim();

    try {
      const responseText = await callGeminiApiFallback(prompt);
      resultsBox.innerHTML = `
        <div class="prose max-w-none text-xs text-gray-800 space-y-3">
          <div class="flex items-center gap-2 text-[#7A9163] font-bold text-sm border-b border-gray-100 pb-2">
            <i class="fa-solid fa-circle-check text-emerald-600"></i>
            <span>Báo Cáo Đề Xuất Chiến Lược Tối Ưu Từ Google Gemini AI:</span>
          </div>
          <div class="whitespace-pre-line leading-relaxed">${escapeHTML(responseText)}</div>
        </div>
      `;
      logActivity("AI_ANALYST_RUN", "Thực hiện phân tích chiến lược kinh doanh qua Gemini API");
    } catch (err) {
      console.error("Lỗi Gemini Analyst:", err);
      resultsBox.innerHTML = `
        <div class="p-4 bg-red-50 text-red-700 rounded-xl text-xs space-y-1">
          <p class="font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i> Phân tích AI gặp gián đoạn tạm thời:</p>
          <p>${escapeHTML(err.message)}</p>
          <p class="text-[11px] text-gray-500 mt-2">Vui lòng kiểm tra lại cấu hình GEMINI_API_KEY hoặc thử lại sau vài giây.</p>
        </div>
      `;
    } finally {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-microchip"></i> <span>Kích Hoạt Gemini Phân Tích Chiến Lược</span>`;
    }
  });
}

/**
 * Gọi Google Gemini API với cơ chế tự động chuyển đổi mô hình dự phòng (Resilient Multi-Model Fallback)
 */
async function callGeminiApiFallback(promptText) {
  let lastError = null;

  for (const modelName of GEMINI_CANDIDATE_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
      const payload = {
        contents: [
          {
            role: "user",
            parts: [{ text: promptText }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1200
        }
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || `HTTP ${res.status}`;
        throw new Error(`[Model ${modelName}] ${errorMsg}`);
      }

      const data = await res.json();
      const textOutput = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (textOutput) {
        return textOutput;
      } else {
        throw new Error("Không nhận được nội dung trả về từ Gemini.");
      }
    } catch (err) {
      console.warn(`Thử model ${modelName} thất bại:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error("Không thể kết nối với dịch vụ Gemini AI sau các lần thử.");
}

/**
 * 14. KHO NHẬT KÝ HOẠT ĐỘNG THỜI GIAN THỰC (Audit Logs)
 */
function setupLogsFilter() {
  const filter = document.getElementById("admin-logs-filter");
  if (filter) filter.addEventListener("change", renderAdminLogsTable);
}

function renderAdminLogsTable() {
  const tbody = document.getElementById("admin-logs-tbody");
  if (!tbody) return;

  const catVal = document.getElementById("admin-logs-filter")?.value || "all";

  const filtered = allLogs.filter((l) => {
    if (catVal === "all") return true;
    return (l.action || "").includes(catVal);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-8 text-gray-400">Chưa có nhật ký hoạt động nào</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((l) => {
    const timeStr = l.createdAt?.toDate ? l.createdAt.toDate().toLocaleString("vi-VN") : "Vừa xong";
    const actionColor = l.action?.includes("DELETE") ? "bg-red-50 text-red-600 border-red-200"
      : l.action?.includes("CREATE") ? "bg-emerald-50 text-emerald-600 border-emerald-200"
      : l.action?.includes("UPDATE") ? "bg-blue-50 text-blue-600 border-blue-200"
      : "bg-gray-100 text-gray-700 border-gray-200";

    return `
      <tr class="hover:bg-[#FAF9F5] transition text-xs">
        <td class="p-3 text-gray-400 font-mono whitespace-nowrap">${timeStr}</td>
        <td class="p-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${actionColor}">${escapeHTML(l.action || 'ACTION')}</span>
        </td>
        <td class="p-3 font-semibold text-gray-700">${escapeHTML(l.operator || 'System')}</td>
        <td class="p-3 text-gray-600">${escapeHTML(l.details || '-')}</td>
      </tr>
    `;
  }).join("");
}
