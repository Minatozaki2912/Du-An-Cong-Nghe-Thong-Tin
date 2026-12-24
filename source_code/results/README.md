# Kết quả thực nghiệm – Dự án gợi ý phim theo ngữ cảnh

**Đề tài:** Xây dựng mô hình gợi ý phim theo ngữ cảnh  
**Bộ dữ liệu:** KION 10K  
**Thư mục:** Results

## 1. Giới thiệu

Thư mục này lưu trữ kết quả thực nghiệm của sáu notebook thuộc dự án. Các tệp ZIP bao gồm tham số mô hình đã huấn luyện, nhật ký huấn luyện, kết quả đánh giá Top-K, thông tin cấu hình và các minh chứng phục vụ phân tích, đối chiếu và tái lập kết quả.

Năm mô hình nghiên cứu M0–M4 sử dụng kiến trúc ENCF kết hợp DDPG và Prioritized Experience Replay (PER). M4 bổ sung mục tiêu xếp hạng có giám sát bằng Cross-Entropy. Hai phương pháp tham chiếu truyền thống là Popularity và ItemKNN + Popularity.

## 2. Cấu trúc thư mục

```text
Results/
├── 01_M0_M1_Results.zip
├── 02_M2_Results.zip
├── 03_M3_Results.zip
├── 04_M4_Results.zip
├── 05_ItemKNN_Popularity_Results.zip
├── 06_Evaluation_Results.zip
└── README.md
```

| Tệp kết quả | Notebook tương ứng | Nội dung chính |
|---|---|---|
| `01_M0_M1_Results.zip` | `01_M0_M1_WithoutContext_Time.ipynb` | M0, M1, ENCF và các cấu hình khảo sát Time |
| `02_M2_Results.zip` | `02_M2_Engagement.ipynb` | M2, mô hình không ngữ cảnh và các cấu hình khảo sát Engagement |
| `03_M3_Results.zip` | `03_M3_JointContext.ipynb` | M3 và so sánh Joint CSZW/CSAW |
| `04_M4_Results.zip` | `04_M4_JointSupervisedCatalog.ipynb` | M4, validation, đánh giá Session-based, Catalog-based và Popularity |
| `05_ItemKNN_Popularity_Results.zip` | `05_ItemKNN_Popularity.ipynb` | Ma trận tương đồng, Popularity, lựa chọn tham số và đánh giá catalog |
| `06_Evaluation_Results.zip` | `06_Evaluation_Visualization.ipynb` | Đánh giá tổng hợp, kiểm định từ checkpoint, Bootstrap, bảng số liệu và biểu đồ |

## 3. Nội dung các gói kết quả

### 3.1. Notebook 01–03: Mô hình cơ sở và các mô hình ngữ cảnh

Các cấu hình nghiên cứu chính:

| Mô hình | Cấu hình | Checkpoint suy luận |
|---|---|---|
| M0 – Without Context | Mean Pooling + Rc + PER | `model_WithoutContext_PERc.pt` |
| M1 – Time Context | Time + CSAW + Rc + PER | `model_Time_CSAW_PERc.pt` |
| M2 – Engagement Context | Engagement + CSAW + Rc + PER | `model_Engagement_CSAW_PERc.pt` |
| M3 – Joint Context | Joint + CSAW + Rc + PER | `model_Joint_CSAW_PERc.pt` |

Các gói 01 và 02 còn lưu các cấu hình khảo sát CSZW, Random Replay và Binary Reward. Gói 03 lưu hai cấu hình Joint CSZW và Joint CSAW với Rating-based Reward. Các cấu hình khảo sát không thay thế mô hình nghiên cứu chính.

