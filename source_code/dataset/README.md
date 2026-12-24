# KION 10K – Full Catalog Dataset

**Đề tài:** Xây dựng mô hình gợi ý phim theo ngữ cảnh  
**Vai trò:** Bộ dữ liệu thực nghiệm dùng chung cho các mô hình M0–M4, Popularity và ItemKNN + Popularity.

## 1. Giới thiệu

Bộ dữ liệu KION 10K được xây dựng từ dữ liệu tương tác của nền tảng KION, phục vụ nghiên cứu hệ thống gợi ý phim cá nhân hóa có khai thác ngữ cảnh thời gian (Time Context) và mức độ tương tác (Engagement Context).

Từ dữ liệu gốc, 10.000 người dùng được lấy mẫu ngẫu nhiên trong nhóm có ít nhất 10 nội dung tương tác hợp lệ. Toàn bộ lịch sử hợp lệ của những người dùng được chọn được giữ lại, đồng thời bảo toàn danh mục nội dung gốc, bao gồm phim (film) và phim bộ (series). Không giới hạn danh mục theo độ phổ biến hoặc số lượng lượt tương tác của nội dung.

Bộ dữ liệu đã được tiền xử lý, phân chia Train/Test cố định và kiểm tra tính toàn vẹn. Gói dữ liệu không chứa mô hình đã huấn luyện hoặc kết quả gợi ý Top-K.

