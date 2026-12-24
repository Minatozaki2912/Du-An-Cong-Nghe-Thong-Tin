# Backend CineMatch

FastAPI phục vụ M4, metadata phim, tài khoản và lịch sử xem.
Đường dẫn mặc định tính từ thư mục gốc `source_code`:

- `models/dacntt/M4.pt`: checkpoint.
- `data/dacntt`: dữ liệu KION và mapping.
- `data/cinematch.sqlite3`: database tự tạo khi chạy lần đầu.

Các biến cấu hình gồm `DACNTT_MODELS_DIR`, `DACNTT_DATA_DIR`, `CINEMATCH_DB`,
`CINEMATCH_TIMEZONE` (mặc định `Asia/Bangkok`) và `CINEMATCH_CORS_ORIGINS`.

| File | Chức năng |
| --- | --- |
| `app.py` | Khởi tạo ứng dụng, xác thực và các HTTP endpoint |
| `catalog.py` | Metadata, thể loại, tìm kiếm và kiểm tra dữ liệu |
| `model.py` | Nạp checkpoint, mã hóa lịch sử và chấm điểm ứng viên |
| `sessions.py` | Trạng thái phiên, cập nhật phản hồi và tính chỉ số |
| `storage.py` | SQLite, băm mật khẩu và phiên đăng nhập |
| `verify_dacntt.py` | Tính lại và đối chiếu các phiên KION |
| `tests/test_dacntt.py` | Kiểm thử dữ liệu, suy luận, phân quyền và API |

## API chính

| Endpoint | Chức năng |
| --- | --- |
| `GET /health` | Trạng thái model và dữ liệu |
| `POST /auth/register`, `POST /auth/login` | Đăng ký và đăng nhập |
| `GET /movies` | Tìm kiếm và lọc phim |
| `GET /users/me/history` | Lịch sử của tài khoản đăng nhập |
| `POST /users/me/interactions` | Ghi nhận tương tác |
| `POST /recommendations` | Gợi ý theo lịch sử tài khoản |
| `POST /recommendations/feedback` | Ghi nhận phản hồi gợi ý |
| `GET /demo/session/users` | User KION có phiên kiểm thử |
| `POST /demo/session/kion` | Chạy phiên KION bằng M4 |
| `POST /users/me/session` | Kiểm thử hồi cứu lịch sử tài khoản |

Schema request/response đầy đủ nằm tại `/docs` khi ứng dụng đang chạy.
Các lệnh cài đặt, chạy và kiểm thử nằm trong [README gốc](../README.md).
