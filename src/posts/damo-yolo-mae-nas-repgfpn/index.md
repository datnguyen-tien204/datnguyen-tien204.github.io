---
title: "DAMO-YOLO — MAE-NAS Backbone và RepGFPN"
date: "2023-08-31"
category: "Object Detection"
tags: ["DAMO-YOLO", "MAE-NAS", "RepGFPN", "ZeroHead", "Knowledge Distillation", "Object Detection"]
readTime: "9 phút đọc"
excerpt: "DAMO-YOLO (Alibaba DAMO Academy) — kết hợp MAE-NAS backbone tự động, RepGFPN Neck hiệu quả, ZeroHead và Knowledge Distillation tiên tiến — vượt qua các mô hình SOTA cùng tầm kích thước."
coverImage: "https://images.unsplash.com/photo-1545987796-200677ee1011?w=1200&q=80"
featured: false
---

## Tổng quan

DAMO-YOLO được công bố trên ArXiv vào tháng 11 năm 2022 bởi Alibaba Group. Được lấy cảm hứng từ các công nghệ hiện tại, DAMO-YOLO đảm bảo việc phát hiện mục tiêu cân bằng giữa tốc độ và độ chính xác, vượt trội hơn các phương pháp trong loạt YOLO thời điểm hiện tại. Nó đạt được SOTA trong khi duy trì tốc độ suy luận cao.

DAMO-YOLO giới thiệu một loạt các công nghệ mới dựa trên khung YOLO và cải tiến đáng kể cấu trúc phát hiện. Cụ thể, nó bao gồm:

- Một cấu trúc backbone phát hiện mới dựa trên NAS search.
- Một cấu trúc neck sâu hơn.
- Một cấu trúc head đơn giản hóa.
- Việc áp dụng công nghệ distillation để cải thiện hiệu quả hơn nữa.

![DAMO-YOLO cho thấy độ trễ và độ chính xác vượt xa hơn so với các mô hình SOTA cùng thời điểm](images/yolo_p87_img1.png)

Ngoài model, DAMO-YOLO cung cấp các chiến lược đào tạo hiệu quả và công cụ triển khai tiện lợi, giúp nhanh chóng giải quyết các vấn đề thực tế trong ứng dụng công nghiệp.

## Kiến trúc mô hình

### Backbone — NAS Backbone (MAE-NAS)

Cấu trúc mạng backbone đóng vai trò quan trọng trong phát hiện đối tượng. Loạt YOLO trước đây chủ yếu sử dụng DarkNet, nhưng gần đây các công trình như YOLOv6 và YOLOv7 đã bắt đầu khám phá các mạng khác được thiết kế thủ công. Với sự phát triển của NAS (Neural Architecture Search), các mạng thiết kế bởi NAS đã chứng minh hiệu quả cao trong các nhiệm vụ phát hiện.

DAMO-YOLO sử dụng NAS để tìm ra một cấu trúc backbone phù hợp, áp dụng công cụ **MAE-NAS** của Alibaba.

**MAE-NAS** là một phương pháp NAS không cần đào tạo, dựa trên lý thuyết thông tin để đánh giá mạng khởi tạo dựa trên entropy. Khác với các phương pháp NAS truyền thống cần đào tạo và đánh giá lại, MAE-NAS thực hiện tìm kiếm nhanh qua nhiều cấu trúc mạng khác nhau, giảm chi phí và tăng khả năng tìm ra thiết kế tối ưu.

Những điểm nổi bật của MAE-NAS:

- Sử dụng K1K3 làm module tìm kiếm cơ bản.
- Trực tiếp sử dụng độ trễ suy luận GPU thay vì FLOPs làm mục tiêu ngân sách.
- Tích hợp các module spatial pyramid pooling và focus vào backbone cuối cùng.

![So sánh giữa Backbone CSP-Darknet và MAE-NAS với các kích thước mô hình khác nhau](images/yolo_p88_img1.png)

### Neck — RepGFPN

