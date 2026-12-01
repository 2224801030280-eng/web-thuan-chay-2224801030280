// js/i18n.js
// Quản lý đa ngôn ngữ Tiếng Việt (VI) và Tiếng Anh (EN) 100% thời gian thực

export let currentLanguage = (typeof localStorage !== "undefined" && localStorage.getItem("annhien_lang")) || "vi";

export const translations = {
  vi: {
    // Header & Navigation
    brandName: "An Nhiên",
    brandSubtitle: "Vegan Kitchen & Bakery",
    navMenu: "Thực Đơn",
    navAbout: "Về Chúng Tôi",
    navReservation: "Đặt Bàn",
    navTrack: "Tra Cứu Đơn",
    navCommunity: "Diễn Đàn",
    loginRegister: "Đăng nhập",
    logout: "Đăng xuất",
    myOrders: "Đơn hàng của tôi",
    myProfile: "Hồ sơ cá nhân",
    bookTableNow: "Đặt Bàn",
    adminPortal: "Cổng Quản Trị",

    // Announcement Bar
    announcementText: "100% Thuần Thực Vật Hữu Cơ • Giao Nhanh Tận Nơi Trong 30 Phút • Bánh Nướng Mới Không Trứng Sữa Mỗi Ngày",
    speakerTitle: "Thông Báo Ưu Đãi Mới",

    // Hero Section
    heroBadge: "Ẩm Thực Chay Thanh Tịnh & Lành Mạnh",
    heroTitle1: "Món Chay Thanh Lành,",
    heroTitle2: "Nuôi Dưỡng Thân & Tâm",
    heroDesc: "Chào mừng bạn đến với An Nhiên. Từng bát phở nấm thảo mộc thơm lành, tách trà thanh nhiệt hay chiếc bánh ngọt ngào không trứng sữa đều được chuẩn bị với 100% nguyên liệu thuần thực vật tự nhiên, mang lại sự an yên và tràn đầy năng lượng tươi mới.",
    exploreMenu: "Khám Phá Thực Đơn",
    bookTableBtn: "Đặt Bàn Ăn Ngay",

    // 4 Badges
    badge1Title: "100% Thuần Chay",
    badge1Desc: "Hữu cơ tự nhiên",
    badge2Title: "Không Trứng Sữa",
    badge2Desc: "Lành sạch dị ứng",
    badge3Title: "Bánh Nướng Tươi",
    badge3Desc: "Mới mỗi sáng",
    badge4Title: "Giao 30 Phút",
    badge4Desc: "Nóng sốt tận tay",

    // Menu Section
    menuSubtitle: "Thực Đơn Thuần Chay",
    menuTitle: "Tinh Tuyển Ẩm Thực Thanh Tịnh",
    menuDesc: "Món ăn nóng sốt, trà sữa thực vật mát lành và các món bánh nướng thủ công tinh tế. Hãy chọn món yêu thích của bạn!",
    catAll: "Tất Cả Món",
    catFood: "Thức Ăn Thuần Chay",
    catDrink: "Đồ Uống Thuần Chay",
    catCake: "Bánh Thuần Chay",
    searchPlaceholder: "Tìm theo tên món, nguyên liệu...",
    filterByTag: "Lọc theo nhãn:",
    outOfStock: "Tạm hết món",
    addToCart: "Chọn món",
    priceLabel: "Giá bán",
    favoriteLabel: "Yêu thích",
    saveLabel: "Lưu món",

    // Cart Drawer & Checkout
    cartTitle: "Giỏ Hàng Của Bạn",
    cartSubtitle: "Món chay tươi ngon đang chờ đặt",
    cartEmptyTitle: "Giỏ hàng của bạn đang trống",
    cartEmptyDesc: "Hãy dạo quanh thực đơn và chọn cho mình những món chay thanh lành yêu thích nhé!",
    orderTypeLabel: "Hình thức phục vụ:",
    dineIn: "Tại bàn",
    delivery: "Giao tận nơi",
    pickup: "Mang về",
    tableNumberLabel: "Số bàn của bạn",
    tablePlaceholder: "Ví dụ: Bàn 04, Bàn VIP 2...",
    deliveryAddressLabel: "Địa chỉ giao hàng",
    addressPlaceholder: "Số nhà, tên đường, phường/xã...",
    fullNameLabel: "Họ và tên",
    phoneLabel: "Số điện thoại",
    noteLabel: "Ghi chú khẩu vị (Ít cay, không ngọt, dị ứng...)",
    selectVoucherBtn: "Chọn hoặc nhập Voucher giảm giá",
    voucherDiscountLabel: "Mức giảm voucher:",
    shippingFeeLabel: "Phí vận chuyển:",
    totalAmountLabel: "Tổng thanh toán:",
    confirmOrderBtn: "Xác Nhận Đặt Món",
    paymentMethodLabel: "Phương thức thanh toán:",
    payCash: "Tiền mặt khi nhận hàng (COD)",
    payVietQR: "Quét mã QR Ngân hàng BIDV thật",
    payMoMo: "Ví điện tử MoMo",
    payZaloPay: "Ví điện tử ZaloPay",
    qrScanInstruction: "Quét mã VietQR bằng app ngân hàng bất kỳ để chuyển khoản nhanh:",

    // Reservation Section
    resSubtitle: "Trải Nghiệm Không Gian An Yên",
    resTitle: "Đặt Bàn Trước Tại An Nhiên",
    resDesc: "Để nhà hàng chuẩn bị chu đáo nhất cho bữa tiệc của bạn và người thân, xin vui lòng để lại thông tin đặt chỗ dưới đây.",
    resDateLabel: "Ngày dùng bữa",
    resTimeLabel: "Giờ dùng bữa",
    resGuestsLabel: "Số lượng khách",
    resSpecialReq: "Yêu cầu đặc biệt (Vị trí bàn, tiệc sinh nhật, dị ứng thức ăn...)",
    resSubmitBtn: "Gửi Yêu Cầu Đặt Bàn",

    // Community Forum Section
    communitySubtitle: "Kết Nối Lối Sống Xanh",
    communityTitle: "Diễn Đàn Cộng Đồng Thuần Chay",
    communityDesc: "Chia sẻ câu chuyện ẩm thực, công thức món chay thanh tịnh, thông tin ngày rằm và lan tỏa năng lượng yêu thương.",
    createPostBtn: "Tạo Bài Viết Mới",
    likeBtn: "Thích",
    commentBtn: "Bình luận",
    savePostBtn: "Lưu bài",
    shareBtn: "Chia sẻ",
    reportBtn: "Báo cáo",
    loadMorePosts: "Xem thêm bài viết",
    writeCommentPlaceholder: "Viết bình luận, gắn thẻ @tên_bạn_bè...",

    // Profile & Member Tier
    profileTitle: "Hồ Sơ Thành Viên",
    tierMember: "Thành viên Mới",
    tierSilver: "Hạng Bạc (Silver)",
    tierGold: "Hạng Vàng (Gold)",
    tierDiamond: "Hạng Kim Cương (VIP)",
    loyaltyPolicyBtn: "Xem Chính Sách 4 Bậc Hội Viên",
    loyaltyModalTitle: "Chính Sách Khách Hàng Thân Thiết (4 Bậc & Quyền Lợi)",
    loginRequiredForCart: "Vui lòng đăng nhập tài khoản trước khi chọn món bạn nhé!",
    loginRequiredForReservation: "Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu đặt bàn bạn nhé!",
    themeLight: "Chế độ Sáng",
    themeDark: "Chế độ Tối",
    themeVietnam: "Lễ Hội Việt Nam",
    themeTet: "Sắc Xuân Tết",
    themeOther: "Tùy chọn khác",
    ratingTitle: "Đánh Giá Trải Nghiệm & Phản Hồi",
    sendFeedbackBtn: "Gửi Đánh Giá Cho Nhà Hàng",

    // Admin Portal
    adminBrandName: "An Nhiên Admin",
    adminSubtitle: "Quản Trị Hệ Thống Thuần Chay",
    adminViewCustomerSite: "Xem trang khách",
    adminLogout: "Đăng xuất",
    adminTabOverview: "Tổng Quan",
    adminTabProducts: "Thực Đơn",
    adminTabOrders: "Đơn Hàng",
    adminTabReservations: "Đặt Bàn",
    adminTabUsers: "Người Dùng",
    adminTabCommunity: "Diễn Đàn & Báo Cáo",
    adminTabVouchers: "Ưu Đãi & Loa",
    adminTabAnalyst: "AI Analyst",
    adminTabLogs: "Nhật Ký Logs",
    adminBtnNewProduct: "Thêm Món Mới",
    adminBtnSeedProducts: "Khởi tạo 9 Món Mẫu",
    adminBtnSeedCommunity: "Khởi tạo 4 Bài Mẫu",
    adminBtnPostFromRestaurant: "Đăng Bài Từ Nhà Hàng",
    adminBtnCreateVoucher: "Tạo Mã Ưu Đãi Mới",
    adminBtnRunAiAnalyst: "Kích Hoạt Gemini Phân Tích",
    adminSubtabReports: "Xử Lý Báo Cáo Vi Phạm",
    adminSubtabPosts: "Bài Viết Diễn Đàn",
    adminThTitle: "TIÊU ĐỀ BÀI VIẾT",
    adminThAuthor: "TÁC GIẢ",
    adminThInteractions: "TƯƠNG TÁC",
    adminThDate: "NGÀY ĐĂNG",
    adminThStatus: "PHÊ DUYỆT",
    adminThActions: "THAO TÁC",
    adminKpiProducts: "Tổng Món Đang Bán",
    adminKpiOrders: "Tổng Đơn Đặt Món",
    adminKpiReservations: "Yêu Cầu Đặt Bàn",
    adminKpiUsers: "Thành Viên Đăng Ký",
    adminLoginTitle: "An Nhiên Admin Portal",
    adminLoginSubtitle: "Hệ thống quản trị thực đơn, khách hàng, đơn hàng & AI Dashboard",
    adminLoginBtn: "Đăng Nhập Quản Trị",
    adminRegBtn: "Đăng Ký Admin",
    adminEmailLabel: "Email Quản trị viên",
    adminPassLabel: "Mật khẩu",
    adminForgotBtn: "Quên mật khẩu?",

    // Filter tags
    tagAll: "Tất cả",
    tagBestseller: "Best-seller",
    tagGlutenFree: "Không Gluten",
    tagLowSugar: "Ít đường",
    tagOrganic: "Hữu cơ",
    tagNew: "Món mới",

    // Menu loading & empty
    loadingMenu: "Đang tải thực đơn chay...",
    noDishFound: "Không tìm thấy món ăn phù hợp",
    noDishDesc: "Vui lòng thử tìm kiếm với từ khóa khác hoặc chọn danh mục khác nhé!",

    // About Section
    aboutSubtitle: "TRIẾT LÝ ẨM THỰC AN NHIÊN",
    aboutTitle: "Ăn Chay Nuôi Dưỡng Thân Tâm & Lan Tỏa Năng Lượng Lành",
    aboutP1: "Tại An Nhiên Vegan Kitchen & Bakery, chúng tôi tin rằng ẩm thực thuần thực vật không chỉ là phong cách ăn uống, mà là hành trình trở về với sự tĩnh tại bên trong. Mỗi đĩa rau củ hữu cơ, mỗi bát phở hầm củ quả 12 tiếng và từng chiếc bánh nướng không trứng sữa đều được chế biến bằng tất cả sự nâng niu và chánh niệm.",
    aboutCheck1: "100% Nông sản hữu cơ sạch từ nông trại Đà Lạt & Tây Nguyên",
    aboutCheck2: "Bánh ngọt nướng tươi không trứng sữa, không chất bảo quản",
    aboutCheck3: "Đội ngũ đầu bếp tâm huyết, phục vụ tận tình và chu đáo",

    // Community
    writePostBtn: "Tạo Bài Viết Mới",
    showMorePosts: "Hiển thị thêm bài viết khác",

    // Reservation Section
    reservationSubtitle: "TRẢI NGHIỆM KHÔNG GIAN AN YÊN",
    reservationTitle: "Đặt Bàn Trước Tại An Nhiên",
    reservationDesc: "Để nhà hàng chuẩn bị chu đáo nhất cho bữa tiệc của bạn và người thân, xin vui lòng để lại thông tin đặt chỗ dưới đây.",
    resFullName: "Họ và tên",
    resPhone: "Số điện thoại",
    resDate: "Ngày dùng bữa",
    resTime: "Giờ dùng bữa",
    resGuests: "Số lượng khách",
    resSpecialNote: "Yêu cầu đặc biệt (Vị trí bàn, tiệc sinh nhật, dị ứng thức ăn...)",
    sendReservationBtn: "Gửi Yêu Cầu Đặt Bàn",

    // Tracking Section
    trackSubtitle: "MINH BẠCH TRỰC TUYẾN",
    trackTitle: "Tra Cứu Tiến Độ Đơn Hàng & Đặt Bàn",
    trackDesc: "Nhập số điện thoại bạn đã dùng khi đặt món hoặc đặt bàn để xem trạng thái xử lý cập nhật theo thời gian thực từ nhà hàng.",
    searchNowBtn: "Tra Cứu Ngay",
    tabOrders: "Đơn Đặt Món",
    tabReservations: "Lịch Đặt Bàn",

    // Cart Drawer & Checkout
    cartEmpty: "Giỏ hàng của bạn đang trống",
    typeDineIn: "Tại bàn",
    typeDelivery: "Giao tận nơi",
    typePickup: "Mang về",
    voucherSelectTitle: "Voucher & Ưu Đãi 4 Bậc",
    paymentMethodTitle: "Hình thức thanh toán:",
    orderNowBtn: "Xác Nhận Đặt Món",
    orderSuccessTitle: "Đặt Món Thành Công!",
    orderSuccessDesc: "Cảm ơn bạn đã lựa chọn món ăn thuần thực vật của An Nhiên. Nhà bếp đang chuẩn bị món ăn nóng hổi cho bạn!",

    // Profile Modal
    selectSticker: "Chọn Icon Sticker Dễ Thương:",
    selectTheme: "Chế Độ Hiển Thị Giao Diện:",
    personalInfo: "Thông Tin Cá Nhân",

    // Footer
    footerAbout: "Nhà hàng thuần chay & Tiệm bánh không trứng sữa. Nuôi dưỡng thân tâm an lành bằng nguyên liệu hữu cơ tươi ngon mỗi ngày.",
    footerHoursTitle: "Giờ Phục Vụ",
    footerHours1: "Thứ Hai - Chủ Nhật: 07:30 - 21:30",
    footerHours2: "Giao hàng: 08:00 - 21:00",
    footerHours3: "Bánh nướng ra lò đợt 1 lúc 08:30 sáng",
    footerContactTitle: "Liên Hệ",
    footerAddress: "128 Đường Hoa Sen, Quận 1, TP. Hồ Chí Minh",
    footerAdminTitle: "Quản Trị Hệ Thống"
  },
  en: {
    // Header & Navigation
    brandName: "An Nhien",
    brandSubtitle: "Vegan Kitchen & Bakery",
    navMenu: "Menu",
    navAbout: "About Us",
    navReservation: "Reservations",
    navTrack: "Track Order",
    navCommunity: "Community",
    loginRegister: "Sign In",
    logout: "Log Out",
    myOrders: "My Orders",
    myProfile: "My Profile",
    bookTableNow: "Book Table",
    adminPortal: "Admin Portal",

    // Announcement Bar
    announcementText: "100% Plant-Based Organic • Fast 30-Min Delivery • Fresh Baked Egg & Dairy-Free Daily",
    speakerTitle: "Latest Offers & News",

    // Hero Section
    heroBadge: "Pure & Wholesome Plant-Based Dining",
    heroTitle1: "Mindful Vegan Delights,",
    heroTitle2: "Nourishing Body & Soul",
    heroDesc: "Welcome to An Nhien. Every steaming herbal noodle bowl, refreshing botanical tea, and egg-free dessert is crafted with 100% natural organic plant ingredients, bringing serenity and fresh vitality.",
    exploreMenu: "Explore Menu",
    bookTableBtn: "Book A Table",

    // 4 Badges
    badge1Title: "100% Plant-Based",
    badge1Desc: "Organic & natural",
    badge2Title: "Egg & Dairy Free",
    badge2Desc: "Clean & allergen-safe",
    badge3Title: "Freshly Baked",
    badge3Desc: "Baked daily at 8:30",
    badge4Title: "30-Min Delivery",
    badge4Desc: "Hot & right to your door",

    // Menu Section
    menuSubtitle: "Pure Vegan Menu",
    menuTitle: "Curated Mindful Culinary Art",
    menuDesc: "Sizzling plant-based dishes, soothing teas, and artisan pastries. Choose your favorite treats!",
    catAll: "All Dishes",
    catFood: "Vegan Food",
    catDrink: "Vegan Drinks",
    catCake: "Vegan Pastries",
    searchPlaceholder: "Search dishes, ingredients...",
    filterByTag: "Filter by tag:",
    outOfStock: "Sold Out",
    addToCart: "Select",
    priceLabel: "Price",
    favoriteLabel: "Favorite",
    saveLabel: "Bookmark",

    // Cart Drawer & Checkout
    cartTitle: "Your Order Cart",
    cartSubtitle: "Fresh vegan dishes awaiting preparation",
    cartEmptyTitle: "Your cart is currently empty",
    cartEmptyDesc: "Browse through our menu and pick your favorite mindful vegan dishes!",
    orderTypeLabel: "Service Type:",
    dineIn: "Dine-in",
    delivery: "Delivery",
    pickup: "Pickup",
    tableNumberLabel: "Your Table Number",
    tablePlaceholder: "E.g.: Table 04, VIP 2...",
    deliveryAddressLabel: "Delivery Address",
    addressPlaceholder: "House number, street, ward...",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    noteLabel: "Special dietary notes (Spiciness, sugar-free, allergies...)",
    selectVoucherBtn: "Select or apply a Promo Voucher",
    voucherDiscountLabel: "Voucher Discount:",
    shippingFeeLabel: "Delivery Fee:",
    totalAmountLabel: "Total Payment:",
    confirmOrderBtn: "Confirm & Place Order",
    paymentMethodLabel: "Payment Method:",
    payCash: "Cash On Delivery (COD)",
    payVietQR: "Instant BIDV VietQR Transfer",
    payMoMo: "MoMo E-Wallet",
    payZaloPay: "ZaloPay E-Wallet",
    qrScanInstruction: "Scan this VietQR code with any mobile banking app for instant payment:",

    // Reservation Section
    resSubtitle: "Experience Serenity",
    resTitle: "Book A Table In Advance",
    resDesc: "To ensure the most thoughtful preparation for your dining experience, please submit your reservation details below.",
    resDateLabel: "Dining Date",
    resTimeLabel: "Dining Time",
    resGuestsLabel: "Number of Guests",
    resSpecialReq: "Special requests (Window seating, birthday celebration, dietary needs...)",
    resSubmitBtn: "Submit Table Reservation",

    // Community Forum Section
    communitySubtitle: "Connecting Green Living",
    communityTitle: "Vegan Community Forum",
    communityDesc: "Share food stories, wholesome recipes, full moon dining moments and spread compassionate energy.",
    createPostBtn: "Create New Post",
    likeBtn: "Like",
    commentBtn: "Comment",
    savePostBtn: "Save",
    shareBtn: "Share",
    reportBtn: "Report",
    loadMorePosts: "Load More Posts",
    writeCommentPlaceholder: "Write a comment, tag @friends...",

    // Profile & Member Tier
    profileTitle: "Member Profile",
    tierMember: "New Member",
    tierSilver: "Silver Tier",
    tierGold: "Gold Tier",
    tierDiamond: "Diamond VIP Tier",
    loyaltyPolicyBtn: "View 4-Tier Membership Policy",
    loyaltyModalTitle: "Loyalty Membership Policy (4 Tiers & Privileges)",
    loginRequiredForCart: "Please sign in to select dishes!",
    loginRequiredForReservation: "Please sign in to submit a table reservation!",
    themeLight: "Light Theme",
    themeDark: "Dark Theme",
    themeVietnam: "Vietnam Festival",
    themeTet: "Lunar New Year Tet",
    themeOther: "Other Themes",
    ratingTitle: "Rate Experience & Leave Feedback",
    sendFeedbackBtn: "Send Feedback To Restaurant",

    // Admin Portal
    adminBrandName: "An Nhien Admin",
    adminSubtitle: "Vegan Management System",
    adminViewCustomerSite: "View Customer Site",
    adminLogout: "Log Out",
    adminTabOverview: "Overview",
    adminTabProducts: "Menu Items",
    adminTabOrders: "Orders",
    adminTabReservations: "Reservations",
    adminTabUsers: "Customers",
    adminTabCommunity: "Community & Reports",
    adminTabVouchers: "Vouchers & News",
    adminTabAnalyst: "AI Analyst",
    adminTabLogs: "Audit Logs",
    adminBtnNewProduct: "Add New Dish",
    adminBtnSeedProducts: "Seed 9 Sample Dishes",
    adminBtnSeedCommunity: "Seed 4 Sample Posts",
    adminBtnPostFromRestaurant: "Post From Restaurant",
    adminBtnCreateVoucher: "Create Promo Voucher",
    adminBtnRunAiAnalyst: "Run Gemini AI Analysis",
    adminSubtabReports: "Reports Moderation",
    adminSubtabPosts: "Community Posts",
    adminThTitle: "POST TITLE",
    adminThAuthor: "AUTHOR",
    adminThInteractions: "INTERACTIONS",
    adminThDate: "POST DATE",
    adminThStatus: "STATUS",
    adminThActions: "ACTIONS",
    adminKpiProducts: "Active Menu Items",
    adminKpiOrders: "Total Orders",
    adminKpiReservations: "Table Reservations",
    adminKpiUsers: "Registered Members",
    adminLoginTitle: "An Nhien Admin Portal",
    adminLoginSubtitle: "Management system for menu, customers, orders & AI Dashboard",
    adminLoginBtn: "Sign In To Admin",
    adminRegBtn: "Register Admin",
    adminEmailLabel: "Admin Email",
    adminPassLabel: "Password",
    adminForgotBtn: "Forgot password?",

    // Filter tags
    tagAll: "All",
    tagBestseller: "Best Seller",
    tagGlutenFree: "Gluten-Free",
    tagLowSugar: "Low Sugar",
    tagOrganic: "Organic",
    tagNew: "New",

    // Menu loading & empty
    loadingMenu: "Loading vegan menu...",
    noDishFound: "No matching dishes found",
    noDishDesc: "Please try another search keyword or choose a different category!",

    // About Section
    aboutSubtitle: "AN NHIEN CULINARY PHILOSOPHY",
    aboutTitle: "Vegan Living to Nourish Body & Mind, Spreading Peaceful Energy",
    aboutP1: "At An Nhien Vegan Kitchen & Bakery, we believe pure plant-based dining is not merely a lifestyle, but a mindful journey towards inner peace. Every plate of organic produce, every 12-hour vegetable broth, and every fresh pastry without eggs or dairy is prepared with heartfelt care.",
    aboutCheck1: "100% Organic produce from Da Lat & Highland partner farms",
    aboutCheck2: "Fresh pastries baked daily without eggs, dairy, or chemical additives",
    aboutCheck3: "Dedicated culinary team serving with heartfelt warmth and care",

    // Community
    writePostBtn: "Create New Post",
    showMorePosts: "Show More Community Posts",

    // Reservation Section
    reservationSubtitle: "EXPERIENCE A PEACEFUL SPACE",
    reservationTitle: "Reserve Your Table at An Nhien",
    reservationDesc: "To ensure our kitchen and team prepare the warmest experience for your party, please submit your reservation details below.",
    resFullName: "Full Name",
    resPhone: "Phone Number",
    resDate: "Dining Date",
    resTime: "Dining Time",
    resGuests: "Guests Count",
    resSpecialNote: "Special Requests (Window seat, birthday, allergies...)",
    sendReservationBtn: "Submit Table Reservation",

    // Tracking Section
    trackSubtitle: "REALTIME TRANSPARENCY",
    trackTitle: "Track Food Order & Reservation Status",
    trackDesc: "Enter the phone number used when placing your order or booking to view live updates from our kitchen.",
    searchNowBtn: "Track Now",
    tabOrders: "Food Orders",
    tabReservations: "Table Bookings",

    // Cart Drawer & Checkout
    cartEmpty: "Your cart is currently empty",
    typeDineIn: "Dine-in",
    typeDelivery: "Delivery",
    typePickup: "Pickup",
    voucherSelectTitle: "Vouchers & 4-Tier Rewards",
    paymentMethodTitle: "Payment Method:",
    orderNowBtn: "Confirm & Place Order",
    orderSuccessTitle: "Order Placed Successfully!",
    orderSuccessDesc: "Thank you for choosing An Nhien's pure plant-based dining. Our kitchen is preparing your fresh meal!",

    // Profile Modal
    selectSticker: "Choose Cute Sticker Icon:",
    selectTheme: "Display Theme Mode:",
    personalInfo: "Personal Information",

    // Footer
    footerAbout: "Pure vegan restaurant & egg-free, dairy-free bakery. Nourishing body and mind with clean organic ingredients every single day.",
    footerHoursTitle: "Opening Hours",
    footerHours1: "Monday - Sunday: 07:30 - 21:30",
    footerHours2: "Delivery: 08:00 - 21:00",
    footerHours3: "First batch of pastries fresh at 08:30 AM",
    footerContactTitle: "Contact Us",
    footerAddress: "128 Hoa Sen Street, District 1, Ho Chi Minh City",
    footerAdminTitle: "System Administration"
  }
};

