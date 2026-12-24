
# XÂY DỰNG MÔ HÌNH GỢI Ý PHIM THEO NGỮ CẢNH

**Context-Aware Movie Recommendation System**

## 1. Giới thiệu

Dự án nghiên cứu và xây dựng mô hình gợi ý phim cá nhân hóa dựa trên thông tin ngữ cảnh của người dùng, sử dụng bộ dữ liệu KION và kiến trúc kết hợp Explicit Neural Collaborative Filtering (ENCF), Deep Deterministic Policy Gradient (DDPG) và Prioritized Experience Replay (PER).

Hai yếu tố ngữ cảnh được nghiên cứu bao gồm:

- **Time Context:** Ngữ cảnh thời gian.
- **Engagement Context:** Ngữ cảnh mức độ tương tác.

Bên cạnh việc khảo sát từng yếu tố ngữ cảnh độc lập và kết hợp, dự án phát triển mô hình Joint Supervised Catalog nhằm cải thiện chất lượng xếp hạng nội dung thông qua việc bổ sung mục tiêu học có giám sát sử dụng hàm mất mát Cross-Entropy.

Các phương pháp Popularity và ItemKNN kết hợp Popularity được sử dụng làm mô hình tham chiếu trong quá trình đánh giá thực nghiệm.

Dự án bao gồm toàn bộ quy trình chuẩn bị dữ liệu, xây dựng và huấn luyện mô hình, đánh giá thực nghiệm, trực quan hóa kết quả và phát triển ứng dụng web minh họa hệ thống gợi ý phim.

## 2. Cấu trúc thư mục

```text
source_code/
├── dataset/
│   ├── KION_10K_FullCatalog_Dataset.zip
│   └── README.md
│
├── notebooks/
│   ├── 01_M0_M1_WithoutContext_Time.ipynb
│   ├── 02_M2_Engagement.ipynb
│   ├── 03_M3_JointContext.ipynb
│   ├── 04_M4_JointSupervisedCatalog.ipynb
│   ├── 05_ItemKNN_Popularity.ipynb
│   ├── 06_Evaluation_Visualization.ipynb
│   └── README.md
│
├── results/
│   ├── 01_M0_M1_Results.zip
│   ├── 02_M2_Results.zip
│   ├── 03_M3_Results.zip
│   ├── 04_M4_Results.zip
│   ├── 05_ItemKNN_Popularity_Results.zip
│   ├── 06_Evaluation_Results.zip
│   └── README.md
│
├── source_web/
│   ├── backend/
│   ├── data/
│   ├── frontend/
│   ├── models/
│   ├── .gitignore
│   ├── app.py
│   ├── requirements.txt
│   └── README.md
│
└── README.md
```

### 2.1. Thư mục dataset

Lưu trữ bộ dữ liệu KION 10K đã được tiền xử lý, bao gồm dữ liệu tương tác, thông tin người dùng, danh mục nội dung, thông tin phân chia Train/Test, mã nguồn xây dựng dữ liệu và các kết quả kiểm định tính toàn vẹn.

Tài liệu chi tiết: [dataset/README.md](dataset/README.md).

### 2.2. Thư mục notebooks

Lưu trữ sáu notebook phục vụ quá trình xây dựng, huấn luyện, đánh giá, kiểm định và trực quan hóa các mô hình nghiên cứu.

Các notebook được đánh số theo trình tự thực nghiệm, từ mô hình cơ sở không sử dụng ngữ cảnh đến mô hình cải tiến và đánh giá tổng hợp.

Tài liệu chi tiết: [notebooks/README.md](notebooks/README.md).

### 2.3. Thư mục results

Lưu trữ các kết quả thực nghiệm tương ứng với từng notebook, bao gồm:

- Checkpoint mô hình đã huấn luyện.
- Vector embedding người dùng và nội dung.
- Nhật ký huấn luyện.
- Cấu hình và thông tin xác thực thực nghiệm.
- Kết quả đánh giá chi tiết theo người dùng.
- Bảng tổng hợp các chỉ số đánh giá.
- Biểu đồ và sơ đồ nghiên cứu.
- Kết quả phân tích thống kê.

Tài liệu chi tiết: [results/README.md](results/README.md).

### 2.4. Thư mục source_web