Trong FPN (Feature Pyramid Network), hợp nhất đặc trưng đa tỉ lệ nhằm mục đích tổng hợp các đặc trưng đầu ra từ các giai đoạn khác nhau của backbone. FPN truyền thống giới thiệu đường dẫn từ trên xuống để tích hợp các đặc trưng đa tỉ lệ. Tuy nhiên, do hạn chế của luồng thông tin một chiều, PAFPN thêm một mạng hợp nhất từ dưới lên.

Trong công trình GiraffeDet (ICLR 2022), nhóm nghiên cứu đề xuất cấu trúc Light-Backbone Heavy-Neck và đạt hiệu suất SOTA nhờ cấu trúc **GFPN (Generalized FPN)**. GFPN cho phép trao đổi đầy đủ thông tin ngữ nghĩa cao và thông tin không gian thấp.

Những đặc điểm nổi bật của GFPN:

- Hợp nhất đặc trưng đa tỉ lệ xảy ra ở các đặc trưng tỉ lệ khác nhau của lớp hiện tại và lớp trước đó.
- Kết nối chéo lớp $\log_2(n)$ cung cấp truyền tải thông tin hiệu quả hơn.
- Khả năng mở rộng đến các mạng sâu hơn.

![Tổng quan kiến trúc mạng của DAMO-YOLO. MAE-NAS được sử dụng làm backbone, Efficient RepGFPN đóng vai trò làm neck, ZeroHead chỉ chứa một lớp chiếu nhiệm vụ cho mỗi loại mất mát](images/yolo_p89_img1.png)

Nhóm nghiên cứu đã thử nghiệm đưa GFPN vào DAMO-YOLO và đạt độ chính xác cao hơn so với PANet. Tuy nhiên, GFPN cũng làm tăng độ trễ suy luận của mô hình. Qua phân tích cấu trúc GFPN ban đầu, nhóm nghiên cứu xác định nguyên nhân như sau:

- Các đặc trưng ở các tỉ lệ khác nhau chia sẻ cùng số lượng kênh, gây khó khăn trong việc tối ưu số kênh để đảm bảo khả năng biểu diễn đồng đều giữa các đặc trưng ngữ nghĩa cao và không gian thấp.
- GFPN sử dụng Queen-Fusion với nhiều phép upsampling và downsampling, làm giảm tốc độ suy luận.
- Việc hợp nhất đặc trưng dựa trên tích chập 3×3 có hiệu suất không cao.

Trên cơ sở GFPN, nhóm nghiên cứu đề xuất **Efficient-RepGFPN**, đáp ứng thiết kế neck cho phát hiện đối tượng theo thời gian thực. Những cải tiến chính bao gồm:

1. Sử dụng số lượng kênh khác nhau cho các đặc trưng ở các tỉ lệ khác nhau, linh hoạt kiểm soát khả năng biểu diễn của đặc trưng ngữ nghĩa cao và thấp.
2. Loại bỏ phép upsampling bổ sung trong Queen-Fusion, giảm đáng kể độ trễ suy luận mà chỉ làm giảm nhỏ độ chính xác.
3. Cải tiến hợp nhất đặc trưng dựa trên tích chập thành kết nối CSPNet, đồng thời áp dụng tư duy tham số hóa mạnh và kết nối ELAN để tăng độ chính xác mà không tăng thêm nhiều tính toán.

Kết quả nghiên cứu ablation cho thấy: với mức tính toán cố định, cấu hình tối ưu là độ sâu = 3, chiều rộng = (96, 192, 384), đạt độ chính xác cao nhất. Phương pháp CSP + Reparam + ELAN vượt trội hơn so với phương pháp dựa trên tích chập đơn thuần.

### Head — ZeroHead

Trong phần này, họ tập trung vào phần detection head (ZeroHead) trong DAMO-YOLO. Hiện nay, việc sử dụng Decouple Head làm detection head là khá phổ biến. Decouple Head có thể đạt được giá trị AP cao hơn, nhưng sẽ tăng thời gian tính toán của mô hình ở một mức độ nhất định.

