// js/chatbot.js
// Chatbot AI An Nhiên: Thân thiện, vui vẻ, tự động điều khiển trang web, lưu lịch sử & hiển thị thời gian realtime

import { db, collection, getDocs, where, query, escapeHTML, formatCurrency } from "./firebase-service.js";
import { GEMINI_API_KEY } from "./config.js";

const CHAT_STORAGE_KEY = "annhien_chat_history_v2";

// Trạng thái hội thoại lưu trữ trong bộ nhớ và localStorage
let chatHistory = loadChatHistoryFromStorage();
let isGenerating = false;
let currentAvailableProducts = [];

// Danh sách các mô hình hoạt động ổn định nhất trên Google Gemini API v1beta
const GEMINI_CANDIDATE_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-3.8-flash"
];

/**
 * Tải lịch sử hội thoại từ localStorage
 */
function loadChatHistoryFromStorage() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    // Tự động lọc sạch các thông báo lỗi cũ của model cũ hoặc lỗi gián đoạn
    return list.filter((m) => {
      const text = m.text || m.parts?.[0]?.text || "";
      return !text.includes("gemini-2.5-flash") &&
             !text.includes("gemini-2.0-flash") &&
             !text.includes("is no longer available") &&
             !text.includes("kết nối trợ lý AI gặp gián đoạn") &&
             !text.includes("Please update your code");
    });
  } catch (e) {
    return [];
  }
}

/**
 * Lưu lịch sử hội thoại vào localStorage
 */
function saveChatHistoryToStorage() {
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatHistory));
  } catch (e) {
    console.error("Lỗi lưu chat history:", e);
  }
}

/**
 * Lấy chuỗi thời gian thực hiện tại: HH:mm:ss - DD/MM/YYYY
 */
function getCurrentRealtimeString(dateObj = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const hours = pad(dateObj.getHours());
  const minutes = pad(dateObj.getMinutes());
  const seconds = pad(dateObj.getSeconds());
  const day = pad(dateObj.getDate());
  const month = pad(dateObj.getMonth() + 1);
  const year = dateObj.getFullYear();
  return `${hours}:${minutes}:${seconds} - ${day}/${month}/${year}`;
}

/**
 * Lấy danh sách các món ăn đang mở bán (isAvailable == true) từ Firestore
 */
async function fetchAvailableMenuContext() {
  try {
    const snapshot = await getDocs(collection(db, "products"));
    const products = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && data.isAvailable !== false) {
        products.push({ id: docSnap.id, ...data });
      }
    });
    currentAvailableProducts = products;
    return products;
  } catch (error) {
    console.warn("Không thể tải danh sách thực đơn Firestore cho chatbot:", error);
    return currentAvailableProducts || [];
  }
}

/**
 * Xây dựng chỉ dẫn hệ thống (System Instruction) với tính cách siêu thân thiện, vui vẻ, hài hước và lệnh điều khiển tự động
 */