Lưu trữ mã nguồn ứng dụng web minh họa hệ thống gợi ý phim, bao gồm các thành phần backend, frontend, dữ liệu, mô hình và cấu hình môi trường thực thi.

Ứng dụng web là thành phần minh họa khả năng ứng dụng của phương pháp nghiên cứu.

Tài liệu chi tiết: [source_web/README.md](source_web/README.md).

## 3. Bộ dữ liệu thực nghiệm

Dự án sử dụng tập dữ liệu được xây dựng từ bộ dữ liệu KION, với 10.000 người dùng được lựa chọn từ nhóm có ít nhất 10 tương tác hợp lệ.

| Thành phần | Số lượng |
|---|---:|
| Người dùng | 10.000 |
| Tương tác | 219.426 |
| Nội dung trong danh mục gốc | 15.963 |
| Nội dung có tương tác | 8.406 |
| Nội dung xuất hiện trong tập train | 7.506 |
| Người dùng huấn luyện | 7.000 |
| Người dùng kiểm thử | 3.000 |
| Tương tác huấn luyện | 153.619 |
| Tương tác kiểm thử | 65.807 |

Tập dữ liệu được phân chia theo người dùng với tỷ lệ 70% huấn luyện và 30% kiểm thử.

Do KION không cung cấp điểm đánh giá tường minh, tỷ lệ xem được chuyển đổi thành Rating Proxy trong khoảng từ 1 đến 5.

Danh mục gốc gồm 15.963 nội dung được giữ nguyên trong metadata. Phạm vi xếp hạng chính gồm 7.506 nội dung xuất hiện trong tập huấn luyện.

Tập dữ liệu, phân chia người dùng và ánh xạ định danh được duy trì thống nhất giữa các mô hình nghiên cứu.

## 4. Các yếu tố ngữ cảnh

### 4.1. Time Context

Ngữ cảnh thời gian được xác định từ ngày tương tác của người dùng và được phân thành hai nhóm:

| Nhóm ngữ cảnh | Nhãn |
|---|---:|
| Weekday | 0 |
| Weekend | 1 |

### 4.2. Engagement Context

Ngữ cảnh mức độ tương tác được xác định từ tỷ lệ xem trung bình của các phản hồi đã quan sát trước tương tác đang xét.

| Nhóm ngữ cảnh | Điều kiện | Nhãn |
|---|---|---:|
| Low Engagement | Từ 0 đến dưới 1/3 | 0 |
| Medium Engagement | Từ 1/3 đến dưới 2/3 | 1 |
| High Engagement | Từ 2/3 đến 1 | 2 |

Đối với tương tác đầu tiên chưa có lịch sử quan sát, giá trị mặc định được xác định bằng 0,5.

### 4.3. Joint Context

Time Context và Engagement Context được kết hợp thông qua công thức mã hóa:

$$
c_{joint} = 3c_{time} + c_{engagement}
$$

Phương pháp tạo ra sáu nhóm ngữ cảnh kết hợp, được sử dụng trong quá trình biểu diễn trạng thái người dùng của M3 và M4.

## 5. Các mô hình nghiên cứu

| Mô hình | Phương pháp | Ngữ cảnh | State Encoder |
|---|---|---|---|
| M0 | Without Context | Không | Mean Pooling |
| M1 | Time Context | Time | CSAW |
| M2 | Engagement Context | Engagement | CSAW |
| M3 | Joint Context | Time + Engagement | CSAW |
| M4 | Joint Supervised Catalog | Time + Engagement | CSAW |
| Popularity | Xếp hạng theo độ phổ biến | Không | Không sử dụng |
| ItemKNN + Popularity | Lọc cộng tác dựa trên mục | Không | Không sử dụng |

Các mô hình M0–M4 sử dụng biểu diễn ENCF kết hợp kiến trúc Actor–Critic, thuật toán DDPG và bộ nhớ trải nghiệm có ưu tiên PER.

Các mô hình M1–M4 sử dụng Context-specific Attention Weighting (CSAW) để khai thác thông tin ngữ cảnh trong quá trình biểu diễn trạng thái.

Mô hình M4 bổ sung hàm mất mát Cross-Entropy vào quá trình tối ưu State Encoder và Actor nhằm cải thiện khả năng xếp hạng trên catalog.

