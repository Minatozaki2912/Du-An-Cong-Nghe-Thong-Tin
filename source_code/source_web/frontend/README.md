# Frontend CineMatch

React, TypeScript và TanStack Start; gọi API FastAPI qua `src/services/api.ts`.
Thuật toán M4 và việc xếp hạng nằm ở backend.

| Thư mục | Nội dung |
| --- | --- |
| `src/routes` | Route và layout |
| `src/pages` | Trang chủ, tìm phim, gợi ý, lịch sử và tài khoản |
| `src/components` | Thành phần giao diện, onboarding và thực nghiệm phiên |
| `src/services` | HTTP client và ánh xạ dữ liệu API |
| `src/hooks`, `src/contexts` | Trạng thái dữ liệu và đăng nhập |
| `src/types`, `src/utils` | Kiểu dữ liệu và hàm tiện ích |
| `src/test` | Kiểm thử giao diện |
| `public/posters` | Poster lưu sẵn theo ID phim |

`.env.local` chứa cấu hình chạy local; `.env.example` là mẫu cấu hình.
Khi `VITE_API_BASE_URL` rỗng, frontend chuyển sang dữ liệu mock trong `src/data`.
Cấu hình kèm theo luôn trỏ đến API local để sử dụng M4.

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Backend cần chạy tại `http://127.0.0.1:8000`; hướng dẫn ở [README gốc](../README.md).
`npm.cmd test` chạy kiểm thử và `npm.cmd run build` tạo bản production.

`vite.config.ts` dùng preset TanStack và Nitro cho Vercel.
`src/routeTree.gen.ts` do TanStack Router sinh từ các file route.