/**
 * Lấy chuỗi bản dịch theo key
 */
export function t(key) {
  const langPack = translations[currentLanguage] || translations.vi;
  return langPack[key] || translations.vi[key] || key;
}

/**
 * Đổi ngôn ngữ và cập nhật toàn bộ DOM
 */
export function setLanguage(lang) {
  if (lang !== "vi" && lang !== "en") lang = "vi";
  currentLanguage = lang;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("annhien_lang", lang);
    }
  } catch (e) {}

  if (typeof window !== "undefined") {
    window.currentLanguage = lang;
  }

  // Cập nhật các element có data-i18n
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) {
      el.textContent = t(key);
    }
  });

  // Cập nhật các element có data-i18n-placeholder
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) {
      el.placeholder = t(key);
    }
  });

  // Cập nhật các element có data-i18n-title
  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const key = el.getAttribute("data-i18n-title");
    if (key) {
      el.title = t(key);
    }
  });

  // Cập nhật trạng thái hiển thị của nút chuyển đổi VI / EN
  updateLanguageToggleUI();

  // Phát sự kiện để các module khác (user.js, admin.js) re-render dữ liệu động
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("languageChanged", { detail: { lang } }));
  }

  // Toast phản hồi mượt mà cho người dùng
  if (typeof window !== "undefined" && typeof window.showToast === "function") {
    window.showToast(lang === "vi" ? "Đã chuyển đổi sang Tiếng Việt 🇻🇳" : "Switched language to English 🇬🇧", "info", 2000);
  }
}