Từ các bảng nghiên cứu ablation, có thể thấy rằng cấu trúc "cổ lớn, đầu nhỏ" sẽ mang lại hiệu suất tốt hơn. Do đó, họ đã loại bỏ "Decouple Head" thường được sử dụng trong các phương pháp trước đây và chỉ giữ lại một lớp chiếu tuyến tính cho các tác vụ phân loại và hồi quy, được gọi là **ZeroHead**.

ZeroHead tối đa hóa lượng tính toán tại đầu nhận diện, giải phóng không gian cho các cổ phức tạp hơn, chẳng hạn như cổ RepGFPN. Cần lưu ý rằng ZeroHead thực chất có thể coi là một **Couple Head**, đây cũng là sự khác biệt lớn so với Decouple Head mà các phương pháp trước đây đã áp dụng.

## Một số thay đổi đáng chú ý

### Label Assignment — AlignOTA

Label assignment (gán nhãn) là một thành phần quan trọng trong bài toán phát hiện đối tượng. Các phương pháp phân bổ tĩnh trước đây thường chỉ xem xét IoU giữa anchor và ground truth, phương pháp này dễ dẫn đến việc nhiệm vụ phân loại bị mất trọng tâm.

![Sự khác biệt giữa phân bổ tĩnh và phân bổ động](images/yolo_p91_img1.png)

Để khắc phục các vấn đề trên, nhóm tác giả đã sửa đổi cách tính điểm phân bổ. Công thức tính alignment cost như sau:

$$\text{AssignCost} = C_{reg} + C_{cls}$$

$$\alpha = \text{IoU}(\text{reg}_{gt}, \text{reg}_{pred})$$

$$C_{reg} = -\ln(\alpha)$$

$$C_{cls} = (\alpha - \text{cls}_{pred})^2 \times \text{CE}(\text{cls}_{pred}, \alpha)$$

Để cân bằng tổn thất phân loại và hồi quy trong gán nhãn, nhóm tác giả đã tích hợp Focal Loss vào tổn thất phân loại của gán nhãn, đồng thời thay thế nhãn phân loại dạng One-hot bằng IoU, giúp nới lỏng các ràng buộc đối với phân loại.

So sánh giữa AlignOTA cải tiến và simOTA:

| Method | AP | AP50 | AP75 |
|--------|----|------|------|
| simOTA | 45.6 | 60.2 | 50.8 |
| AlignOTA (Improved) | 47.2 | 62.4 | 52.7 |

### Distillation Enhancement

Quá trình distillation mô hình là một phương pháp hiệu quả để cải thiện hiệu suất của các mô hình. Quá trình training của DAMO-YOLO được chia làm hai giai đoạn:

- **Giai đoạn đầu:** sử dụng data augmentation mạnh dựa trên mosaic. Việc áp dụng distillation ở giai đoạn này giúp tăng tốc độ hội tụ và đạt kết quả tốt hơn.
- **Giai đoạn thứ hai:** sử dụng data augmentation mosaic hạn chế. Việc tiếp tục áp dụng distillation ở giai đoạn này không cải thiện thêm hiệu suất.

Lý do được đưa ra là phân phối dữ liệu trong giai đoạn thứ hai đã có sự chênh lệch đáng kể so với giai đoạn đầu, và distillation trong giai đoạn thứ hai có thể phá vỡ phân phối thông tin đã học được từ giai đoạn đầu. Do đó, họ quyết định chỉ thực hiện distillation ở giai đoạn đầu và tắt nó ở giai đoạn thứ hai.

![Đường cong độ lỗi phân loại và AP của quá trình distillation. Weight error distillation hội tụ nhanh đáng kể với độ chính xác cao hơn khi weight error distillation được đặt là 0.5](images/yolo_p93_img1.png)

Tiếp theo, họ giới thiệu hai kỹ thuật trong distillation:

1. **Module alignment:** được thiết kế để căn chỉnh kích thước feature map giữa teacher và student model.
2. **Normalization:** giúp giảm thiểu ảnh hưởng của sự dao động quy mô giữa teacher và student, có thể coi như một hệ số nhiệt độ động trong tính toán KL loss.