| Tệp hoặc nhóm tệp | Chức năng |
|---|---|
| `embeddings.pt` | Biểu diễn người dùng và nội dung từ ENCF |
| `encf_resume.pt` | Checkpoint hỗ trợ khôi phục huấn luyện ENCF |
| `encf_log.csv` | Nhật ký huấn luyện ENCF |
| `model_*.pt` | Checkpoint mô hình phục vụ suy luận |
| `progress_*.pt` | Checkpoint tiến độ huấn luyện |
| `training_*.csv` | Nhật ký huấn luyện theo cấu hình |
| `metrics_*.csv` | Chỉ số đánh giá tổng hợp theo cấu hình |
| `sessions_*.csv` | Kết quả đánh giá theo từng phiên/người dùng |
| `results.csv` | Bảng tổng hợp kết quả các cấu hình |
| `results_partial.csv` | Bảng kết quả trung gian trong quá trình thực thi |
| `episode_plan.csv`, `test_sessions.csv` | Kế hoạch episode và thông tin phiên kiểm thử |
| `user_split.csv`, `item_mapping.csv` | Phân chia người dùng và ánh xạ nội dung |
| `items_catalog.csv`, `full_items_catalog.csv`, `catalog_coverage.csv` | Danh mục và thống kê độ phủ |
| `manifest.json`, `encf_cache_manifest.json` | Thông tin xác thực dữ liệu và cấu hình |

Đối với đánh giá tổng hợp, M0 và M1 được lấy từ gói 01, M2 từ gói 02 và M3 từ gói 03.

### 3.2. Notebook 04: Joint Supervised Catalog (M4)

Gói kết quả lưu mô hình Joint–CSAW kết hợp DDPG, PER và Cross-Entropy (hệ số 10), với ngân sách 1.000 episode. Biểu diễn ENCF được giữ cố định trong quá trình học chính sách.

| Tệp hoặc nhóm tệp | Chức năng |
|---|---|
| `model_joint_supervised_1000.pt` | Checkpoint cuối dùng cho thực nghiệm chính thức |
| `model_joint_supervised_250.pt`, `model_joint_supervised_500.pt`, `model_joint_supervised_750.pt` | Checkpoint trung gian |
| `progress.pt` | Checkpoint khôi phục huấn luyện |
| `training.csv` | Nhật ký TD Loss, Actor Q Loss và Cross-Entropy |
| `validation_users.csv`, `validation_history.csv` | Tập người dùng và kết quả validation của policy |
| `validation_sessions_*.csv`, `validation_catalog_*.csv` | Kết quả validation tại các mốc episode |
| `test_sessions.csv` | Kết quả Session-based của M4 |
| `test_catalog.csv` | Kết quả Catalog-based của M4 |
| `popularity_catalog.csv` | Kết quả phương pháp Popularity |
| `metrics.json` | Chỉ số đánh giá tổng hợp |
| `recommendations_demo.csv` | Danh sách gợi ý minh họa |
| `catalog_supervised_recommender.py` | Mã nguồn thành phần suy luận |
| `training_source.py` | Bản lưu mã nguồn thực nghiệm |
| `run_record.json`, `method_spec.json`, `manifest.json`, `checksums.json` | Cấu hình, thông tin lần chạy và kiểm tra tính toàn vẹn |

Checkpoint tại episode 1.000 được sử dụng để đánh giá, không lựa chọn lại theo kết quả test.

### 3.3. Notebook 05: ItemKNN + Popularity

Phương pháp lọc cộng tác dựa trên mục sử dụng Cosine Similarity, Shrinkage bằng 20 và tối đa 200 mục lân cận. Trọng số Popularity là 0,2 và kích thước tập ứng viên M = 500, được lựa chọn trên validation.

| Tệp | Chức năng |
|---|---|
| `itemknn_similarity.npz` | Ma trận độ tương đồng thưa |
| `popularity.npy` | Thống kê số lượt tương tác tích cực |
| `item_mapping.csv` | Ánh xạ định danh nội dung |
| `episode_plan.csv`, `validation_users.csv` | Thông tin xác định tập validation |
| `retrieval_validation.csv` | Kết quả khảo sát tham số |
| `retrieval_selection.json` | Cấu hình được lựa chọn |
| `test_ItemKNN_all_3000.csv` | Kết quả trên toàn bộ 3.000 người dùng test |
| `test_ItemKNN.csv` | Kết quả trên 2.904 người dùng chung với M4 |
| `report_metrics.csv` | Chỉ số tổng hợp tại K = 5, 10, 20 |
| `demo_user459.csv` | Minh họa Top-10 |
| `run_manifest.json` | Thông tin dữ liệu, cấu hình và đối chiếu |

