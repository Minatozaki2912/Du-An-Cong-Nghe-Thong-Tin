# Xây dựng mô hình gợi ý phim theo ngữ cảnh

**Dự án Công nghệ thông tin — ĐA006**  
**Bộ dữ liệu:** KION 10K  
**Môi trường thực nghiệm:** Python, Jupyter Notebook và Kaggle

## 1. Giới thiệu

Dự án nghiên cứu phương pháp gợi ý phim cá nhân hóa dựa trên lịch sử tương tác và thông tin ngữ cảnh của người dùng. Kiến trúc nghiên cứu kết hợp Explicit Neural Collaborative Filtering (ENCF), biểu diễn trạng thái theo ngữ cảnh, Deep Deterministic Policy Gradient (DDPG) và Prioritized Experience Replay (PER).

Hai yếu tố ngữ cảnh được khảo sát là thời gian (Time Context) và mức độ tương tác (Engagement Context). Bên cạnh các mô hình sử dụng từng ngữ cảnh riêng lẻ và ngữ cảnh kết hợp, dự án xây dựng mô hình Joint Supervised Catalog (M4), bổ sung mục tiêu xếp hạng có giám sát bằng Cross-Entropy. Popularity và ItemKNN + Popularity được sử dụng làm các phương pháp đối chứng truyền thống.

## 2. Cấu trúc thư mục notebook

```text
Notebooks/
├── 01_M0_M1_WithoutContext_Time.ipynb
├── 02_M2_Engagement.ipynb
├── 03_M3_JointContext.ipynb
├── 04_M4_JointSupervisedCatalog.ipynb
├── 05_ItemKNN_Popularity.ipynb
├── 06_Evaluation_Visualization.ipynb
└── README.md
```

Các tên trên là tên chuẩn đề xuất. Có thể loại bỏ hậu tố phiên bản do quá trình tải xuống, chẳng hạn `(6)`, `(5)` hoặc `(1)`, mà không cần thay đổi nội dung notebook.

| Notebook | Nội dung thực nghiệm | Kết quả chính |
|---|---|---|
| 01 — M0, M1 | Học embedding ENCF; xây dựng mô hình không ngữ cảnh và ngữ cảnh thời gian; khảo sát CSZW, CSAW, reward và replay | Checkpoint ENCF, checkpoint chính sách, kết quả theo phiên |
| 02 — M2 | Khảo sát Engagement Context và các phương pháp biểu diễn trạng thái | Checkpoint M2, kết quả theo phiên |
| 03 — M3 | Kết hợp Time và Engagement thành Joint Context; so sánh CSZW và CSAW | Checkpoint M3, kết quả theo phiên |
| 04 — M4 | Kết hợp Joint–CSAW, DDPG, PER và Cross-Entropy; tái sử dụng embedding ENCF | Checkpoint M4, kết quả theo phiên và catalog, Popularity, minh họa Top-K |
| 05 — ItemKNN + Popularity | Xây dựng ma trận tương đồng, lựa chọn tham số trên validation và đánh giá catalog | Ma trận ItemKNN, thống kê Popularity, kết quả catalog |
| 06 — Evaluation & Visualization | Khôi phục checkpoint, đánh giá tổng hợp, kiểm định khả năng tái lập và trực quan hóa | Kết quả của cả bảy phương pháp, Bootstrap, bảng và biểu đồ minh chứng |

## 3. Dữ liệu thực nghiệm

Dự án sử dụng tập dữ liệu KION 10K đã được chuẩn bị và cố định trước quá trình huấn luyện.

| Thành phần | Số lượng |
|---|---:|
| Tổng số người dùng | 10.000 |
| Tổng số tương tác | 219.426 |
| Người dùng huấn luyện | 7.000 |
| Người dùng kiểm thử | 3.000 |
| Tương tác huấn luyện | 153.619 |
| Tương tác kiểm thử | 65.807 |
| Nội dung trong danh mục gốc | 15.963 |
| Nội dung có tương tác trong cohort | 8.406 |
| Nội dung xuất hiện trong tập train | 7.506 |

Các tệp dữ liệu bắt buộc:

- `interactions.csv`: lịch sử tương tác người dùng – nội dung, bao gồm tỷ lệ xem và ngày xem.
- `items.csv`: danh mục và thông tin mô tả nội dung.
- `user_split.csv`: phân chia người dùng thành tập huấn luyện và kiểm thử.

Dữ liệu được cung cấp trong `KION_10K_FullCatalog_Dataset.zip` hoặc thư mục đã giải nén tương ứng. Nên giữ nguyên ba tệp trên, thứ tự bản ghi, ánh xạ định danh và thông tin phân chia; không lấy mẫu lại hoặc tạo split mới khi tái lập kết quả.