Đồng thời, họ sử dụng ZeroHead trong cấu trúc detection head. ZeroHead chỉ bao gồm một lớp tuyến tính (linear layer) để thực hiện task projection. Nhờ đó, distillation loss và classification loss được tối ưu hóa trong cùng một không gian feature, cải thiện tính đồng bộ giữa tối ưu hóa classification loss và distillation loss.

## Các phiên bản của DAMO-YOLO

| Phiên bản | Tham số (M) | FLOPs (G) | FPS (GPU) | Ứng dụng |
|-----------|-------------|-----------|-----------|----------|
| DAMO-YOLO-Tiny | 5.2 | 1.2 | 250 | IoT, thời gian thực |
| DAMO-YOLO-Small | 12.8 | 2.8 | 150 | Cân bằng chính xác/tốc độ |
| DAMO-YOLO-Medium | 25.6 | 5.6 | 100 | Công nghiệp, thương mại |
| DAMO-YOLO-Large | 54.2 | 12.8 | 50 | Máy chủ, quy mô lớn |

**DAMO-YOLO-Tiny** phù hợp với các bài toán thời gian thực và các thiết bị IoT. **DAMO-YOLO-Small** cung cấp sự cân bằng giữa tốc độ và độ chính xác, phù hợp với các ứng dụng tầm trung. **DAMO-YOLO-Medium** cung cấp hiệu suất cao hơn mà không tăng đáng kể chi phí tính toán. **DAMO-YOLO-Large** là phiên bản mạnh nhất, tập trung vào độ chính xác và hiệu suất cao nhất.

## Ưu và Nhược Điểm của DAMO-YOLO

### Ưu Điểm

- **Hiệu suất cao trên các bài toán thực tế:** DAMO-YOLO được tối ưu hóa để đạt hiệu suất xuất sắc cả về độ chính xác (AP) lẫn tốc độ suy luận (latency), phù hợp với các ứng dụng thời gian thực trong công nghiệp.
- **Khả năng tổng hợp linh hoạt:** DAMO-YOLO tích hợp các kỹ thuật như Mosaic augmentation, Focal Loss, và AlignOTA để cải thiện hiệu quả tổng thể trên nhiều quy mô dữ liệu và các đối tượng có kích thước khác nhau.
- **Tối ưu hóa mô hình nhờ distillation:** DAMO-YOLO áp dụng công nghệ self-distillation ở giai đoạn đầu, giúp tăng tốc độ hội tụ và đạt hiệu suất cao hơn mà không làm tăng đáng kể chi phí tính toán.
- **Hiệu quả trên nhiều quy mô mô hình:** Các phiên bản DAMO-YOLO khác nhau (Tiny, Small, Medium, Large) được tối ưu hóa để đáp ứng nhu cầu của các ứng dụng từ thiết bị nhúng (Edge) đến các hệ thống máy chủ mạnh mẽ.
- **Cải tiến trong kiến trúc đầu ra (ZeroHead):** ZeroHead đơn giản hóa detection head, giảm độ phức tạp và cải thiện khả năng đồng bộ giữa classification loss và distillation loss.

### Nhược Điểm

- **Phụ thuộc vào distillation ở giai đoạn đầu:** Việc distillation chủ yếu diễn ra trong giai đoạn đầu làm giảm khả năng tiếp tục tối ưu hóa ở giai đoạn sau, đặc biệt khi dữ liệu hoặc phân phối dữ liệu thay đổi.
- **Yêu cầu điều chỉnh hyperparameter phức tạp:** DAMO-YOLO sử dụng nhiều hyperparameter như trọng số distillation loss, kích thước detection head, và các tham số trong AlignOTA, đòi hỏi quá trình tối ưu hóa tốn nhiều công sức.
- **Hạn chế ở các bài toán phức tạp:** Mặc dù DAMO-YOLO đạt hiệu suất tốt trên các bài toán thông dụng, hiệu quả của nó trong các bài toán phức tạp như multi-modal detection hoặc dữ liệu không đồng nhất vẫn cần được nghiên cứu thêm.
- **Độ phức tạp tính toán:** Các kỹ thuật tối ưu hóa như AlignOTA và Focal Loss có thể làm tăng nhẹ chi phí tính toán so với các phương pháp đơn giản hơn.