ItemKNN không yêu cầu embedding ENCF hoặc huấn luyện DDPG. Ma trận tương đồng và Popularity của cấu hình kết hợp được xây dựng trên 6.488 người dùng train, sau khi loại 512 người dùng validation.

### 3.4. Notebook 06: Đánh giá và trực quan hóa tổng hợp

Gói kết quả 06 được sinh từ quá trình suy luận lại bằng checkpoint và các thành phần mô hình đã lưu. Notebook không huấn luyện lại các mô hình.

| Tệp hoặc thư mục | Chức năng |
|---|---|
| `session_M0.csv` đến `session_M4.csv` | Kết quả Session-based theo người dùng |
| `catalog_M0.csv` đến `catalog_M4.csv` | Kết quả Catalog-based theo người dùng |
| `catalog_Popularity.csv`, `catalog_ItemKNN_Popularity.csv` | Kết quả hai phương pháp truyền thống |
| `session_summary.csv`, `catalog_summary.csv` | Bảng tổng hợp chính tại K = 5, 10, 20 |
| `paired_ndcg10.csv` | Chênh lệch NDCG@10 và khoảng tin cậy Bootstrap |
| `reproduction_audit.csv`, `audit_*.csv` | Kết quả kiểm định và đối chiếu chi tiết |
| `checkpoint_provenance.csv` | Nguồn gốc và thông tin xác thực checkpoint |
| `run_manifest.json` | Thông tin lần chạy, cấu hình, dữ liệu và kiểm định |
| `figure_index.csv` | Danh mục hình và nguồn số liệu |
| `figures/` | 43 hình, mỗi hình có PNG và SVG |
| `tables/` | 16 bảng phân tích bổ sung |
| `README.txt` | Ghi chú về kết quả của notebook |

Thư mục `figures/` bao gồm biểu đồ dữ liệu, ngữ cảnh, sơ đồ phương pháp, log huấn luyện, kết quả Top-K, khảo sát cấu hình, phân tích thống kê và minh họa gợi ý. Các hình PNG phù hợp khi chèn vào báo cáo, poster và PowerPoint; SVG phù hợp khi cần phóng to mà không giảm chất lượng.

## 4. Phạm vi đánh giá

| Thành phần | Session-based | Catalog-based |
|---|---|---|
| Mô hình | M0–M4 | M0–M4, Popularity, ItemKNN + Popularity |
| Người dùng đủ điều kiện | 2.927 | 2.904 |
| Tập ứng viên | Các tương tác còn lại trong phiên có embedding | Danh mục 7.506 mục thuộc train, loại các mục đã quan sát |
| Phương pháp | Xếp hạng tuần tự, cập nhật trạng thái | Xếp hạng một lần từ prefix 80%; suffix 20% dùng để đánh giá |
| Chỉ số | Precision, Recall, MAP, NDCG | Precision, Recall, NDCG, HitRate |
| K | 5, 10, 20 | 5, 10, 20 |

Dữ liệu chung gồm 10.000 người dùng, 219.426 tương tác, 7.000 người dùng train và 3.000 người dùng test. Danh mục gốc có 15.963 nội dung; phạm vi xếp hạng chính giới hạn ở 7.506 nội dung xuất hiện trong train.

## 5. Kết quả thực nghiệm tổng hợp tại K = 10

| Mô hình | Session MAP@10 | Session NDCG@10 | Catalog NDCG@10 |
|---|---:|---:|---:|
| M0 – Without Context | 0.408485 | 0.606072 | 0.007290 |
| M1 – Time | 0.442801 | 0.640513 | 0.010929 |
| M2 – Engagement | 0.409705 | 0.608981 | 0.005412 |
| M3 – Joint | 0.429229 | 0.630058 | 0.008323 |
| M4 – Joint Supervised Catalog | **0.467913** | **0.664076** | 0.112192 |
| Popularity | — | — | 0.101660 |
| ItemKNN + Popularity | — | — | **0.129754** |

Dấu — biểu thị giao thức không được thực hiện cho phương pháp tương ứng. Số liệu được làm tròn đến sáu chữ số thập phân. Bảng tổng hợp đầy đủ nằm trong `session_summary.csv` và `catalog_summary.csv`.