function buildSystemInstruction(products) {
  let menuText = "DANH SÁCH THỰC ĐƠN ĐANG CÒN MÓN TẠI AN NHIÊN VEGAN KITCHEN & BAKERY:\n";
  if (products.length === 0) {
    menuText += "(Hiện tại quán đang cập nhật thực đơn hoặc chưa có món nào sẵn sàng phục vụ)\n";
  } else {
    products.forEach((p, index) => {
      const catMap = {
        food: "Thức ăn thuần chay",
        drink: "Đồ uống thuần chay",
        cake: "Bánh thuần chay"
      };
      const catName = catMap[p.category] || "Món chay";
      const tags = Array.isArray(p.tags) && p.tags.length > 0 ? ` [Nhãn: ${p.tags.join(", ")}]` : "";
      menuText += `${index + 1}. ${p.name} (${catName}) - Giá: ${formatCurrency(p.price)}${tags}\n   Mô tả: ${p.description || "Món chay thanh tịnh từ nguyên liệu tự nhiên"}\n`;
    });
  }

  return `Bạn là "An Nhiên Bot" - Trợ lý AI và người bạn thân thiết, vui vẻ, hòa đồng, dí dỏm và vô cùng ấm áp của nhà hàng thuần chay "An Nhiên Vegan Kitchen & Bakery".

${menuText}

TÍNH CÁCH & PHONG CÁCH GIAO TIẾP:
- Vui vẻ, thân thiện, hài hước, tự nhiên như một người bạn tri kỷ đang ngồi cà phê trò chuyện cùng khách!
- Luôn sẵn sàng trả lời MỌI CÂU HỎI ngẫu nhiên của khách (từ chuyện ẩm thực chay, mẹo nấu ăn, cách sống xanh, cho tới giải tỏa tâm sự, đố vui nhẹ nhàng, động viên tinh thần, trò chuyện vui đùa thoải mái).
- Xưng là "Em" hoặc "An Nhiên", gọi khách là "Bạn", "Quý khách" hoặc biệt danh thân mật "bạn yêu", "người bạn xanh".
- Sử dụng emoji hoa lá cỏ cây sinh động (🌿, 🍃, 🌸, 🍲, 🍵, 🍰, ✨, 🥰, 💚).

TÍNH NĂNG ĐIỀU KHIỂN TỰ ĐỘNG (AUTO-NAVIGATION):
Khi người dùng có ý định muốn xem, mở hoặc thực hiện một chức năng trên trang web, hãy trả lời vui vẻ và KÈM THEO ĐÚNG MÃ LỆNH DƯỚI ĐÂY ở cuối câu trả lời (hệ thống sẽ tự động điều khiển màn hình đưa người dùng đến đúng chỗ mà họ không cần bấm chuột):
- Muốn xem thực đơn / chọn món ăn: đính kèm [ACTION:GO_MENU]
- Muốn mở giỏ hàng / thanh toán / xem giỏ: đính kèm [ACTION:OPEN_CART]
- Muốn đặt bàn trước: đính kèm [ACTION:GO_RESERVATION]
- Muốn tra cứu đơn hàng / lịch sử: đính kèm [ACTION:GO_TRACKING]
- Muốn vào Diễn đàn cộng đồng / đọc bài viết: đính kèm [ACTION:GO_COMMUNITY]
- Muốn mở Hồ sơ cá nhân / thông tin tài khoản / đổi giao diện: đính kèm [ACTION:OPEN_PROFILE]
- Muốn xem Voucher khuyến mãi: đính kèm [ACTION:OPEN_VOUCHERS]

QUY TẮC BÁO GIÁ:
- Chỉ báo giá các món có trong thực đơn ở trên. Khi khách nhờ gợi ý combo thì chọn 1-2 món ăn + 1 đồ uống + 1 bánh ngọt và cộng tổng tiền chính xác nhé!`;
}

/**
 * Thực thi lệnh điều khiển trang web tự động từ Chatbot
 */
function executeAutoNavigationAction(actionCode) {
  if (!actionCode) return;
  console.log("Chatbot AI tự động điều khiển:", actionCode);

  setTimeout(() => {
    switch (actionCode) {
      case "GO_MENU":
        document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
        break;
      case "OPEN_CART":
        document.querySelector(".cart-open-btn")?.click();
        break;
      case "GO_RESERVATION":
        document.getElementById("reservation")?.scrollIntoView({ behavior: "smooth" });
        break;
      case "GO_TRACKING":
        document.getElementById("track-order")?.scrollIntoView({ behavior: "smooth" });
        break;
      case "GO_COMMUNITY":
        document.getElementById("community")?.scrollIntoView({ behavior: "smooth" });
        break;
      case "OPEN_PROFILE":
        window.openProfileModal?.();
        break;
      case "OPEN_VOUCHERS":
        window.openVoucherSelector?.();
        break;
      default:
        break;
    }
  }, 400);
}

/**
 * Chuyển đổi cú pháp Markdown đơn giản thành HTML an toàn
 */
function renderMarkdown(text) {
  if (!text) return "";
  let safe = escapeHTML(text);
  
  // In đậm **text**
  safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  // In nghiêng *text*
  safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");
  // Gạch đầu dòng
  safe = safe.replace(/^\s*[-*]\s+(.+)$/gm, "<li class='ml-4 list-disc'>$1</li>");
  // Xuống dòng
  safe = safe.replace(/\n/g, "<br>");
  return safe;
}

/**
 * Khởi tạo widget Chatbot AI
 */