Ngoài các cấu hình nghiên cứu chính, dự án khảo sát Context-specific Zero Weighting (CSZW), các phương pháp xác định phần thưởng và cơ chế lấy mẫu trải nghiệm.

## 6. Các notebook thực nghiệm

| Notebook | Chức năng |
|---|---|
| [01_M0_M1_WithoutContext_Time.ipynb](notebooks/01_M0_M1_WithoutContext_Time.ipynb) | Xây dựng ENCF, mô hình cơ sở M0 và Time Context M1 |
| [02_M2_Engagement.ipynb](notebooks/02_M2_Engagement.ipynb) | Xây dựng và đánh giá Engagement Context M2 |
| [03_M3_JointContext.ipynb](notebooks/03_M3_JointContext.ipynb) | Xây dựng và đánh giá Joint Context M3 |
| [04_M4_JointSupervisedCatalog.ipynb](notebooks/04_M4_JointSupervisedCatalog.ipynb) | Huấn luyện mô hình cải tiến M4 |
| [05_ItemKNN_Popularity.ipynb](notebooks/05_ItemKNN_Popularity.ipynb) | Xây dựng phương pháp tham chiếu ItemKNN + Popularity |
| [06_Evaluation_Visualization.ipynb](notebooks/06_Evaluation_Visualization.ipynb) | Đánh giá, kiểm định, phân tích thống kê và trực quan hóa tổng hợp |

Notebook 06 thực hiện suy luận từ các checkpoint đã huấn luyện, không thực hiện huấn luyện lại mô hình.

## 7. Môi trường thực thi

Các notebook nghiên cứu được triển khai bằng Python trên nền tảng Kaggle Notebook.

Các thư viện chính bao gồm:

- NumPy.
- Pandas.
- SciPy.
- PyTorch.
- Matplotlib.

GPU được khuyến nghị cho quá trình huấn luyện ENCF và các mô hình học tăng cường DDPG.

Notebook 05 và Notebook 06 có thể được thực thi trên CPU.

Các thư viện phục vụ ứng dụng web được khai báo riêng trong tệp `source_web/requirements.txt`.

## 8. Hướng dẫn sử dụng

### 8.1. Tra cứu kết quả thực nghiệm

Để xem mã nguồn, phương pháp triển khai và kết quả đã lưu, mở các notebook trong thư mục `notebooks`.

Để xem checkpoint, nhật ký huấn luyện, bảng kết quả và biểu đồ, giải nén các tệp ZIP tương ứng trong thư mục `results`.

Không cần huấn luyện hoặc thực thi lại notebook nếu mục đích chỉ là tra cứu kết quả nghiên cứu.

### 8.2. Huấn luyện lại các mô hình trên Kaggle

Trình tự thực hiện được đề xuất như sau:

1. Giải nén bộ dữ liệu trong thư mục `dataset`.
2. Tải bộ dữ liệu lên Kaggle.
3. Import các notebook trong thư mục `notebooks`.
4. Thực thi Notebook 01 để xây dựng ENCF, M0 và M1.
5. Thực thi Notebook 02 để xây dựng M2.
6. Thực thi Notebook 03 để xây dựng M3.
7. Cung cấp embedding ENCF tương thích cho Notebook 04.
8. Thực thi Notebook 04 để huấn luyện M4.
9. Thực thi Notebook 05 để xây dựng ItemKNN + Popularity.
10. Lưu checkpoint và kết quả thực nghiệm.

Notebook 02 và Notebook 03 hỗ trợ tái sử dụng embedding ENCF tương thích từ các thực nghiệm trước.

Notebook 05 có thể thực thi độc lập từ bộ dữ liệu đã được chuẩn bị.

### 8.3. Đánh giá lại từ checkpoint

Để thực thi Notebook 06, cung cấp sáu nguồn dữ liệu đầu vào:

```text
KION_10K_FullCatalog_Dataset/
01_M0_M1_Results/
02_M2_Results/
03_M3_Results/
04_M4_Results/
05_ItemKNN_Popularity_Results/
```

Các nguồn đầu vào tương ứng được cung cấp trong thư mục `dataset` và `results`.

Các bộ kết quả cần chứa đầy đủ checkpoint, embedding, ánh xạ định danh, cấu hình, nhật ký thực nghiệm và các thành phần cần thiết cho quá trình suy luận.

