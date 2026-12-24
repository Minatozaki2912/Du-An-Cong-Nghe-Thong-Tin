---
title: CineMatch
sdk: gradio
sdk_version: 6.33.0
app_file: app.py
---

# CineMatch – Website gợi ý phim

Mã nguồn website thực nghiệm mô hình M4 – Joint Supervised Catalog trên dữ liệu KION.
Backend thực hiện suy luận và xếp hạng; frontend quản lý giao diện, tài khoản và lịch sử xem.
Checkpoint được nạp ở chế độ suy luận, không huấn luyện trong lúc sử dụng website.

## Cấu trúc

```text
source_code/
├── backend/                 FastAPI, SQLite, suy luận và kiểm thử
│   ├── app.py               API tài khoản, phim, lịch sử và gợi ý
│   ├── model.py             Encoder, Actor và bộ nạp M4
│   ├── sessions.py          Tái hiện phiên KION và kiểm thử hồi cứu
│   ├── catalog.py           Metadata phim và mapping ID
│   ├── storage.py           Tài khoản, phiên đăng nhập và tương tác
│   ├── verify_dacntt.py     Đối chiếu các phiên M4 với kết quả notebook
│   └── tests/               Kiểm thử backend
├── frontend/
│   ├── src/                 React, TypeScript, TanStack Start
│   ├── public/              Favicon và poster lưu sẵn
│   ├── package.json         Thư viện và lệnh chạy
│   └── vercel.json          Cấu hình triển khai frontend
├── data/dacntt/             Dữ liệu KION phục vụ website
├── models/dacntt/M4.pt      Checkpoint M4
├── app.py                   Điểm vào Hugging Face Spaces
└── requirements.txt         Phụ thuộc Hugging Face Spaces
```

## Chạy tại máy cá nhân

Yêu cầu: Python 3.10 trở lên, Node.js 22.12 trở lên và npm.
Các lệnh dưới đây chạy bằng PowerShell tại thư mục `source_code` đã giải nén.

Cài thư viện backend:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
```

Khởi chạy backend:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
```

Khởi chạy frontend trong terminal thứ hai:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Website: `http://127.0.0.1:5173`.
Trạng thái API: `http://127.0.0.1:8000/health`.
Tài liệu API: `http://127.0.0.1:8000/docs`.

Frontend đã có `.env.local` trỏ đến backend tại máy cá nhân.
SQLite tự tạo `data/cinematch.sqlite3` khi backend chạy lần đầu.
Tài khoản được tạo qua nút Register; bộ mã nguồn không chứa tài khoản cá nhân hoặc phiên đăng nhập.

## Hai luồng sử dụng

- **Phiên KION:** trong trang For You, chọn chế độ phiên KION, chọn user kiểm thử
  (ví dụ ID `459`), chọn K và chạy từng bước hoặc toàn phiên. Model dùng lịch sử đầu phiên,
  chọn phim trong phần lịch sử còn lại, sau đó mở phản hồi để cập nhật trạng thái.
  Precision, Recall, MAP và NDCG được tính sau khi hoàn tất phiên.
- **Tài khoản mới:** đăng ký, chọn các phim đã xem và xác nhận ngày, mức xem.
  Từ ba lượt xem và có phim được xem trên 40%, hệ thống tạo biểu diễn từ lịch sử
  và dùng M4 xếp hạng các phim có embedding chưa xem. Tài khoản ít lịch sử nhận danh sách phổ biến.
  Phần kiểm thử hồi cứu tùy chọn giữ riêng một đoạn cuối lịch sử để đánh giá.

Ứng viên của phiên KION là phần lịch sử còn lại của từng user, không phải 100 phim ngẫu nhiên.
Gợi ý phim mới cho tài khoản xếp hạng trên danh mục có embedding sau khi loại phim đã xem
và phim đã từ chối. Danh sách này chưa có phản hồi tương lai nên không gắn Recall/NDCG.

## Dữ liệu và mô hình

Bộ dữ liệu gồm 10.000 user, 219.426 tương tác, 15.963 mục metadata và split
7.000 user train / 3.000 user test. M4 có embedding cho 7.506 phim xuất hiện trong train.
Các file dữ liệu và checkpoint được kèm sẵn; không cần tải lại KION hoặc huấn luyện để chạy web.
Chi tiết file và nguồn dữ liệu nằm trong [data/README.md](data/README.md).

## Kiểm thử

Tại `source_code`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest backend/tests -q
.\.venv\Scripts\python.exe -m backend.verify_dacntt
```

Trong thư mục `frontend`:

```powershell
npm.cmd test
node node_modules/typescript/bin/tsc --noEmit
npm.cmd run build
```

`verify_dacntt` tính lại 2.927 phiên M4, đối chiếu thứ tự phim và chỉ số với
`data/dacntt/reported/M4_sessions.csv`. File CSV dùng cho đối chiếu và xác định
prefix KION; kết quả xếp hạng vẫn được suy luận từ model.

## Triển khai

Frontend dùng Vercel với Root Directory `frontend`. Biến `VITE_API_BASE_URL` là URL
backend; các cờ còn lại giống `frontend/.env.example`. Thay đổi biến Vite cần build lại frontend.

Backend dùng Hugging Face Spaces, SDK Gradio, điểm vào `app.py` và phụ thuộc
`requirements.txt` ở thư mục gốc. API web chạy trên CPU; phần xem trước Gradio hỗ trợ ZeroGPU.
`CINEMATCH_CORS_ORIGINS` chứa các origin frontend được phép, phân cách bằng dấu phẩy.
`CINEMATCH_DB` xác định đường dẫn SQLite. Dữ liệu tài khoản trên ổ đĩa tạm của Spaces
không tồn tại sau khi môi trường bị tạo lại.

Giao diện sử dụng React, TanStack Start, Tailwind CSS, Radix UI và cấu hình build
`@lovable.dev/vite-tanstack-config`. Các phụ thuộc được khai báo trong `frontend/package.json`.

Website công khai: https://web-dacntt-fe.vercel.app/