Do KION không cung cấp rating tường minh, Rating Proxy được xây dựng bằng `clip(ceil(watched_pct / 20), 1, 5)`. Tương tác có Rating Proxy lớn hơn 3 được xác định là phù hợp khi đánh giá. Ngưỡng từ 3 trở lên được sử dụng để xây dựng trạng thái khởi tạo.

## 4. Các mô hình và ngữ cảnh nghiên cứu

| Mã | Mô hình | Phương pháp chính |
|---|---|---|
| M0 | Without Context | Mean Pooling + DDPG + PER |
| M1 | Time Context | Time–CSAW + DDPG + PER |
| M2 | Engagement Context | Engagement–CSAW + DDPG + PER |
| M3 | Joint Context | Joint–CSAW + DDPG + PER |
| M4 | Joint Supervised Catalog | Joint–CSAW + DDPG + PER + Cross-Entropy |
| — | Popularity | Xếp hạng theo số tương tác tích cực trong train |
| — | ItemKNN + Popularity | Cosine Similarity, Shrinkage và điểm phổ biến |

- **Time Context:** ngày thường (0) và cuối tuần (1), xác định từ `last_watch_dt`.
- **Engagement Context:** trung bình tỷ lệ xem đã chuẩn hóa của các phản hồi quan sát trước tương tác đang xét; mặc định 0,5 khi chưa có lịch sử. Phân nhóm Low (0), Medium (1), High (2) tại các ngưỡng 1/3 và 2/3.
- **Joint Context:** mã hóa tổ hợp `joint = 3 * time + engagement`, tạo sáu nhóm ngữ cảnh.

Ngữ cảnh được tích hợp vào State Encoder, không trực tiếp vào hàm mất mát ENCF. Các mô hình M0–M3 sử dụng 1.000 episode học tăng cường; M4 giữ ngân sách 1.000 episode và bổ sung mục tiêu Cross-Entropy với hệ số 10. Biểu diễn ENCF có 100 chiều và được giữ cố định khi học chính sách. ItemKNN sử dụng tối đa 200 láng giềng, Shrinkage bằng 20, trọng số Popularity bằng 0,2 và kích thước tập ứng viên bằng 500 theo cấu hình được chọn trên validation.

## 5. Hướng dẫn sử dụng trên Kaggle

### 5.1. Môi trường

Các notebook sử dụng Python 3 và những thư viện chính: `numpy`, `pandas`, `torch`, `scipy`, `matplotlib`, `tqdm` và `IPython`.

- Notebook 01–04: khuyến nghị GPU cho huấn luyện; duy trì cùng cấu hình và backend khi cần đối chiếu kết quả.
- Notebook 05–06: có thể chạy bằng CPU; Notebook 06 mặc định sử dụng CPU.
- Không cần truy cập Internet nếu các thư viện và nguồn dữ liệu đầu vào đã có sẵn.

### 5.2. Xem kết quả đã lưu

Mở trực tiếp các notebook để đọc Markdown, mã nguồn, bảng kết quả, nhật ký và biểu đồ đã lưu. Không cần thực thi lại nếu chỉ cần xem minh chứng thực nghiệm.

### 5.3. Đánh giá lại và tạo bộ minh chứng mới

Sử dụng Notebook 06 nếu đã có đầy đủ kết quả huấn luyện của Notebook 01–05. Không cần huấn luyện lại các mô hình.

1. Import `06_Evaluation_Visualization.ipynb` lên Kaggle.
2. Gắn bộ `KION_Integrated_Input.zip` đã giải nén hoặc bộ dữ liệu và các kết quả gốc đầy đủ dưới đây.
3. Giữ mặc định `DEVICE='cpu'`, `TOPK=(5,10,20)` và `BOOTSTRAPS=3000`.
4. Chọn **Run All**. Notebook tự nhận diện các nguồn trong `/kaggle/input`. Nếu tồn tại nhiều bản dữ liệu trùng nhau, chỉ định đường dẫn tương ứng trong `SOURCE_OVERRIDES`.
5. Tải file ZIP kết quả từ `/kaggle/working`.

Cấu trúc input đề xuất cho Notebook 06:

```text
KION_Integrated_Input/
├── KION_10K_FullCatalog_Dataset/
├── 01_M0_M1_Results/
├── 02_M2_Results/
├── 03_M3_Results/
├── 04_M4_Results/
└── 05_ItemKNN_Popularity_Results/
```

Các thư mục kết quả cần chứa checkpoint chính thức, manifest, log huấn luyện, kết quả đánh giá chi tiết và các tệp khảo sát liên quan. Những tệp đặc biệt quan trọng gồm:

| Nguồn | Tệp mô hình bắt buộc |
|---|---|
| 01 | `model_WithoutContext_PERc.pt`, `model_Time_CSAW_PERc.pt` |
| 02 | `model_Engagement_CSAW_PERc.pt` |
| 03 | `model_Joint_CSAW_PERc.pt` |
| 04 | `model_joint_supervised_1000.pt` |
| 05 | `itemknn_similarity.npz`, `popularity.npy` |

Bộ input chỉ chứa CSV hoặc biểu đồ là không đủ để suy luận lại. Chỉ sử dụng checkpoint và tệp kết quả từ nguồn đáng tin cậy của dự án. Lưu lại kết quả cần thiết trước khi chạy lại Notebook 06, vì notebook tạo lại thư mục đầu ra chuyên dụng.

### 5.4. Huấn luyện lại từ đầu (khi cần thiết)

| Thứ tự | Notebook | Dữ liệu đầu vào |
|---:|---|---|
| 1 | 01 | KION 10K đã cố định |
| 2 | 02 | KION 10K; khuyến nghị dùng embedding/cache ENCF tương thích từ 01 |
| 3 | 03 | KION 10K; khuyến nghị dùng embedding/cache ENCF tương thích từ 01 hoặc 02 |
| 4 | 04 | KION 10K và embedding ENCF đã hoàn thành 200 epoch cùng manifest tương thích |
| 5 | 05 | KION 10K; không cần checkpoint ENCF hoặc DDPG |
| 6 | 06 | KION 10K và đầy đủ kết quả của 01–05 |

Notebook 01–03 có thể sử dụng `KION_INPUT` để chỉ định dữ liệu và `KION_ENCF_FROM` để tái sử dụng cache ENCF tương thích. Chỉ sử dụng `KION_RESUME_FROM` khi cần tiếp tục đúng lần huấn luyện tương ứng. Không bật `KION_DEBUG` khi lấy kết quả chính thức.

Notebook 04 hỗ trợ chỉ định `DATA_INPUT` và `ENCF_INPUT` trong cell đầu. M4 kế thừa embedding ENCF, không khởi tạo từ checkpoint chính sách M3. Cần sử dụng bộ kết quả ENCF đầy đủ của Notebook 01–03 cho bước này; bộ `KION_Integrated_Input.zip` rút gọn dành cho đánh giá tổng hợp không thay thế bộ input huấn luyện M4.

Notebook 05 có thể chạy độc lập với Notebook 01–04; nếu cần, chỉ định `DATA_PATH` trong cell cấu hình.

## 6. Giao thức đánh giá

| Tiêu chí | Session-based | Catalog-based |
|---|---|---|
| Mô hình | M0–M4 | M0–M4, Popularity, ItemKNN + Popularity |
| Người dùng đủ điều kiện | 2.927 | 2.904 |
| Lịch sử đầu vào | Prefix khởi tạo phiên hợp lệ | 80% tương tác đầu của từng người dùng |
| Không gian ứng viên | Các tương tác còn lại trong phiên có embedding | 7.506 nội dung train-known trước khi loại nội dung đã xem |
| Quy trình | Lựa chọn tuần tự, quan sát phản hồi và cập nhật trạng thái | Xếp hạng một lần; 20% tương tác cuối dùng để đánh giá |
| Chỉ số | Precision, Recall, MAP, NDCG | Precision, Recall, NDCG, HitRate |
| Top-K | 5, 10, 20 | 5, 10, 20 |

Người dùng đủ điều kiện nhưng không có nội dung phù hợp vẫn được giữ trong quá trình tổng hợp. Các kết quả giữa hai giao thức không được so sánh trực tiếp do khác biệt về không gian ứng viên và cơ chế đánh giá.

## 7. Kết quả thực nghiệm tổng hợp

Kết quả dưới đây được trích từ output đã lưu trong Notebook 06, tại K = 10.

| Mô hình | Session MAP@10 | Session NDCG@10 | Catalog NDCG@10 |
|---|---:|---:|---:|
| M0 | 0,408485 | 0,606072 | 0,007290 |
| M1 | 0,442801 | 0,640513 | 0,010929 |
| M2 | 0,409705 | 0,608981 | 0,005412 |
| M3 | 0,429229 | 0,630058 | 0,008323 |
| M4 | **0,467913** | **0,664076** | 0,112192 |
| Popularity | — | — | 0,101660 |
| ItemKNN + Popularity | — | — | **0,129754** |

M4 đạt kết quả tốt nhất trong năm mô hình học tăng cường, cải thiện MAP@10 và NDCG@10 theo phiên lần lượt 14,55% và 9,57% so với M0. Trên catalog, NDCG@10 của M4 cao gấp 13,48 lần M3 và cao hơn Popularity 10,36%, nhưng chưa vượt ItemKNN + Popularity.