/**
 * Cập nhật giao diện nút chuyển ngôn ngữ giống ảnh mẫu
 */
export function updateLanguageToggleUI() {
  const toggleBtns = document.querySelectorAll(".lang-toggle-container");
  toggleBtns.forEach((container) => {
    const viSpan = container.querySelector(".lang-vi");
    const enSpan = container.querySelector(".lang-en");
    if (currentLanguage === "vi") {
      if (viSpan) {
        viSpan.className = "lang-vi text-red-600 font-extrabold transition-colors px-1 cursor-pointer hover:opacity-80";
      }
      if (enSpan) {
        enSpan.className = "lang-en text-slate-600 font-medium transition-colors px-1 cursor-pointer hover:opacity-80";
      }
    } else {
      if (viSpan) {
        viSpan.className = "lang-vi text-slate-600 font-medium transition-colors px-1 cursor-pointer hover:opacity-80";
      }
      if (enSpan) {
        enSpan.className = "lang-en text-red-600 font-extrabold transition-colors px-1 cursor-pointer hover:opacity-80";
      }
    }
  });
}

/**
 * Khởi tạo i18n khi tải trang kèm cơ chế ủy quyền sự kiện (delegation)
 */
export function initI18n() {
  setLanguage(currentLanguage);
}

// Bắt sự kiện click ủy quyền toàn trang trên window / document
// Hỗ trợ bấm trực tiếp vào chữ "VI", chữ "EN" hoặc bấm toàn bộ viên thuốc
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const viBtn = e.target.closest(".lang-vi") || e.target.closest("[data-lang='vi']");
    if (viBtn) {
      e.preventDefault();
      setLanguage("vi");
      return;
    }
    const enBtn = e.target.closest(".lang-en") || e.target.closest("[data-lang='en']");
    if (enBtn) {
      e.preventDefault();
      setLanguage("en");
      return;
    }
    const btn = e.target.closest(".lang-toggle-container") || e.target.closest("[data-action='toggle-lang']");
    if (btn) {
      e.preventDefault();
      const nextLang = currentLanguage === "vi" ? "en" : "vi";
      setLanguage(nextLang);
    }
  });
}

// Gán toàn cục lên window để gọi từ bất kỳ đâu
if (typeof window !== "undefined") {
  window.currentLanguage = currentLanguage;
  window.setLanguage = setLanguage;
  window.toggleLanguage = () => setLanguage(currentLanguage === "vi" ? "en" : "vi");
  window.applyLanguageTranslations = setLanguage;
  window.t = t;
}