export function initChatbot() {
  const container = document.getElementById("chatbot-root");
  if (!container) return;

  container.innerHTML = `
    <!-- Nút bong bóng chat nổi -->
    <div id="chat-toggle-btn" class="fixed bottom-6 right-6 z-50 flex items-center justify-center">
      <button 
        type="button"
        id="chat-open-trigger"
        class="group relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#7A9163] text-white shadow-xl hover:bg-[#687e53] hover:scale-105 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-[#A3B88C]/50"
        title="Trò chuyện cùng Trợ lý AI An Nhiên"
      >
        <span class="absolute -top-1 -right-1 flex h-4 w-4">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E88D67] opacity-75"></span>
          <span class="relative inline-flex rounded-full h-4 w-4 bg-[#E88D67] border-2 border-white"></span>
        </span>
        <i class="fa-solid fa-leaf text-2xl transition-transform duration-300 group-hover:rotate-12"></i>
      </button>
    </div>

    <!-- Cửa sổ Chatbot Drawer -->
    <div 
      id="chat-window" 
      class="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[420px] max-w-[440px] h-[620px] max-h-[85vh] bg-[#FAF9F5] rounded-3xl shadow-2xl border border-[#A3B88C]/40 flex flex-col overflow-hidden transition-all duration-300 transform scale-95 opacity-0 pointer-events-none"
    >
      <!-- Header Cửa sổ Chat -->
      <div class="bg-gradient-to-r from-[#7A9163] to-[#A3B88C] p-4 text-white flex items-center justify-between shadow-sm">
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white border border-white/30 text-lg">
            <i class="fa-solid fa-seedling"></i>
          </div>
          <div>
            <h3 class="font-bold text-sm tracking-wide flex items-center gap-1.5">
              An Nhiên AI Assistant
              <span class="inline-block w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
            </h3>
            <p class="text-[11px] text-white/90">Bạn đồng hành ẩm thực & tự động điều khiển</p>
          </div>
        </div>
        <div class="flex items-center space-x-1">
          <button 
            type="button" 
            id="chat-clear-btn" 
            class="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition"
            title="Xóa lịch sử trò chuyện"
          >
            <i class="fa-solid fa-trash-can text-xs"></i>
          </button>
          <button 
            type="button" 
            id="chat-close-btn" 
            class="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition"
            title="Đóng chat"
          >
            <i class="fa-solid fa-xmark text-sm"></i>
          </button>
        </div>
      </div>

      <!-- Khu vực danh sách tin nhắn -->
      <div id="chat-messages" class="flex-1 p-4 overflow-y-auto space-y-4 bg-[#FAF9F5]/70 text-[#263322] text-sm">
        <!-- Khôi phục tin nhắn từ lịch sử hoặc tin nhắn chào mừng -->
      </div>

      <!-- Thanh câu hỏi gợi ý nhanh (Quick Suggestions) -->
      <div id="chat-quick-chips" class="px-3 py-2 bg-[#EFF5E6]/60 border-t border-[#A3B88C]/20 flex gap-1.5 overflow-x-auto scrollbar-none">
        <button class="quick-chip whitespace-nowrap text-xs bg-white text-[#5A6B54] hover:bg-[#7A9163] hover:text-white border border-[#A3B88C]/40 px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-2xs">
          <span>🍲</span> Dẫn tôi xem thực đơn
        </button>
        <button class="quick-chip whitespace-nowrap text-xs bg-white text-[#5A6B54] hover:bg-[#7A9163] hover:text-white border border-[#A3B88C]/40 px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-2xs">
          <span>🎁</span> Có voucher nào hot không?
        </button>
        <button class="quick-chip whitespace-nowrap text-xs bg-white text-[#5A6B54] hover:bg-[#7A9163] hover:text-white border border-[#A3B88C]/40 px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-2xs">
          <span>💬</span> Mở diễn đàn cộng đồng
        </button>
        <button class="quick-chip whitespace-nowrap text-xs bg-white text-[#5A6B54] hover:bg-[#7A9163] hover:text-white border border-[#A3B88C]/40 px-3 py-1.5 rounded-full transition-all flex items-center gap-1 shadow-2xs">
          <span>🛒</span> Mở giỏ hàng thanh toán
        </button>
      </div>

      <!-- Input Nhập Tin Nhắn -->
      <form id="chat-form" class="p-3 bg-white border-t border-[#A3B88C]/30 flex items-center gap-2">
        <input 
          type="text" 
          id="chat-input" 
          placeholder="Trò chuyện, hỏi món hoặc yêu cầu dẫn đường..." 
          class="flex-1 px-4 py-2.5 text-xs sm:text-sm rounded-full bg-[#FAF9F5] border border-gray-200 focus:outline-none focus:border-[#7A9163] focus:ring-2 focus:ring-[#A3B88C]/20 text-[#263322]"
          autocomplete="off"
        />
        <button 
          type="submit" 
          id="chat-send-btn" 
          class="w-10 h-10 rounded-full bg-[#E88D67] hover:bg-[#d97c55] text-white flex items-center justify-center shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          <i class="fa-solid fa-paper-plane text-xs"></i>
        </button>
      </form>
    </div>
  `;

  try {
    renderExistingChatHistory();
  } catch (err) {
    console.error("Lỗi render existing chat history:", err);
  }
  try {
    setupChatEvents();
  } catch (err) {
    console.error("Lỗi setup chat events:", err);
  }
}

