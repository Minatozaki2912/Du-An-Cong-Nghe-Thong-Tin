# Dữ liệu website

| File | Vai trò |
| --- | --- |
| `dacntt/items.csv` | Metadata của 15.963 phim/nội dung |
| `dacntt/interactions.csv` | 219.426 tương tác của 10.000 user |
| `dacntt/user_split.csv` | Split cố định 7.000 user train / 3.000 user test |
| `dacntt/manifest.json` | Fingerprint và SHA-256 dùng kiểm tra dữ liệu/checkpoint |
| `dacntt/poster_index.json` | Nguồn và mapping poster theo ID phim |
| `dacntt/reported/M4_sessions.csv` | Prefix và kết quả đối chiếu 2.927 phiên M4 |

Checkpoint M4 nằm tại `../models/dacntt/M4.pt`, có embedding cho 7.506 phim train.
Phim chưa có embedding vẫn xuất hiện trong metadata nhưng không được M4 xếp hạng.
Poster cục bộ nằm tại `../frontend/public/posters`.

KION chỉ cung cấp ngày xem và tỷ lệ xem tổng hợp. `watched_pct` không phải điểm đánh giá sao.
Rating proxy của phiên là `clip(ceil(watched_pct/20), 1, 5)`; state ban đầu dùng
rating >= 3, còn relevance dùng rating > 3.

`cinematch.sqlite3` được tạo tự động khi chạy backend để lưu tài khoản và tương tác trên web.
Bộ nộp không kèm database đang sử dụng, mật khẩu hoặc token đăng nhập.

Nguồn KION: https://github.com/irsafilo/KION_DATASET
Nguồn poster cụ thể được ghi trong `dacntt/poster_index.json`.