Nguồn dữ liệu: [KION_DATASET](https://github.com/irsafilo/KION_DATASET), tệp `data_en.zip` (theo thông tin nguồn trong `audit_results.json`).

## 2. Cấu trúc gói dữ liệu

```text
KION_10kUsers_FullCatalog/
├── data/
│   ├── interactions.csv
│   ├── items.csv
│   ├── users.csv
│   ├── selected_users.csv
│   ├── user_split.csv
│   └── selected_items.csv
├── audit_results.json
├── catalog_coverage.csv
├── user_statistics.csv
├── filter_kion_10k_full.py
├── KION_10kUsers_FullCatalog_Audit.ipynb
└── README_VI.md
```

README này có thể được đặt trong thư mục trên dưới tên `README.md`, thay cho tài liệu giới thiệu cũ `README_VI.md` nếu muốn chỉ duy trì một bản hướng dẫn. Không cần thay đổi các CSV hoặc tệp audit.

| Tệp | Số dòng dữ liệu | Chức năng |
|---|---:|---|
| `data/interactions.csv` | 219.426 | Lịch sử tương tác của 10.000 người dùng. |
| `data/items.csv` | 15.963 | Danh mục đầy đủ và metadata nội dung. |
| `data/users.csv` | 10.000 | Định danh và metadata người dùng, kể cả người dùng thiếu thông tin nhân khẩu học. |
| `data/selected_users.csv` | 10.000 | Danh sách người dùng thuộc cohort thực nghiệm. |
| `data/user_split.csv` | 10.000 | Phân chia người dùng thành train và test cố định. |
| `data/selected_items.csv` | 15.963 | Thống kê tương tác và trạng thái độ phủ của từng nội dung. |
| `user_statistics.csv` | 10.000 | Thống kê lịch sử và phản hồi theo người dùng. |
| `catalog_coverage.csv` | 3 | Số nội dung theo từng trạng thái độ phủ. |
| `audit_results.json` | — | Thông tin nguồn, quy tắc lọc, thống kê và SHA-256 của sáu CSV trong `data/`. |
| `filter_kion_10k_full.py` | — | Mã nguồn tái tạo bộ dữ liệu từ KION gốc. |
| `KION_10kUsers_FullCatalog_Audit.ipynb` | — | Notebook thực hiện lọc và kiểm tra dữ liệu, không huấn luyện mô hình. |

## 3. Quy trình xây dựng bộ dữ liệu

### 3.1. Làm sạch và lựa chọn người dùng

1. Đọc dữ liệu tương tác, metadata nội dung và metadata người dùng từ KION gốc.
2. Chuyển `last_watch_dt` sang kiểu ngày, chuyển `watched_pct` sang kiểu số và giới hạn tỷ lệ xem trong khoảng [0, 100]. Loại bỏ bản ghi thiếu hoặc không hợp lệ ở các trường bắt buộc (`user_id`, `item_id`, `last_watch_dt`, `watched_pct`).
3. Sắp xếp theo người dùng, ngày xem và thứ tự dòng gốc; nếu trùng cặp người dùng–nội dung thì giữ bản ghi cuối cùng. Trong lần xử lý được ghi nhận, không có bản ghi trùng phải loại bỏ.
4. Lọc nhóm người dùng có ít nhất 10 nội dung khác nhau đã tương tác.
5. Lấy mẫu ngẫu nhiên đều, không hoàn lại, 10.000 người dùng bằng `numpy.random.default_rng(42)`. Không chọn 10.000 người dùng hoạt động nhiều nhất và không chọn theo Rating Proxy.
6. Giữ toàn bộ tương tác hợp lệ của nhóm đã chọn. Danh mục được tạo từ hợp của các ID trong metadata và các ID tương tác hợp lệ của toàn bộ nguồn; không cắt top nội dung phổ biến và không áp dụng ngưỡng hỗ trợ tối thiểu cho nội dung.

| Giai đoạn | Người dùng | Tương tác | Nội dung có tương tác |
|---|---:|---:|---:|
| Dữ liệu gốc | 962.179 | 5.476.251 | 15.706 |
| Sau làm sạch | 962.151 | 5.475.423 | 15.605 |
| Nhóm có ít nhất 10 nội dung | 145.399 | 3.260.242 | 15.143 |
| Cohort KION 10K | 10.000 | 219.426 | 8.406 |

Có 828 bản ghi không hợp lệ bị loại bỏ trong giai đoạn làm sạch dữ liệu gốc. Các thống kê trước khi lấy mẫu được trích từ báo cáo audit đi kèm, không phải kết quả chạy lại bộ lọc trong tài liệu này.

### 3.2. Phân chia Train/Test

Danh sách 10.000 người dùng được xáo trộn bằng seed 43 và chia theo tỷ lệ 70/30. Toàn bộ tương tác của một người dùng chỉ thuộc một trong hai tập.

| Tập dữ liệu | Người dùng | Tương tác |
|---|---:|---:|
| Train | 7.000 | 153.619 |
| Test | 3.000 | 65.807 |
| Tổng cộng | 10.000 | 219.426 |

`user_split.csv` là nguồn phân chia chính thức của dự án. Các notebook phải sử dụng lại tệp này thay vì tạo một lần chia mới. Phân chia theo người dùng không đồng nghĩa với phân chia dữ liệu theo một mốc thời gian toàn cục.

Tập validation của M4 và ItemKNN được xác định ở giai đoạn thực nghiệm mô hình, không phải một tập có sẵn trong `user_split.csv`.

## 4. Thống kê bộ dữ liệu

| Chỉ tiêu | Giá trị |
|---|---:|
| Thời gian ghi nhận `last_watch_dt` | 13/03/2021 – 22/08/2021 |
| Số người dùng | 10.000 |
| Tổng số tương tác | 219.426 |
| Số tương tác trung bình/người dùng | 21,9426 |
| Trung vị số tương tác/người dùng | 16 |
| Số tương tác ít nhất/người dùng | 10 |
| Số tương tác nhiều nhất/người dùng | 430 |
| Số nội dung trong metadata | 15.963 |
| Phim (`film`) | 12.002 |
| Phim bộ (`series`) | 3.961 |
| Nội dung có tương tác trong cohort | 8.406 |
| Nội dung có tương tác train | 7.506 |
| Người dùng có metadata | 8.244 |
| Người dùng không có metadata | 1.756 |
| Mật độ ma trận tương tác trên toàn catalog | 0,13746% |

Mật độ được tính bằng số tương tác chia cho tích số người dùng và số nội dung trong danh mục. Các cặp chưa quan sát không nhất thiết là phản hồi tiêu cực.

### 4.1. Độ phủ danh mục nội dung

| Trạng thái trong `selected_items.csv` | Số nội dung | Ý nghĩa |
|---|---:|---|
| `train_observed` | 7.506 | Có ít nhất một tương tác trong tập train. |
| `test_only` | 900 | Có tương tác test nhưng không có tương tác train. |
| `unobserved_in_cohort` | 7.557 | Không có tương tác trong nhóm 10.000 người dùng. |
| **Tổng cộng** | **15.963** | Toàn bộ danh mục. |

- 47,02% danh mục có tương tác train.
- 64.744 trong 65.807 tương tác test thuộc các nội dung có tương tác train (98,38%). Có 1.063 tương tác test thuộc nội dung chưa xuất hiện trong train.
- 3.008 nội dung chỉ có 1–2 người dùng train; 3.563 nội dung có ít nhất 5 người dùng train; 2.512 nội dung có ít nhất 10 người dùng train.

**Full Catalog** trong tên bộ dữ liệu nghĩa là bảo toàn danh mục metadata gồm 15.963 nội dung. Điều này không có nghĩa là ENCF đã học embedding cho toàn bộ 15.963 nội dung. Trong các notebook nghiên cứu, không gian xếp hạng chính gồm 7.506 nội dung xuất hiện trong train, trước khi loại trừ các nội dung đã quan sát. Hai loại độ phủ (theo ID và theo lượt tương tác) cần được trình bày riêng.

## 5. Từ điển dữ liệu (Data Dictionary)

### 5.1. `interactions.csv`

Mỗi dòng tương ứng với một cặp người dùng–nội dung đã được ghi nhận trong dữ liệu KION, không nhất thiết là một sự kiện xem riêng lẻ trong thời gian thực.

| Thuộc tính | Kiểu/miền giá trị | Ý nghĩa |
|---|---|---|
| `user_id` | Số nguyên | Định danh người dùng. |
| `item_id` | Số nguyên | Định danh nội dung. |
| `last_watch_dt` | Ngày `YYYY-MM-DD` | Ngày xem cuối được ghi nhận. |
| `total_dur` | Số | Tổng thời lượng xem được lưu trong nguồn; giữ nguyên để tham khảo, không được dùng trực tiếp làm ngữ cảnh chính của đề tài. |
| `watched_pct` | Số, 0–100 | Tỷ lệ xem; tín hiệu phản hồi ngầm dùng để xây dựng Rating Proxy và Engagement Context. |

Không có giá trị thiếu trong năm cột của CSV đã xuất. Khóa ghép (`user_id`, `item_id`) là duy nhất trong bộ dữ liệu này. Tệp không chứa giờ xem chi tiết; thứ tự dòng gốc được giữ khi các tương tác có cùng ngày. Gói ZIP không cung cấp đặc tả độc lập về đơn vị của `total_dur`, vì vậy tài liệu này không quy đổi trường đó sang phút hoặc giờ.

### 5.2. `items.csv`

| Thuộc tính | Ý nghĩa |
|---|---|
| `item_id` | Định danh duy nhất của nội dung. |
| `content_type` | Loại nội dung: `film` hoặc `series`. |
| `title`, `title_orig` | Tên nội dung và tên gốc. |
| `release_year` | Năm phát hành. |
| `genres`, `countries` | Thể loại và quốc gia. |
| `for_kids`, `age_rating` | Thông tin dành cho trẻ em và phân loại độ tuổi. |
| `studios` | Hãng sản xuất. |
| `description`, `keywords` | Mô tả và từ khóa. |
| `actors_translated`, `actors_transliterated` | Thông tin diễn viên ở các dạng dịch/phiên âm. |
| `directors_translated`, `transliterated` | Thông tin đạo diễn đã dịch và trường phiên âm được giữ nguyên từ nguồn. |

Metadata có thể thiếu ở một số trường. Trong thực nghiệm chính, metadata chủ yếu dùng để hiển thị và phân tích nội dung, không phải đầu vào trực tiếp để tính độ tương đồng ItemKNN hay huấn luyện ENCF. Gói dữ liệu không có bảng giải thích riêng cho trường `transliterated`; nên giữ nguyên tên trường nếu chưa đối chiếu đặc tả nguồn.

### 5.3. `users.csv`

| Thuộc tính | Ý nghĩa |
|---|---|
| `user_id` | Định danh người dùng. |
| `age` | Nhóm tuổi. |
| `income` | Nhóm thu nhập. |
| `sex` | Nhãn giới tính từ nguồn. |
| `kids_flg` | Cờ thông tin có trẻ em theo metadata nguồn. |
| `has_user_metadata` | Có bản ghi metadata người dùng trong nguồn hay không (`True`/`False`). |

Không loại người dùng chỉ vì thiếu metadata. `has_user_metadata=True` không bảo đảm mọi thuộc tính nhân khẩu học đều có giá trị. Các thuộc tính nhân khẩu học không phải hai yếu tố ngữ cảnh chính được sử dụng trong M1–M4.

### 5.4. `selected_users.csv` và `user_split.csv`

- `selected_users.csv`: cột `user_id` chứa chính xác 10.000 định danh người dùng đã chọn.
- `user_split.csv`: gồm `user_id` và `split`; `split` nhận một trong hai giá trị `train`, `test`.

### 5.5. `selected_items.csv`

| Thuộc tính | Ý nghĩa |
|---|---|
| `item_id` | Định danh nội dung. |
| `all_cleaned_interactions` | Số tương tác trong toàn bộ dữ liệu sau làm sạch. |
| `eligible_interactions` | Số tương tác trong nhóm người dùng đủ ít nhất 10 nội dung. |
| `cohort_interactions` | Số tương tác trong nhóm 10.000 người dùng. |
| `train_interactions` | Số tương tác thuộc tập train. |
| `test_interactions` | Số tương tác thuộc tập test. |
| `has_metadata` | Có metadata trong nguồn hay không. |
| `status` | Một trong ba trạng thái độ phủ tại mục 4.1. |

Bảng này chứa thống kê test và toàn bộ nguồn để kiểm tra độ phủ. Không sử dụng các thống kê test làm đặc trưng đầu vào, tính Popularity hoặc chọn tham số huấn luyện.

### 5.6. Các tệp thống kê và kiểm định

`user_statistics.csv` gồm `user_id`, `split`, `interactions`, `state_positive_gt40`, `relevant_gt60` và `known_train_items`. Ba cột cuối lần lượt đếm số tương tác có tỷ lệ xem lớn hơn 40%, lớn hơn 60% và số tương tác thuộc nội dung xuất hiện trong train. Các thống kê toàn lịch sử này phục vụ audit, không được sử dụng thay thế lịch sử quan sát khi suy luận.

`catalog_coverage.csv` gồm hai cột `status` và `items`, tổng hợp số nội dung theo trạng thái. `audit_results.json` ghi nhận nguồn dữ liệu, số liệu các giai đoạn xử lý, seed, phiên bản thư viện và mã SHA-256 của các CSV.

## 6. Sử dụng dữ liệu trong mô hình gợi ý theo ngữ cảnh

Các đặc trưng dưới đây được xây dựng trong notebook mô hình của dự án, không phải các cột có sẵn trong ZIP dữ liệu.

### 6.1. Rating Proxy

KION sử dụng phản hồi ngầm thay vì điểm đánh giá sao tường minh. Trong dự án, `watched_pct` được chuyển thành Rating Proxy từ 1 đến 5:

```python
rating = np.clip(np.ceil(watched_pct / 20), 1, 5).astype(int)
```

| Tỷ lệ xem (%) | Rating Proxy |
|---|---:|
| 0 đến 20 | 1 |
| Trên 20 đến 40 | 2 |
| Trên 40 đến 60 | 3 |
| Trên 60 đến 80 | 4 |
| Trên 80 đến 100 | 5 |

Rating Proxy từ 3 trở lên (>40%) được dùng làm điều kiện khởi tạo trạng thái trong các mô hình học tăng cường. Rating Proxy lớn hơn 3 (>60%) được dùng để xác định relevance khi đánh giá và phản hồi tích cực trong ItemKNN. Hai ngưỡng phục vụ hai mục đích khác nhau.

### 6.2. Time Context

Được suy ra từ `last_watch_dt`: ngày thường (Weekday, nhãn 0) và cuối tuần (Weekend, nhãn 1). Đây là ngữ cảnh theo ngày xem, không phải theo giờ trong ngày.

### 6.3. Engagement Context

Được xác định từ trung bình tỷ lệ xem đã chuẩn hóa về [0, 1] của những phản hồi đã quan sát trước tương tác đang xét. Khi chưa có lịch sử, giá trị mặc định là 0,5.

| Nhóm | Khoảng giá trị | Nhãn |
|---|---|---:|
| Low | Từ 0 đến dưới 1/3 | 0 |
| Medium | Từ 1/3 đến dưới 2/3 | 1 |
| High | Từ 2/3 đến 1 | 2 |

Trong môi trường mô phỏng, thống kê được cập nhật theo các phản hồi đã quan sát. Không sử dụng tỷ lệ xem của tương tác đang xét để tính nhãn Engagement của chính tương tác đó.

### 6.4. Joint Context

Hai nhãn được kết hợp thành sáu nhóm thông qua công thức:

```text
joint_context = 3 * time_context + engagement_context
```

| Time | Low | Medium | High |
|---|---:|---:|---:|
| Weekday | 0 | 1 | 2 |
| Weekend | 3 | 4 | 5 |

M0 không sử dụng ngữ cảnh; M1 sử dụng Time; M2 sử dụng Engagement; M3 và M4 sử dụng Joint Context. M4 bổ sung mục tiêu học có giám sát cho xếp hạng catalog. Popularity và ItemKNN + Popularity không trực tiếp sử dụng hai nhãn ngữ cảnh này.

## 7. Hướng dẫn sử dụng trên Kaggle

1. Giải nén `KION_10K_FullCatalog_Dataset.zip` (tên lưu trữ có thể có hậu tố phiên bản).
2. Tạo Kaggle Dataset từ thư mục đã giải nén, giữ nguyên sáu CSV trong `data/` và các tệp audit nếu cần đối chiếu.
3. Gắn bộ dữ liệu vào notebook nghiên cứu bằng **Add Input**. Các notebook sử dụng `interactions.csv`, `items.csv` và `user_split.csv` làm nguồn chính; tùy notebook có thêm yêu cầu về checkpoint và kết quả thực nghiệm trước.
4. Sử dụng đúng tập phân chia đã lưu. Không cần chạy lại notebook audit hoặc script lọc khi đã có các CSV.

Ví dụ đọc và kiểm tra dữ liệu (chỉnh `DATA_DIR` theo đường dẫn thực tế trên Kaggle):

```python
from pathlib import Path
import pandas as pd

DATA_DIR = Path('/kaggle/input/<dataset-slug>/KION_10kUsers_FullCatalog/data')
interactions = pd.read_csv(DATA_DIR / 'interactions.csv',
                           parse_dates=['last_watch_dt'])
items = pd.read_csv(DATA_DIR / 'items.csv')
split = pd.read_csv(DATA_DIR / 'user_split.csv')

assert len(interactions) == 219426
assert interactions['user_id'].nunique() == 10000
assert len(items) == 15963
assert split['user_id'].is_unique
assert set(split['user_id']) == set(interactions['user_id'])
assert not interactions.duplicated(['user_id', 'item_id']).any()
assert interactions['item_id'].isin(items['item_id']).all()
assert interactions['watched_pct'].between(0, 100).all()

interactions = interactions.merge(split, on='user_id', validate='many_to_one')
train = interactions[interactions['split'] == 'train'].copy()
test = interactions[interactions['split'] == 'test'].copy()
assert train['user_id'].nunique() == 7000 and len(train) == 153619
assert test['user_id'].nunique() == 3000 and len(test) == 65807
assert train['item_id'].nunique() == 7506
```

Các notebook 01–05 phụ trách xây dựng mô hình; Notebook `06_Evaluation_Visualization.ipynb` dùng dữ liệu này và kết quả đã lưu để đánh giá lại từ checkpoint và trực quan hóa. Xem README của thư mục Notebooks và Results để biết thêm yêu cầu thực thi cụ thể.

## 8. Tái tạo và xác minh bộ dữ liệu

### 8.1. Tái tạo từ nguồn KION

Chỉ cần thực hiện nếu muốn kiểm chứng lại quy trình lấy mẫu hoặc khôi phục các CSV từ dữ liệu gốc. Cần có `data_en.zip` hoặc thư mục CSV nguồn tương ứng. Script hỗ trợ NumPy và Pandas; báo cáo audit ghi nhận NumPy 2.3.5 và Pandas 2.2.3.

```bash
python filter_kion_10k_full.py --source /path/to/data_en.zip --output KION_10kUsers_FullCatalog --users 10000 --seed 42
```

Có thể sử dụng `KION_10kUsers_FullCatalog_Audit.ipynb`, thiết lập đường dẫn nguồn `KION_INPUT` nếu cần và chạy toàn bộ notebook. Bước này không yêu cầu GPU và không thực hiện huấn luyện ENCF hoặc DDPG. Seed phân chia được script xác định bằng seed lấy mẫu cộng 1 (43 trong cấu hình chính thức).

SHA-256 của nguồn `data_en.zip` theo báo cáo audit:

```text
fddc5b2215bfff49bcfa21e464441f1fc6dc30f8f4afe41d3f23bf3fc45f3542
```

### 8.2. Xác minh các CSV đã xuất

| Tệp trong `data/` | SHA-256 |
|---|---|
| `interactions.csv` | `aae3bef66c9d3aa567d2e0dfc15234771e559bfc4fb1fe58faceaa12c9fafdc4` |
| `items.csv` | `d81eb537b407d096da3df6f5e714a53c958bd6d1e8d3fc94afd0aa439911f7cd` |
| `selected_items.csv` | `1dec67b262e1de4aa7f78fd304b4ca8dba33c19d5acabfb49f0a8a3677f3ce52` |
| `selected_users.csv` | `44552eedf945f9d946a7f81fb7d65f50ac87abd2c4a2d0024a937349e88830b8` |
| `user_split.csv` | `2f08c806c1afbfed49e9f5dc8a255c663f69fd89acaeed95b971e14b163483db` |
| `users.csv` | `d3c0e1a78368ff790ae2f193e734026087d7b359f17c097102920b6768893b98` |

Ví dụ kiểm tra sau khi giải nén, chạy tại thư mục chứa `audit_results.json`:

```python
from pathlib import Path
import json
import hashlib

root = Path('.')
audit = json.loads((root / 'audit_results.json').read_text(encoding='utf-8'))
for filename, expected in audit['output_sha256'].items():
    actual = hashlib.sha256((root / 'data' / filename).read_bytes()).hexdigest()
    assert actual == expected, f'Checksum mismatch: {filename}'
print('All dataset checksums matched.')
```

Tại thời điểm lập README, cả sáu CSV trong ZIP được cung cấp đều khớp SHA-256 ghi trong audit; ZIP đọc được và không có lỗi CRC. Thống kê số dòng, số người dùng, số nội dung, phân chia train/test và miền tỷ lệ xem được kiểm tra trực tiếp trên các CSV đã xuất. Không thực hiện lại quá trình lọc từ nguồn KION gốc.

## 9. Phạm vi đánh giá và giới hạn

- Cohort được lựa chọn từ người dùng có ít nhất 10 nội dung tương tác, dựa trên toàn bộ lịch sử offline. Kết quả không đại diện cho toàn bộ người dùng KION, đặc biệt là người dùng có lịch sử rất ngắn hoặc chưa có tương tác.
- Dữ liệu tương tác thưa; nhiều nội dung có ít phản hồi train. Các nội dung không xuất hiện trong train chưa có biểu diễn cộng tác đã học; không được coi embedding ngẫu nhiên là embedding đã huấn luyện.
- Rating Proxy và Engagement là các đặc trưng suy ra từ tỷ lệ xem, không đồng nhất với điểm đánh giá sao, sở thích hoặc mức độ hài lòng thực tế.
- Dữ liệu chỉ có ngày xem cuối và tỷ lệ xem tổng hợp. Không suy diễn thứ tự chính xác trong cùng một ngày hoặc xem các dòng là phiên tương tác trực tuyến thực tế.
- Phân chia theo người dùng không bảo đảm mọi tương tác train xảy ra trước mọi tương tác test theo thời gian toàn cục. Việc xây dựng trạng thái và ngữ cảnh trong notebook phải chỉ sử dụng lịch sử quan sát phù hợp với giao thức đánh giá.
- `audit_results.json` ghi nhận 2.927 người dùng test đủ điều kiện theo quy tắc phiên của baseline. Trong thực nghiệm tổng hợp của dự án, Catalog-based sử dụng 2.904 người dùng đủ điều kiện với prefix 80%; đây là tập được xác định ở giai đoạn đánh giá mô hình, không phải phân chia bổ sung có sẵn trong ZIP.
- 1.063 tương tác test thuộc nội dung chưa xuất hiện trong train cần được ghi nhận khi mô tả độ phủ và giới hạn đánh giá. Không tuyên bố kết quả xếp hạng trên 7.506 nội dung là kết quả trên toàn bộ 15.963 nội dung metadata.

Bộ KION 10K là tập dữ liệu đã cố định để bảo đảm các mô hình trong đề tài được nghiên cứu trên cùng cohort và cùng phân chia Train/Test. Mọi thay đổi về lấy mẫu, làm sạch hoặc ánh xạ nội dung cần được ghi nhận thành một phiên bản thực nghiệm riêng; không tái sử dụng checkpoint cũ như thể dữ liệu không thay đổi.
