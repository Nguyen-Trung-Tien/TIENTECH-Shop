# Security Incident Response & Git History Cleanup Runbook

Tài liệu này hướng dẫn quy trình ứng phó khẩn cấp khi nghi ngờ rò rỉ khóa bí mật (`EMAIL_PASS`, API keys, JWT secrets...) hoặc phát hiện tệp `.env` từng tồn tại trong lịch sử Git của **TIENTECH-Shop**.

---

## 1. Hành Động Khẩn Cấp: Thu Hồi & Xoay Vòng 100% Key (Làm Ngay)

> **Nguyên tắc:** Dọn lịch sử Git **không** vô hiệu hóa được các key đã từng bị lộ (bot tự động crawl GitHub trong vòng vài giây). Bắt buộc thu hồi (revoke) và tạo mới toàn bộ key trước khi tiếp tục vận hành.

### Checklist Xoay Vòng Khóa
- [ ] **Gmail / SMTP (`EMAIL_USER`, `EMAIL_PASS`) — ƯU TIÊN SỐ 1:**
  1. Truy cập Google Account → **Security** → **2-Step Verification** → **App passwords**.
  2. **Xóa (Revoke)** ngay App Password cũ đang dùng cho TIENTECH-Shop.
  3. Đổi mật khẩu chính của tài khoản Google nếu nghi ngờ lộ mật khẩu gốc.
  4. Kiểm tra mục **Your devices** và **Third-party apps with account access** → đăng xuất mọi thiết bị/ứng dụng lạ.
  5. Tạo App Password mới duy nhất cho TIENTECH-Shop và cập nhật vào `BackEnd/.env` (local) và Environment Variables trên nền tảng deploy (Render/Vercel/VPS/K8s Secret).
- [ ] **JWT & 2FA Encryption Keys:**
  - Tạo mới 4 khóa ngẫu nhiên tối thiểu 32 bytes (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`):
    - `JWT_SECRET`
    - `JWT_ACCESS_SECRET`
    - `JWT_REFRESH_SECRET`
    - `TWO_FACTOR_ENCRYPTION_KEY`
  - *(Lưu ý: xoay vòng JWT secrets sẽ tự động đăng xuất toàn bộ phiên cũ — đây là hành vi an toàn mong muốn.)*
- [ ] **Database & Redis:**
  - Đổi mật khẩu user MySQL (`DB_PASSWORD`) và cập nhật lại `DATABASE_URL` / `DB_PASSWORD`.
  - Đổi mật khẩu Redis nếu deploy có bật auth (`REDIS_URL`).
- [ ] **Bên Thứ Ba (Payment / Storage / OAuth / AI):**
  - **Cloudinary:** Rotate `CLOUDINARY_API_SECRET`.
  - **Google OAuth:** Rotate `GOOGLE_CLIENT_SECRET` trên Google Cloud Console.
  - **VNPay:** Đổi `VNP_HASH_SECRET` trên cổng merchant (nếu là môi trường live/sandbox thật).
  - **PayPal:** Roll `PAYPAL_CLIENT_SECRET` trên PayPal Developer Dashboard.
  - **AI Keys:** Revoke và tạo mới `GEMINI_API_KEY` (Google AI Studio) và `OPENAI_API_KEY`.

---

## 2. Quy Trình Dọn Lịch Sử Git Cho `FrontEnd/.env` Bằng `git filter-repo`

Trong đợt kiểm toán, hệ thống phát hiện `FrontEnd/.env` từng tồn tại trong lịch sử commit từ `96d645f` đến `ba62dea` (đã xóa ở HEAD tại `871be23` nhưng vẫn còn trong Git history).

### Bước 1: Tạo bản sao lưu mirror trước khi rewrite
```powershell
cd D:\LEARN
git clone --mirror https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop.git TIENTECH-Shop-backup.git
```

### Bước 2: Cài đặt `git-filter-repo` (nếu chưa có)
```powershell
pip install git-filter-repo
```

### Bước 3: Xóa vĩnh viễn `FrontEnd/.env` khỏi mọi commit trong lịch sử
```powershell
cd D:\LEARN
git clone --mirror https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop.git TIENTECH-Shop-clean.git
cd TIENTECH-Shop-clean.git
git filter-repo --invert-paths --path FrontEnd/.env --force
```

### Bước 4: Xác minh lịch sử đã sạch 100%
```powershell
git log --all -- FrontEnd/.env
# Kết quả phải hoàn toàn rỗng!
```

### Bước 5: Force-push lên GitHub và dọn nhánh cũ
```powershell
git remote add origin https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop.git
git push origin --force --all
git push origin --force --tags
```

### Bước 6: Đồng bộ lại bản clone local đang làm việc
```powershell
cd D:\LEARN\TIENTECH-Shop
git fetch origin
git reset --hard origin/main
```

### Bước 7: Xóa cache commit cũ trên GitHub (nếu repo từng Public)
- Mở **GitHub → Settings → Code security & analysis** để bật **Secret scanning** và **Push protection**.
- Nếu cần xóa hoàn toàn các commit SHA cũ khỏi cache view của GitHub, liên hệ GitHub Support yêu cầu chạy `git gc` cho repo `Nguyen-Trung-Tien/TIENTECH-Shop`.

---

## 3. Các Lớp Bảo Vệ Tự Động Đã Được Kích Hoạt Trong Repo

1. **Local Pre-commit Hook (`.husky/pre-commit`)**: Chạy `node scripts/secret-scan-gate.js --staged` trước mọi commit để chặn `.env`, `*.key`, `*.pem`, `secrets.json` và các pattern API key thật.
2. **Quality Gate (`npm run verify`)**: Bao gồm `npm run secret:gate` quét toàn bộ file tracked.
3. **CI/CD (`.github/workflows/security-scan.yml`)**: Chạy **Gitleaks** (`fetch-depth: 0`) trên toàn bộ lịch sử commit + **Trivy** (`vuln,secret,misconfig`).
4. **Anti-Spam Email Hardening (`EmailService.js` + `rateLimiter.js`)**:
   - Giới hạn theo IP (`sensitiveActionLimiter`) + giới hạn theo địa chỉ email đích (`emailTargetLimiter` — chống bot phân tán nhiều IP).
   - Per-recipient cooldown (`EMAIL_COOLDOWN_SECONDS=60`) và trần gửi mail hằng ngày (`EMAIL_DAILY_LIMIT=400`) trên Redis/Memory.
   - Chặn Header Injection (CRLF / multi-recipient) và HTML Escape toàn bộ template email.