M4 đạt kết quả tốt nhất trong năm mô hình nghiên cứu theo cả hai giao thức. Trên catalog, M4 đạt NDCG@10 cao gấp khoảng 13,48 lần M3 và cao hơn Popularity khoảng 10,36%, nhưng chưa vượt ItemKNN + Popularity.

Kiểm định trong Notebook 06 cho thấy tám thực nghiệm có kết quả tham chiếu đạt tỷ lệ trùng khớp thứ tự xếp hạng 100%. Bốn kết quả catalog M0–M3 là kết quả suy luận mở rộng. Phân tích Paired Bootstrap sử dụng 3.000 lần lấy mẫu theo người dùng; khoảng tin cậy 95% chưa hiệu chỉnh cho nhiều phép so sánh.

## 6. Hướng dẫn sử dụng

### Xem kết quả và minh chứng

1. Giải nén `06_Evaluation_Results.zip` vào thư mục riêng.
2. Mở `session_summary.csv`, `catalog_summary.csv` để xem bảng kết quả chính; mở `paired_ndcg10.csv` và `reproduction_audit.csv` để xem phân tích thống kê và kiểm định.
3. Tra cứu `figure_index.csv` để xác định hình phù hợp và nguồn dữ liệu của từng hình.
4. Khi cần kiểm tra log huấn luyện hoặc cấu hình khảo sát, mở gói 01–05 tương ứng.

### Đánh giá lại trên Kaggle

Chuẩn bị bộ dữ liệu `KION_10K_FullCatalog_Dataset` và năm gói kết quả 01–05. Giải nén mỗi gói vào thư mục riêng hoặc sử dụng định dạng đầu vào được hỗ trợ bởi Notebook 06. Gắn đầy đủ sáu nguồn vào Kaggle và thực thi `06_Evaluation_Visualization.ipynb` theo hướng dẫn trong notebook.

Không cần sử dụng gói 06 cũ làm input và không cần huấn luyện lại mô hình. Notebook 06 mặc định chạy trên CPU. Tệp ZIP được xuất theo tên `KION_Integrated_Evaluation.zip` trong mã nguồn hiện tại; có thể lưu dưới tên quy ước `06_Evaluation_Results.zip` mà không thay đổi nội dung.

**Lưu ý:** Không giải nén chồng các gói 01–05 vào cùng một thư mục vì nhiều tệp có tên giống nhau nhưng thuộc các thực nghiệm khác nhau. Chỉ nạp checkpoint `.pt` từ nguồn thực nghiệm đáng tin cậy. Không chỉnh sửa các tệp gốc nếu cần kiểm tra tính toàn vẹn hoặc tái lập kết quả.

## 7. Phạm vi diễn giải kết quả

- Các giá trị Session-based và Catalog-based không được so sánh trực tiếp do khác biệt về phạm vi ứng viên và cơ chế đánh giá.
- M0 và các mô hình ngữ cảnh khác nhau cả về biểu diễn trạng thái; mức cải thiện không thể quy hoàn toàn cho riêng context.
- M4 có thêm mục tiêu Cross-Entropy và độ phủ người dùng huấn luyện lớn hơn M3; chưa tách biệt được tác động của từng thành phần.
- Kiểm định từ checkpoint xác nhận khả năng tái lập suy luận và đánh giá, không phải khả năng tái lập toàn bộ quá trình huấn luyện từ đầu.
- Bootstrap phản ánh biến thiên theo người dùng trên các mô hình đã huấn luyện, không thay thế thực nghiệm đa seed.
- Gói 06 bổ sung kết quả catalog của M0–M3 và phân tích thống kê. Các kết quả tham chiếu trong báo cáo ban đầu được giữ nguyên; kết quả mở rộng phục vụ phân tích và bảo vệ đề tài.

---

Thư mục Results được sử dụng cùng thư mục Notebooks, bộ dữ liệu KION 10K và báo cáo dự án. Giữ nguyên tên và nội dung các gói kết quả để thuận tiện đối chiếu giữa các thành phần của hồ sơ nghiên cứu.