Notebook 06 đối chiếu thành công tám thực nghiệm có kết quả tham chiếu, với thứ tự xếp hạng trùng khớp 100% trên các người dùng tương ứng. Bốn kết quả catalog M0–M3 được tính bổ sung từ checkpoint. Đây là đánh giá mở rộng, không thay thế các số liệu trong báo cáo ban đầu.

## 8. Quản lý kết quả thực nghiệm

Tên các file ZIP lưu trữ được quy ước như sau (có thể đổi tên file ZIP sau khi tải xuống mà không thay đổi nội dung):

| Notebook | Tên file ZIP chuẩn |
|---|---|
| 01 | `01_M0_M1_Results.zip` |
| 02 | `02_M2_Results.zip` |
| 03 | `03_M3_Results.zip` |
| 04 | `04_M4_Results.zip` |
| 05 | `05_ItemKNN_Popularity_Results.zip` |
| 06 | `06_Evaluation_Results.zip` |

Trong mã nguồn hiện tại, Notebook 01–03 xuất ZIP theo tên thư mục ngữ cảnh và fingerprint, Notebook 04 xuất `KION_Joint_Supervised_My_Run.zip`, Notebook 05 xuất `ItemKNN_Popularity_Clean.zip`, còn Notebook 06 xuất `/kaggle/working/KION_Integrated_Evaluation.zip`. Các tên chuẩn ở bảng trên là quy ước lưu trữ, không phải tên xuất tự động hiện tại.

Các thành phần quan trọng trong kết quả Notebook 06:

| Tệp/thư mục | Nội dung |
|---|---|
| `session_summary.csv`, `catalog_summary.csv` | Bảng tổng hợp chỉ số tại K = 5, 10, 20 |
| `session_*.csv`, `catalog_*.csv` | Kết quả chi tiết theo người dùng |
| `paired_ndcg10.csv` | So sánh ghép cặp và khoảng tin cậy Bootstrap 95% |
| `reproduction_audit.csv` | Kiểm định khả năng tái lập kết quả |
| `checkpoint_provenance.csv` | Nguồn gốc checkpoint |
| `run_manifest.json` | Thông tin cấu hình, dữ liệu và môi trường thực thi |
| `figure_index.csv` | Danh mục hình và nguồn số liệu |
| `figures/` | 43 biểu đồ và sơ đồ, mỗi hình có PNG và SVG |
| `tables/` | 16 bảng phân tích bổ sung |

Các biểu đồ quá trình huấn luyện sử dụng log gốc; thống kê dữ liệu và kết quả đánh giá chính được tính lại trong Notebook 06. Bootstrap sử dụng 3.000 lần lấy mẫu lại theo người dùng.

## 9. Phạm vi và giới hạn nghiên cứu

- Rating Proxy phản ánh tín hiệu phản hồi ngầm từ tỷ lệ xem, không phải điểm đánh giá tường minh của người dùng.
- Sự khác biệt M0 và M1–M3 bao gồm cả ngữ cảnh và phương pháp biểu diễn trạng thái. M4 còn có dữ liệu học có giám sát và tổng khối lượng huấn luyện khác M3; không quy toàn bộ mức cải thiện cho riêng ngữ cảnh hoặc Cross-Entropy.
- Ngữ cảnh tham chiếu là nhãn của phần tử cuối trong trạng thái, chưa phải ngữ cảnh độc lập tại thời điểm yêu cầu gợi ý.
- Các mô hình xếp hạng trên danh mục 7.506 nội dung thuộc train, chưa bao phủ toàn bộ 15.963 nội dung gốc.
- Khoảng tin cậy Bootstrap phản ánh biến thiên theo người dùng trên các mô hình đã huấn luyện, chưa hiệu chỉnh đa so sánh và không thay thế thực nghiệm nhiều seed.
- Kiểm định trong Notebook 06 xác nhận khả năng tái lập suy luận từ checkpoint, không phải tái lập toàn bộ quá trình huấn luyện từ đầu.

## 10. Tài liệu tham khảo

Bukhari, Maqsood & Adil (2025). *An actor-critic based recommender system with context-aware user modeling*. Artificial Intelligence Review, 58, Article 138. DOI: [10.1007/s10462-025-11134-9](https://doi.org/10.1007/s10462-025-11134-9).

Thông tin phương pháp, cấu hình chi tiết và kết quả nghiên cứu được trình bày trong báo cáo dự án và các notebook tương ứng. README đóng vai trò hướng dẫn sử dụng và tổ chức mã nguồn thực nghiệm.