Notebook 06 thực hiện:

- Xác minh tính toàn vẹn dữ liệu.
- Khôi phục kiến trúc và checkpoint mô hình.
- Đánh giá theo giao thức Session-based.
- Đánh giá theo giao thức Catalog-based.
- Đối chiếu kết quả thực nghiệm.
- Phân tích Bootstrap ghép cặp theo người dùng.
- Trực quan hóa dữ liệu và kết quả nghiên cứu.
- Xuất bảng kết quả, biểu đồ và minh chứng.

Notebook 06 có thể thực thi trực tiếp từ các checkpoint đã lưu mà không cần huấn luyện lại Notebook 01–05.

Bộ kết quả tổng hợp chính thức được lưu tại:

`results/06_Evaluation_Results.zip`

### 8.4. Khởi chạy ứng dụng web

Mã nguồn ứng dụng web được lưu trong thư mục `source_web`.

| Thành phần | Vai trò |
|---|---|
| `backend/` | Thành phần xử lý phía máy chủ |
| `frontend/` | Thành phần giao diện người dùng |
| `data/` | Dữ liệu phục vụ ứng dụng |
| `models/` | Các thành phần mô hình phục vụ suy luận |
| `app.py` | Tệp Python của ứng dụng |
| `requirements.txt` | Danh sách thư viện cần thiết |
| `README.md` | Tài liệu hướng dẫn sử dụng ứng dụng |

Thực hiện theo tài liệu [source_web/README.md](source_web/README.md) để thiết lập môi trường, cài đặt thư viện, chuẩn bị dữ liệu và mô hình, sau đó khởi chạy ứng dụng.

Cần giữ nguyên cấu trúc thư mục con để bảo đảm tính nhất quán của các đường dẫn được sử dụng trong mã nguồn.

## 9. Giao thức đánh giá thực nghiệm

### 9.1. Session-based Evaluation

Đánh giá khả năng lựa chọn và xếp hạng nội dung trong môi trường mô phỏng phiên tương tác.

Mô hình lần lượt lựa chọn các nội dung từ tập ứng viên còn lại, tiếp nhận phản hồi và cập nhật trạng thái người dùng.

- Phạm vi đánh giá: 2.927 người dùng.
- Mô hình đánh giá: M0–M4.
- Chỉ số: Precision, Recall, MAP và NDCG.
- Giá trị K: 5, 10 và 20.

### 9.2. Catalog-based Evaluation

Đánh giá khả năng truy xuất và xếp hạng nội dung trên danh mục xuất hiện trong tập huấn luyện.

Lịch sử tương tác của mỗi người dùng được chia thành 80% lịch sử quan sát và 20% lịch sử phục vụ đánh giá.

- Phạm vi đánh giá: 2.904 người dùng.
- Danh mục ban đầu: 7.506 nội dung.
- Mô hình đánh giá: M0–M4, Popularity và ItemKNN + Popularity.
- Chỉ số: Precision, Recall, NDCG và HitRate.
- Giá trị K: 5, 10 và 20.

Hai giao thức sử dụng phạm vi ứng viên và cơ chế đánh giá khác nhau. Các giá trị chỉ số giữa hai giao thức không được sử dụng để so sánh trực tiếp.

## 10. Kết quả thực nghiệm tổng hợp

### 10.1. Session-based Evaluation

| Mô hình | MAP@10 | NDCG@10 |
|---|---:|---:|
| M0 – Without Context | 0,408485 | 0,606072 |
| M1 – Time Context | 0,442801 | 0,640513 |
| M2 – Engagement Context | 0,409705 | 0,608981 |
| M3 – Joint Context | 0,429229 | 0,630058 |
| **M4 – Joint Supervised Catalog** | **0,467913** | **0,664076** |

M4 đạt kết quả tốt nhất trong năm mô hình nghiên cứu, cải thiện MAP@10 và NDCG@10 lần lượt khoảng 14,55% và 9,57% so với M0.

### 10.2. Catalog-based Evaluation

