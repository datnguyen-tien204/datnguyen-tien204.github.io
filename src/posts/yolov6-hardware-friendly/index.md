---
title: "YOLOv6 — Thiết kế thân thiện phần cứng"
date: "2025-02-25"
category: "Object Detection"
tags: ["YOLOv6", "RepVGG", "EfficientRep", "Rep-PAN", "Hardware-aware", "Object Detection"]
readTime: "9 phút đọc"
excerpt: "YOLOv6 (2022, Meituan) — detector công nghiệp với EfficientRep Backbone, Rep-PAN Neck tái tham số hóa, tối ưu cho GPU/CPU — đạt 35.0% AP với 1242 FPS trên T4."
coverImage: "https://images.unsplash.com/photo-1770898819427-527a52b9c6a4?w=1200&q=80"
featured: false
---

## Tổng quan

YOLOv6 được công bố vào tháng 9 năm 2022 bởi Bộ phận AI thuộc Meituan Vision. Thiết kế mạng tập trung vào các ứng dụng công nghiệp, nhấn mạnh vào việc đạt được độ chính xác cao và hiệu suất xử lý tối ưu.

So với YOLOv4 và YOLOv5, YOLOv6 đã thực hiện các cải tiến sâu rộng về cấu trúc mạng, giúp nâng cao độ chính xác trong việc phát hiện đối tượng và cải thiện hiệu suất trong các tình huống phức tạp. Đồng thời, YOLOv6 duy trì hiệu quả cao trong khi giảm số lượng tham số của mô hình, làm cho nó phù hợp để triển khai trên các thiết bị có tài nguyên tính toán hạn chế như thiết bị di động.

Bên cạnh đó, YOLOv6 sử dụng thiết kế mạng nhận thức phần cứng với cấu trúc kiểu **RepVGG**, các thành phần như **EfficientRepBackbone**, **Rep-PAN Neck**, và **Efficient Decoupled Head**, giúp giảm độ trễ và cải thiện độ chính xác. Với khả năng đạt độ chính xác **35.0% AP** và tốc độ suy luận lên tới **1242 FPS** trên GPU T4, YOLOv6 đã chứng minh được tiềm năng mạnh mẽ trong các ứng dụng thực tế như lái xe tự động và giám sát an ninh.

## Kiến trúc mạng

![Kiến trúc chi tiết mô hình YOLOv6](images/yolo_p67_img1.png)

Một bộ phát hiện đối tượng đơn giai đoạn thường bao gồm ba phần: backbone, neck, và head.

Phần backbone chủ yếu quyết định khả năng biểu diễn đặc trưng, đồng thời gánh vác vai trò xây dựng kim tự tháp đặc trưng. Phần head được tạo thành từ một số nhóm lớp tích chập và sử dụng các đặc trưng đa cấp từ neck để dự đoán kết quả cuối cùng.

Trong YOLOv6, dựa trên nguyên tắc thiết kế mạng thân thiện với phần cứng, nhóm tác giả đã đề xuất hai cấu trúc backbone và neck tái tham số hóa có thể mở rộng, nhằm thích ứng với các mô hình có kích thước khác nhau, và một head giải ghép kênh hiệu quả.

### Backbone — EfficientRep

Nghiên cứu cho thấy rằng các mạng đa nhánh thường đạt hiệu suất phân loại tốt hơn so với các mạng đơn nhánh, nhưng lại đi kèm với việc giảm hiệu quả hoạt động và tăng độ trễ trong suy luận. Ngược lại, các mạng đơn nhánh tuyến tính như VGG có tính song song cao và chiếm ít bộ nhớ hơn, dẫn đến hiệu suất suy luận cao hơn.

**RepVGG** đã đề xuất một phương pháp tái tham số hóa cấu trúc, cho phép tách biệt giữa cấu trúc đa nhánh trong giai đoạn huấn luyện và cấu trúc đơn nhánh tuyến tính trong giai đoạn suy luận, giúp đạt được sự cân bằng giữa tốc độ và độ chính xác. Lấy cảm hứng từ ý tưởng này, tác giả đã thiết kế một backbone tái tham số hóa hiệu quả, được gọi là **EfficientRep**.

**EfficientRep Backbone:**

- Đối với các mô hình nhỏ, backbone chủ yếu bao gồm các khối RepBlock trong giai đoạn huấn luyện.
- Trong giai đoạn suy luận, mỗi khối RepBlock được chuyển đổi thành một lớp tích chập 3×3 với kích hoạt ReLU (được gọi là RepConv).