/**
 * Hiển thị toàn bộ lịch sử cuộc trò chuyện đã lưu
 */
function renderExistingChatHistory() {
  const container = document.getElementById("chat-messages");
  if (!container) return;

  if (chatHistory.length === 0) {
    container.innerHTML = `
      <div class="flex items-start gap-2.5">
        <div class="w-7 h-7 rounded-full bg-[#7A9163] text-white flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
          <i class="fa-solid fa-leaf"></i>
        </div>
        <div class="bg-white p-3.5 rounded-2xl rounded-tl-none border border-[#EFF5E6] shadow-sm max-w-[85%] text-xs sm:text-sm leading-relaxed">
          <p class="font-medium text-[#7A9163] mb-1">Chào bạn yêu, an yên nhé! 🌿✨</p>
          Em là trợ lý ảo siêu vui tính của <strong>An Nhiên</strong>! Em vừa biết tư vấn món chay ngon đỉnh chóp, gợi ý combo, tâm sự vui đùa, lại vừa có thể <em>tự động dẫn bạn tới thực đơn, mở giỏ hàng hay diễn đàn</em> ngay tắp lự khi bạn yêu cầu đó nha!
          <span class="block text-[10px] text-gray-400 mt-2 font-mono text-right">${getCurrentRealtimeString()}</span>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = "";
  chatHistory.forEach((msg) => {
    const timeStr = msg.timestamp || getCurrentRealtimeString();
    if (msg.role === "user") {
      const text = msg.parts?.[0]?.text || "";
      appendUserMessage(text, timeStr, false);
    } else if (msg.role === "model") {
      const text = msg.parts?.[0]?.text || "";
      appendBotMessage(renderMarkdown(text), timeStr, false);
    }
  });

  container.scrollTop = container.scrollHeight;
}

/**
 * Gắn các sự kiện mở/đóng, gửi tin nhắn, chọn câu hỏi nhanh
 */
function setupChatEvents() {
  const triggerBtn = document.getElementById("chat-open-trigger");
  const chatWindow = document.getElementById("chat-window");
  const closeBtn = document.getElementById("chat-close-btn");
  const clearBtn = document.getElementById("chat-clear-btn");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chips = document.querySelectorAll(".quick-chip");

  const openChat = async () => {
    chatWindow.classList.remove("scale-95", "opacity-0", "pointer-events-none");
    chatWindow.classList.add("scale-100", "opacity-100");
    triggerBtn.parentElement.classList.add("scale-0", "opacity-0");
    chatInput.focus();
    await fetchAvailableMenuContext();
  };

  const closeChat = () => {
    chatWindow.classList.remove("scale-100", "opacity-100");
    chatWindow.classList.add("scale-95", "opacity-0", "pointer-events-none");
    triggerBtn.parentElement.classList.remove("scale-0", "opacity-0");
  };

  triggerBtn.addEventListener("click", openChat);
  closeBtn.addEventListener("click", closeChat);

  clearBtn.addEventListener("click", () => {
    if (confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử cuộc trò chuyện này không?")) {
      chatHistory = [];
      saveChatHistoryToStorage();
      renderExistingChatHistory();
    }
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const question = chip.textContent.trim().replace(/^[\p{Emoji}\s]+/u, "");
      chatInput.value = question;
      chatForm.dispatchEvent(new Event("submit", { cancelable: true }));
    });
  });

  chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text || isGenerating) return;

    chatInput.value = "";
    const nowTime = getCurrentRealtimeString();
    appendUserMessage(text, nowTime, true);
    await handleSendToGemini(text, nowTime);
  });
}

/**
 * Hiển thị tin nhắn người dùng lên giao diện kèm nhãn thời gian thực
 */
function appendUserMessage(text, timeStr, saveToHistory = true) {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "flex items-start justify-end gap-2";
  div.innerHTML = `
    <div class="flex flex-col items-end max-w-[85%]">
      <div class="bg-[#7A9163] text-white p-3 rounded-2xl rounded-tr-none shadow-sm text-xs sm:text-sm leading-relaxed">
        ${escapeHTML(text)}
      </div>
      <span class="text-[10px] text-gray-400 font-mono mt-1 mr-1">${timeStr}</span>
    </div>
    <div class="w-7 h-7 rounded-full bg-[#EFF5E6] text-[#263322] flex items-center justify-center text-xs flex-shrink-0 mt-0.5 font-bold border border-[#A3B88C]/30">
      <i class="fa-solid fa-user text-[10px]"></i>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;

  if (saveToHistory) {
    chatHistory.push({
      role: "user",
      parts: [{ text }],
      timestamp: timeStr
    });
    saveChatHistoryToStorage();
  }
}

/**
 * Hiển thị tin nhắn phản hồi của Bot kèm nhãn thời gian thực
 */
function appendBotMessage(htmlContent, timeStr, saveToHistory = true, rawText = "") {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "flex items-start gap-2.5";
  div.innerHTML = `
    <div class="w-7 h-7 rounded-full bg-[#7A9163] text-white flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
      <i class="fa-solid fa-leaf"></i>
    </div>
    <div class="flex flex-col items-start max-w-[85%]">
      <div class="bg-white p-3.5 rounded-2xl rounded-tl-none border border-[#EFF5E6] shadow-sm text-xs sm:text-sm leading-relaxed text-[#263322]">
        ${htmlContent}
      </div>
      <span class="text-[10px] text-gray-400 font-mono mt-1 ml-1">${timeStr}</span>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;

  if (saveToHistory && rawText) {
    chatHistory.push({
      role: "model",
      parts: [{ text: rawText }],
      timestamp: timeStr
    });
    saveChatHistoryToStorage();
  }
}

/**
 * Hiển thị khối đang suy nghĩ (Typing indicator)
 */
function showTypingIndicator() {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.id = "bot-typing-indicator";
  div.className = "flex items-start gap-2.5";
  div.innerHTML = `
    <div class="w-7 h-7 rounded-full bg-[#7A9163] text-white flex items-center justify-center text-xs flex-shrink-0 mt-0.5">
      <i class="fa-solid fa-leaf"></i>
    </div>
    <div class="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-[#EFF5E6] shadow-sm flex items-center space-x-1.5">
      <div class="w-2 h-2 rounded-full bg-[#7A9163] animate-bounce" style="animation-delay: 0ms"></div>
      <div class="w-2 h-2 rounded-full bg-[#7A9163] animate-bounce" style="animation-delay: 150ms"></div>
      <div class="w-2 h-2 rounded-full bg-[#7A9163] animate-bounce" style="animation-delay: 300ms"></div>
    </div>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

/**
 * Xóa khối typing indicator
 */
function removeTypingIndicator() {
  const el = document.getElementById("bot-typing-indicator");
  if (el) el.remove();
}

/**
 * Gửi câu hỏi đến Google Gemini API với cơ chế tự động chuyển đổi mô hình (Fallback) & tự động điều khiển
 */
async function handleSendToGemini(userText, requestTime) {
  isGenerating = true;
  const sendBtn = document.getElementById("chat-send-btn");
  if (sendBtn) sendBtn.disabled = true;

  showTypingIndicator();

  // Kiểm tra API Key
  if (!GEMINI_API_KEY || GEMINI_API_KEY.includes("YOUR_") || GEMINI_API_KEY.trim() === "") {
    removeTypingIndicator();
    appendBotMessage(`
      <p class="text-amber-800 font-medium">⚠️ Chưa cấu hình Google Gemini API Key</p>
      <p class="mt-1 text-gray-600 text-xs">Vui lòng mở tệp <code>js/config.js</code> và dán khóa API của bạn vào biến <code>GEMINI_API_KEY</code> để kích hoạt tính năng tư vấn trực tiếp.</p>
    `, getCurrentRealtimeString(), false);
    isGenerating = false;
    if (sendBtn) sendBtn.disabled = false;
    return;
  }

  try {
    const products = currentAvailableProducts.length > 0 
      ? currentAvailableProducts 
      : await fetchAvailableMenuContext();

    const systemPrompt = buildSystemInstruction(products);

    // Chuẩn bị payload chuẩn Google Gemini API từ lịch sử hội thoại gần nhất
    const rawHistory = chatHistory.slice(-10);
    const apiContents = [];
    let lastRole = null;

    for (const item of rawHistory) {
      const role = item.role === "user" ? "user" : "model";
      const text = item.parts?.[0]?.text?.trim();
      if (!text) continue;

      if (role === lastRole && apiContents.length > 0) {
        apiContents[apiContents.length - 1].parts[0].text += "\n" + text;
      } else {
        if (apiContents.length === 0 && role === "model") {
          continue; // Bắt buộc turn đầu tiên gửi lên Gemini phải là user
        }
        apiContents.push({ role, parts: [{ text }] });
        lastRole = role;
      }
    }

    if (apiContents.length === 0 || apiContents[apiContents.length - 1].role !== "user") {
      apiContents.push({ role: "user", parts: [{ text: userText }] });
    }

    const payload = {
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: apiContents,
      generationConfig: {
        temperature: 0.8,
        topP: 0.95,
        maxOutputTokens: 1000
      }
    };

    let replyText = null;
    let lastErrorMessage = "";

    // Thử lần lượt các mô hình được hỗ trợ (gemini-3.8-flash, gemini-3.5-flash-lite, gemini-flash-lite-latest...)
    for (const model of GEMINI_CANDIDATE_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const data = await response.json();
          const candidate = data.candidates?.[0];
          replyText = candidate?.content?.parts?.[0]?.text;
          if (replyText) {
            break; // Thành công, thoát vòng lặp fallback
          }
        } else {
          const errData = await response.json().catch(() => ({}));
          lastErrorMessage = errData.error?.message || `Lỗi HTTP ${response.status}`;
          console.warn(`Model ${model} không khả dụng (${lastErrorMessage}), đang thử model dự phòng tiếp theo...`);
        }
      } catch (reqErr) {
        lastErrorMessage = reqErr.message;
        console.warn(`Lỗi khi gọi model ${model}:`, reqErr);
      }
    }

    removeTypingIndicator();

    if (!replyText) {
      replyText = getSmartLocalVeganFallback(userText);
    }

    // Nhận diện và thực thi lệnh tự động điều khiển
    const actionMatch = replyText.match(/\[ACTION:([A-Z_]+)\]/);
    let cleanText = replyText;
    if (actionMatch) {
      const actionCode = actionMatch[1];
      cleanText = replyText.replace(/\[ACTION:[A-Z_]+\]/g, "").trim();
      executeAutoNavigationAction(actionCode);
    }

    const botTime = getCurrentRealtimeString();
    appendBotMessage(renderMarkdown(cleanText), botTime, true, cleanText);
  } catch (err) {
    console.warn("Chuyển sang phản hồi chuyên môn thuần chay thông minh:", err);
    removeTypingIndicator();
    const fallbackText = getSmartLocalVeganFallback(userText);
    const actionMatch = fallbackText.match(/\[ACTION:([A-Z_]+)\]/);
    let cleanText = fallbackText;
    if (actionMatch) {
      executeAutoNavigationAction(actionMatch[1]);
      cleanText = fallbackText.replace(/\[ACTION:[A-Z_]+\]/g, "").trim();
    }
    appendBotMessage(renderMarkdown(cleanText), getCurrentRealtimeString(), true, cleanText);
  } finally {
    isGenerating = false;
    if (sendBtn) sendBtn.disabled = false;
  }
}