| Mô hình | Precision@10 | Recall@10 | NDCG@10 | HitRate@10 |
|---|---:|---:|---:|---:|
| M0 | 0,001894 | 0,010537 | 0,007290 | 0,018939 |
| M1 | 0,003202 | 0,016932 | 0,010929 | 0,031336 |
| M2 | 0,002066 | 0,009358 | 0,005412 | 0,019972 |
| M3 | 0,002652 | 0,013075 | 0,008323 | 0,025826 |
| M4 | 0,029339 | 0,148122 | 0,112192 | 0,236570 |
| Popularity | 0,027720 | 0,144797 | 0,101660 | 0,230372 |
| **ItemKNN + Popularity** | **0,035227** | **0,170486** | **0,129754** | **0,275482** |

M4 đạt NDCG@10 cao gấp 13,48 lần M3 và cao hơn Popularity khoảng 10,36%, nhưng chưa vượt ItemKNN + Popularity.

Kết quả cho thấy tiềm năng của phương pháp kết hợp biểu diễn trạng thái theo ngữ cảnh với mục tiêu học có giám sát nhằm cải thiện chất lượng xếp hạng trên catalog.

### 10.3. Kiểm định khả năng tái lập

Notebook 06 thực hiện tám phép đối chiếu với các kết quả tham chiếu đã lưu, bao gồm:

- Năm mô hình M0–M4 theo giao thức Session-based.
- Ba mô hình M4, Popularity và ItemKNN + Popularity theo giao thức Catalog-based.

Kết quả đánh giá lại đạt tỷ lệ trùng khớp thứ tự xếp hạng bằng 100% đối với tám thực nghiệm có dữ liệu tham chiếu.

Quá trình kiểm định xác nhận khả năng tái lập suy luận và đánh giá từ checkpoint, không bao gồm việc huấn luyện lại mô hình từ đầu.

Kết quả Catalog-based của M0–M3 và phân tích thống kê Bootstrap được bổ sung trong Notebook 06 nhằm mở rộng phạm vi đánh giá và cung cấp thêm minh chứng nghiên cứu.

Các kết quả bổ sung không thay thế những số liệu đã được trình bày trong báo cáo ban đầu.

## 11. Phạm vi và giới hạn nghiên cứu

- Phạm vi xếp hạng chính được giới hạn trong 7.506 nội dung xuất hiện trong tập huấn luyện.
- Engagement Context là tín hiệu hành vi được suy ra từ tỷ lệ xem, không phải đánh giá trực tiếp về mức độ yêu thích của người dùng.
- Ngữ cảnh tham chiếu được xác định từ phần tử cuối cùng trong trạng thái người dùng.
- Sự khác biệt giữa M0 và các mô hình có ngữ cảnh còn bao gồm phương pháp biểu diễn trạng thái.
- M4 sử dụng mục tiêu học có giám sát và dữ liệu huấn luyện bổ sung, do đó chưa thể tách biệt hoàn toàn tác động của Cross-Entropy.
- M4 chưa vượt phương pháp ItemKNN + Popularity trong giao thức Catalog-based.
- Phân tích Bootstrap trên các checkpoint cố định chưa phản ánh biến thiên giữa nhiều lần huấn luyện độc lập và chưa được hiệu chỉnh cho nhiều phép so sánh.
- Kiểm định từ checkpoint không thay thế quá trình kiểm chứng huấn luyện lại toàn bộ mô hình từ đầu.

## 12. Tài liệu dự án

Các tài liệu liên quan được lưu tại thư mục cấp trên:

| Tài liệu | Nội dung |
|---|---|
| [Baocao.docx](../Baocao.docx) | Báo cáo dự án định dạng Word |
| [Baocao.pdf](../Baocao.pdf) | Báo cáo dự án định dạng PDF |
| [Baocao_Turnitin.pdf](../Baocao_Turnitin.pdf) | Kết quả kiểm tra trùng lặp |
| [KeHoach.pdf](../KeHoach.pdf) | Kế hoạch thực hiện dự án |
| [Poster.pdf](../Poster.pdf) | Poster nghiên cứu |
| [Poster.pptx](../Poster.pptx) | Tệp thiết kế poster |

## 13. Tài liệu tham khảo

Bukhari, Maqsood & Adil (2025). *An actor-critic based recommender system with context-aware user modeling*. Artificial Intelligence Review, 58, Article 138.

DOI: https://doi.org/10.1007/s10462-025-11134-9