![RepBlock và CSPStackRep trong EfficientRep Backbone](images/yolo_p68_img1.png)

Thông thường, các lớp tích chập 3×3 đã được tối ưu hóa cao trên GPU và CPU, với mật độ tính toán cao hơn. Do đó, EfficientRep Backbone tận dụng tối đa khả năng tính toán phần cứng, giảm đáng kể độ trễ suy luận trong khi cải thiện khả năng biểu diễn đặc trưng.

Khi dung lượng mô hình tăng lên, tác giả đã sử dụng **CSPStackRep** để xây dựng backbone cho các mô hình trung và lớn. CSPStackRep bao gồm ba lớp tích chập 1×1 và một khối con được tạo thành từ hai khối RepVGG hoặc RepConv, kết hợp với kết nối dư. CSP (Cross Stage Partial) được sử dụng để cải thiện hiệu suất mà không làm tăng chi phí tính toán đáng kể.

### Neck — Rep-PAN

Tác giả đã sử dụng cấu trúc topological PAN được sửa đổi từ YOLOv4 và YOLOv5 làm nền tảng cho thiết kế phần "neck" của YOLOv6. Ngoài ra, tác giả thay thế CSPBlock được sử dụng trong YOLOv5 bằng RepBlock (đối với các mô hình nhỏ) hoặc CSPStackRep Block (đối với các mô hình lớn).

Phần neck của YOLOv6, được gọi là **Rep-PAN**, được thiết kế nhằm tối ưu hóa hiệu suất với các khối tái tham số hóa.

![Kiến trúc Rep-PAN](images/yolo_p69_img1.png)

![Cấu trúc Decoupled-Head của YOLOX và YOLOv6](images/yolo_p69_img2.png)

![Chi tiết cấu trúc Head](images/yolo_p69_img3.png)

![Thành phần bổ sung trong thiết kế Head](images/yolo_p69_img4.png)

### Head — Efficient Decoupled Head

Efficient Decoupled Head trong YOLOv5 là một đầu nối chia sẻ số liệu giữa nhánh phân loại và nhánh định vị. Tuy nhiên, trong các sản phẩm tương tự như FCOS và YOLOX, hai nhánh này được tách biệt và mỗi nhánh được bổ sung thêm hai lớp tích chập 3×3 để cải thiện hiệu suất. Trong YOLOv6, tác giả đã sử dụng chiến lược kết hợp kênh để xây dựng một đầu nối giải ghép hiệu quả hơn.

Cụ thể, tác giả giảm số lượng các lớp tích chập 3×3 còn lại chỉ một lớp. Những thay đổi này giúp giảm tải tính toán và cải thiện độ trễ suy luận.

Anchor-free detector có khả năng tổng quát tốt hơn và đơn giản hóa quá trình giải mã kết quả so với các detector dựa trên anchor. Trong YOLOv6, tác giả đã áp dụng một mô hình dựa trên anchor, trong đó nhánh hồi quy dự đoán khoảng cách từ điểm chính đến các góc của hộp bao.

## Một số thay đổi đáng chú ý

### Label Assignment: SimOTA

SimOTA đã đề xuất rằng việc phân bổ nhãn trong bài toán phát hiện đối tượng là một bài toán vận chuyển tối ưu (optimal transport problem). Từ góc độ toàn cục, SimOTA xác định các mẫu huấn luyện quan trọng nhất cho mỗi đối tượng. Chi tiết các bước tính SimOTA như sau:

1. Tính toán cặp dự đoán và khung chứa (ground truth, GT) dựa trên loss của phân loại và hồi quy.
2. Tính toán IoU giữa GT và top-k khung dự đoán gần nhất.
3. Sử dụng Dynamic_k để chọn top-k khung dự đoán tốt nhất với chi phí nhỏ nhất làm mẫu dương.

Tuy nhiên, trong thực tế, tác giả nhận thấy việc sử dụng SimOTA có thể làm tăng chi phí tính toán và dẫn đến sự không ổn định trong quá trình huấn luyện. Do đó, tác giả đã đề xuất giải pháp thay thế là **Task Alignment Learning (TAL)**.

### Label Assignment: Task Alignment Learning

Task Alignment Learning (TAL) lần đầu tiên được giới thiệu trong TOOD, với một chỉ số thiết kế đặc biệt cho cả phân loại và hồi quy khung chứa. Quy trình TAL bao gồm các bước sau:

1. Tính toán giá trị score của mỗi GT với các khung dự đoán dựa trên tích của điểm phân loại và IoU.
2. Với mỗi GT, chọn top-k khung dự đoán có giá trị score cao nhất.
3. Chỉ định anchor có tâm nằm trong GT làm mẫu dương.
4. Nếu một anchor box được gán cho nhiều GT, chọn GT có IoU cao nhất.

Tác giả quan sát thấy rằng TAL mang lại hiệu suất tốt hơn SimOTA và cải thiện tính ổn định trong quá trình huấn luyện.

### Self-Distillation

Để nâng cao độ chính xác của mô hình mà không làm tăng quá nhiều chi phí tính toán, tác giả áp dụng kỹ thuật knowledge-distillation cổ điển. Hàm loss của knowledge-distillation được biểu diễn như sau:

$$L_{KD} = KL(p^t_{cls} \| p^s_{cls}) + KL(p^t_{reg} \| p^s_{reg})$$

trong đó $p^t_{cls}$ và $p^s_{cls}$ là dự đoán phân loại của giáo viên và học sinh, $p^t_{reg}$ và $p^s_{reg}$ là dự đoán hồi quy khung chứa.

Hàm loss tổng thể được biểu diễn như:

$$L = L_{det} + \alpha L_{KD}$$

trong đó $L_{det}$ là hàm loss phát hiện tiêu chuẩn, và $\alpha$ là siêu tham số cân bằng giữa hai loại loss.

## Các phiên bản YOLOv6

Tương tự như các phiên bản khác của dòng YOLO, YOLOv6 cũng có nhiều biến thể nhằm tối ưu hóa cho các trường hợp sử dụng và yêu cầu khác nhau:

| Model | Size | mAP val (0.5:0.95) | Speed T4 B1 (FPS) | Speed T4 B32 (FPS) | Params (M) | FLOPs (G) |
|-------|------|--------------------|--------------------|--------------------|------------|-----------|
| YOLOv6-N | 640 | 37.5 | 779 | 1187 | 4.7 | 11.4 |
| YOLOv6-S | 640 | 45.0 | 339 | 484 | 18.5 | 45.3 |
| YOLOv6-M | 640 | 50.0 | 175 | 226 | 34.9 | 85.8 |
| YOLOv6-L | 640 | 52.8 | 98 | 116 | 59.6 | 150.7 |
| YOLOv6-N6 | 1280 | 44.9 | 228 | 281 | 10.4 | 49.8 |
| YOLOv6-S6 | 1280 | 50.3 | 98 | 108 | 41.4 | 198.0 |
| YOLOv6-M6 | 1280 | 55.2 | 47 | 55 | 79.6 | 379.5 |
| YOLOv6-L6 | 1280 | 57.2 | 26 | 29 | 140.4 | 673.4 |

**YOLOv6-N** là phiên bản nhẹ nhất, phù hợp cho các thiết bị IoT hoặc nhúng. **YOLOv6-S** cân bằng giữa tốc độ và độ chính xác, sử dụng Self-Distillation để cải thiện hiệu suất. **YOLOv6-M/L** được thiết kế cho các bài toán yêu cầu độ chính xác cao với kích thước ảnh đầu vào lớn hơn (1280×1280). **YOLOv6-X** là phiên bản mạnh nhất, sử dụng các module tiên tiến như Decoupled Head, Self-Distillation và Dynamic Convolution, tích hợp Distribution Focal Loss (DFL).

## Ưu, nhược điểm

### Ưu điểm

- Thiết kế mạng thân thiện với phần cứng, tận dụng tối đa khả năng tính toán GPU/CPU thông qua cấu trúc RepVGG và EfficientRep.
- Tốc độ suy luận rất cao — lên đến 1242 FPS trên GPU T4 — phù hợp cho ứng dụng công nghiệp thời gian thực.
- Hỗ trợ nhiều kích thước mô hình từ nano đến lớn, đáp ứng nhu cầu đa dạng từ thiết bị nhúng đến máy chủ.
- Task Alignment Learning giúp cải thiện tính ổn định trong quá trình huấn luyện so với SimOTA.

### Nhược điểm

- Cấu trúc tái tham số hóa phức tạp trong quá trình huấn luyện, đòi hỏi hiểu biết kỹ thuật cao khi tùy chỉnh.
- Hiệu suất trên các đối tượng rất nhỏ vẫn còn hạn chế so với các detector chuyên biệt.
- Việc chuyển đổi từ mạng đa nhánh (training) sang đơn nhánh (inference) đòi hỏi bước post-processing bổ sung.