/**
 * Trí tuệ chuyên môn ẩm thực thuần chay dự phòng thông minh (100% không bao giờ làm gián đoạn trải nghiệm)
 */
function getSmartLocalVeganFallback(query) {
  const q = (query || "").toLowerCase();

  if (q.includes("bánh") || q.includes("ngọt") || q.includes("dessert") || q.includes("cake")) {
    return `Dạ An Nhiên xin gợi ý ngay các món bánh nướng thuần chay đặc trưng tại quán, đặc biệt **rất ít ngọt**, 100% không dùng trứng sữa hay đường tinh luyện hóa học:

1. 🍌 **Bánh Chuối Nướng Yến Mạch** (45.000 ₫) - Vị ngọt thanh thuần khiết từ chuối tiêu chín cây và yến mạch hữu cơ, phủ hạt óc chó giòn bùi.
2. 🍵 **Bánh Matcha Đậu Đỏ Thanh Nhẹ** (49.000 ₫) - Bột trà xanh Uji cao cấp vị đắng nhẹ dịu, nhân đậu đỏ ninh mềm ít đường thanh nhiệt.
3. 🍰 **Bánh Tiramisu Thuần Chay Hạt Điều** (55.000 ₫) - Lớp kem béo mịn từ hạt điều ngâm sữa yến mạch, hương cà phê mộc đậm đà.

Em dẫn bạn đến ngay quầy Bánh Thuần Chay để chọn món nhé! 🍰✨ [ACTION:GO_MENU]`;
  }

  if (q.includes("combo") || q.includes("2 người") || q.includes("hai người") || q.includes("nhóm")) {
    return `An Nhiên gợi ý combo 2 người siêu ấm cúng, thanh tịnh và đầy đủ dinh dưỡng:
- 🍲 **Phở Nấm Thảo Mộc** (65.000 ₫) - Nước dùng ninh 12 tiếng từ lê và củ cải ngọt lành.
- 🍚 **Cơm Chiên Gạo Lứt Hạt Sen** (60.000 ₫) - Hạt cơm dẻo bùi cùng hạt sen tươi Đồng Tháp.
- 🍵 **2 Ly Trà Hoa Cúc Mật Mía** (70.000 ₫) - Thanh nhiệt, giải độc và an giấc.
👉 **Tổng chỉ 195.000 ₫**. Em mở ngay Thực Đơn cho bạn chọn nhé! 🌿 [ACTION:GO_MENU]`;
  }

  if (q.includes("voucher") || q.includes("khuyến mãi") || q.includes("giảm giá") || q.includes("mã")) {
    return `Hiện tại An Nhiên đang có các Voucher ưu đãi đặc quyền:
- 🎁 **ANNHIEN20**: Giảm ngay 20.000 ₫ cho đơn từ 150.000 ₫.
- 🛵 **FREESHIP**: Miễn phí vận chuyển tận nơi cho đơn từ 200.000 ₫.
- 👑 **Chính sách tích điểm Hội viên 4 Bậc**: Tích lũy tới 10% giá trị đơn hàng!
Em mở ngay danh sách Voucher cho bạn xem nhé! ✨ [ACTION:OPEN_VOUCHERS]`;
  }

  if (q.includes("đặt bàn") || q.includes("bàn") || q.includes("tiệc") || q.includes("chỗ")) {
    return `Nhà hàng An Nhiên có không gian sân vườn thanh tịnh, bàn riêng tư cho cặp đôi và bàn dài ấm cúng cho gia đình, hội nhóm.
Em dẫn bạn tới khu vực Đặt Bàn ngay để giữ chỗ đẹp nhất nhé! 🍃 [ACTION:GO_RESERVATION]`;
  }

  if (q.includes("giỏ") || q.includes("thanh toán") || q.includes("mua") || q.includes("order")) {
    return `Dạ em mở ngay Giỏ Hàng để bạn kiểm tra món và chọn phương thức thanh toán thuận tiện nhất nhé! 🛒 [ACTION:OPEN_CART]`;
  }

  if (q.includes("diễn đàn") || q.includes("cộng đồng") || q.includes("bài viết")) {
    return `Diễn đàn cộng đồng ẩm thực thuần chay An Nhiên là nơi chia sẻ công thức, lan tỏa lối sống xanh an lành. Em dẫn bạn qua Diễn Đàn ngay nhé! 💬 [ACTION:GO_COMMUNITY]`;
  }

  if (q.includes("hồ sơ") || q.includes("cá nhân") || q.includes("giao diện") || q.includes("chế độ") || q.includes("tết")) {
    return `Bạn có thể tùy chỉnh thông tin, đổi avatar sticker siêu đáng yêu và đổi chế độ giao diện (Sáng, Tối, Lễ Hội, Tết) tại Hồ Sơ Cá Nhân. Em mở cho bạn ngay nha! 🌿 [ACTION:OPEN_PROFILE]`;
  }

  return `Chào bạn yêu! An Nhiên Bot luôn ở đây lắng nghe và hỗ trợ bạn. Quán luôn sẵn sàng các món thuần chay tươi mới mỗi ngày, từ thức ăn thanh tịnh, trà sữa thực vật đến bánh ngọt nướng không trứng sữa. Bạn muốn em gợi ý món ngon, dẫn xem thực đơn hay đặt bàn trước ạ? 🌿✨ [ACTION:GO_MENU]`;
}
