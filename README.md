# Website Quản Lý Nhà Hàng Thuần Chay (Bài Cá Nhân 2)
- **Sinh viên:** Lưu Tấn Lợi — **MSSV:** 2224801030280
- **Ngăn xếp công nghệ:** Frontend HTML/Tailwind/JS + FastAPI (Python) + MariaDB + Nginx Reverse Proxy + systemd + UFW trên Ubuntu Server 24.04.3 LTS (`192.168.100.10`).

## Hướng dẫn cài đặt từ đầu
1. Cài đặt gói hệ thống: `sudo apt update && sudo apt install -y python3-pip python3-venv mariadb-server nginx git`
2. Tạo cơ sở dữ liệu `db_2224801030280` và người dùng riêng `user_2224801030280` trên MariaDB (`bind-address = 127.0.0.1`).
3. Cài đặt môi trường Python: `cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt`
4. Sao chép `.env.example` thành `.env` và cấu hình thông tin kết nối DB, `JWT_SECRET`, `GEMINI_API_KEY`.
5. Tạo dịch vụ `systemd` chạy Uvicorn ở `127.0.0.1:8000`, cấu hình Nginx reverse proxy cổng `80` và bật tường lửa `ufw`.
