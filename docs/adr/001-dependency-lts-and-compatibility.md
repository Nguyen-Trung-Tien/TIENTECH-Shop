# ADR-001: Dependency LTS & Compatibility Policy

- **Trạng thái:** Accepted
- **Ngữ cảnh:** Dự án `TIENTECH-Shop` đang vận hành trên các phiên bản hiện đại (`Node.js 22 LTS`, `Express ^5.1.0`, `React ^19.3.1`, `Vite ^7.2.7`, `Tailwind CSS ^4.2.1`, `Sequelize ^6.37.7`, `Zod ^4.x`, `TypeScript ^6.0.3`). Việc tự ý nâng cấp major (VD: Sequelize 7, Jest 30, ESLint 10) có nguy cơ phá vỡ tương thích plugin hoặc test runner mà không mang lại giá trị nghiệp vụ tương xứng.
- **Quyết định:**
  1. Khóa cứng các major trong Stack (`Express 5`, `React 19`, `Vite 7`, `Tailwind 4`, `Sequelize 6`, `Zod 4`).
  2. Chỉ áp dụng cập nhật **patch/minor** an toàn theo thứ tự `root -> BackEnd -> FrontEnd` để đạt **CVE = 0** (Critical/High).
  3. Không cài đặt thư viện trùng công dụng (`express-validator` giữ mức 0, thống nhất 100% `zod`; icon thống nhất 100% `lucide-react`).
  4. Kiểm chứng tương thích `TypeScript ^6.0.3` với `@types/react 19.3` và `typescript-eslint 8.x` qua `npm run typecheck`.
- **Hệ quả:** Giảm thiểu rủi ro regression do breaking changes của thư viện, giữ `package-lock.json` ổn định.
