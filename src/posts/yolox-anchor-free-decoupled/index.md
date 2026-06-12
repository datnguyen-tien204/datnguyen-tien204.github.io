---
title: "YOLOX — Anchor-free và Decoupled Head"
date: "2025-05-27"
category: "Object Detection"
tags: ["YOLOX", "Anchor-free", "Decoupled Head", "SimOTA", "Object Detection"]
readTime: "9 phút đọc"
excerpt: "YOLOX (2021, Megvii) — đưa YOLO sang anchor-free với Decoupled Head tách biệt classification và regression, SimOTA gán nhãn thông minh, đạt 50.1% AP trên COCO."
coverImage: "https://images.unsplash.com/photo-1644088379091-d574269d422f?w=1200&q=80"
featured: false
---

## Tổng quan

YOLOX được công bố trên ArXiv vào tháng 7 năm 2021 bởi Megvii Technology. Phát triển trên Pytorch và sử dụng YOLOv3 từ Ultralytics làm điểm bắt đầu, YOLOX có năm thay đổi chính:

1. Kiến trúc không sử dụng anchor (anchor-free)
2. Nhiều positives (multi-positive)
3. Đầu mô hình tách rời (decoupled head)
4. Gán nhãn tiên tiến (SimOTA)
5. Tăng cường dữ liệu mạnh mẽ

YOLOX đạt được kết quả state-of-the-art vào năm 2021 với sự cân bằng tối ưu giữa tốc độ và độ chính xác, đạt **50.1% AP** và **68.9 FPS** trên Tesla V100.

## Kiến trúc Mô Hình YOLOX

Kiến trúc của YOLOX được chia thành ba phần chính: Backbone, Neck, và Head.

### Backbone

YOLOX sử dụng **CSPDarknet** như một backbone chính với các cải tiến sau:

- **CSPNet (Cross Stage Partial Network):** Được tích hợp để giảm dư thừa trong quá trình tính toán, đồng thời cải thiện khả năng học các đặc trưng từ dữ liệu.
- **Residual Connections:** Sử dụng kết nối dư giúp tăng hiệu quả lan truyền gradient, cho phép mô hình hội tụ nhanh hơn.
- **Focus Module:** Tập trung thông tin từ không gian, giảm kích thước dữ liệu mà không làm mất thông tin quan trọng.

Backbone trong YOLOX có khả năng trích xuất đa tầng đặc trưng, giúp mô hình phát hiện được các đối tượng ở nhiều kích thước khác nhau.

### Neck

YOLOX sử dụng **PANet (Path Aggregation Network)** làm Neck với các cải tiến:

- **FPN (Feature Pyramid Network):** Tăng cường khả năng phát hiện đối tượng ở nhiều kích thước thông qua việc tổng hợp đặc trưng từ các tầng khác nhau.
- **Bottom-Up Path Augmentation:** Tích hợp thông tin từ các đặc trưng thấp hơn lên đặc trưng cao hơn, tăng cường khả năng biểu diễn của các tầng.

### Head

YOLOX sử dụng **Decoupled Head** thay vì Coupled Head như trong các phiên bản YOLO trước đó:

- **Decoupled Head:** Tách biệt giữa nhánh dự đoán bounding box (regression) và nhánh phân loại (classification), giúp tối ưu hóa riêng từng nhiệm vụ.
- **Anchor-Free Design:** Thay thế cơ chế Anchor bằng thiết kế Anchor-Free, giảm độ phức tạp.
- **GIoU Loss:** Sử dụng GIoU (Generalized Intersection over Union) làm hàm mất mát, giúp tăng độ chính xác trong dự đoán bounding box.

## Một số thay đổi chính

### Decoupled Head

Đầu tiên chúng ta cần làm rõ sự khác biệt giữa đầu gộp và đầu tách. Mỗi đầu của YOLO sẽ làm hai task là phân loại và hồi quy. Đầu gộp xử lý hai task này trên cùng một nhánh, đầu tách xử lý trên hai (hoặc nhiều) nhánh khác nhau.

Một vấn đề với đầu gộp là sự xung đột giữa task phân loại và task hồi quy, vấn đề này làm ảnh hưởng đến độ chính xác của mô hình nói chung. Đó là lý do mà hầu hết các bộ phát hiện vật thể, dù là một bước hay hai bước đều sử dụng đầu tách.

![Minh hoạ đầu gộp và đầu tách trong YOLOX](images/yolo_p62_img1.png)

Các thí nghiệm của tác giả đã chỉ ra rằng, việc gộp đầu sẽ làm giảm hiệu năng của bộ phát hiện và thay thế đầu gộp giúp tăng tốc độ hội tụ của mô hình.

![So sánh giữa đầu gộp và đầu tách](images/yolo_p62_img2.png)

Việc tách đầu được tác giả thực hiện cùng với việc thay thế một lớp 1×1 conv thành bốn lớp 1×1 conv và bốn lớp 3×3 conv.

![Sự khác biệt giữa đầu mô hình YOLOv3 và đầu tách rời (decoupled head) của YOLOX](images/yolo_p63_img1.png)

### Anchor-free

Kỹ thuật sử dụng anchor được áp dụng từ YOLOv2 đến YOLOR. Kỹ thuật này yêu cầu quá trình xác định những anchor tối ưu cho việc huấn luyện (bằng cách phân cụm, tiến hóa). Những anchor này phụ thuộc vào miền của dữ liệu (domain-specific) và thiếu tính tổng quát. Hơn nữa, cơ chế sử dụng anchor tăng độ phức tạp của đầu phát hiện cũng như số lượng dự đoán mỗi ảnh.

Việc chuyển YOLO sang anchor-free khá đơn giản. Mỗi đầu dự đoán, thay vì dự đoán cho ba anchor thì chỉ cần dự đoán một lần và dự đoán trực tiếp các giá trị chiều cao và chiều rộng của vật thể. Ví dụ, như đối với tập COCO thì đầu ra của mỗi đầu của YOLOX sẽ có chiều là $H \times W \times 85$ (thay vì $H \times W \times 255$). Những thay đổi này sẽ giảm số lượng tham số và GFLOPs của máy phát hiện làm tăng tốc độ của mô hình — và khá bất ngờ, nó cũng làm tăng độ chính xác.

### Multi-positive

Bên cạnh cải tiến về Anchor-free, YOLOX cũng sử dụng multi-positive để bù đắp cho sự mất cân bằng do việc thiếu anchor gây ra. Việc chỉ có một grid positive cho một vật thể sẽ làm giảm độ chính xác của mô hình. Những grid khác, nếu có thể đảm nhận tốt việc phát hiện vật thể sẽ mang lại lợi ích về gradient, và làm giảm sự mất cân bằng giữa số lượng grid positive/negative trong quá trình huấn luyện.

![Single-Positive và Multi-Positive](images/yolo_p64_img1.png)

Với kỹ thuật này, tác giả gán vùng trung tâm 3×3 thành positives. Việc sử dụng kỹ thuật này làm tăng đáng kể độ chính xác của mô hình.

### SimOTA

Phương pháp đa positive như trên để gán nhãn làm tăng đáng kể độ chính xác. Tuy nhiên, dựa trên một nghiên cứu khác của chính nhóm tác giả, một phương pháp gán nhãn tốt cần phải có bốn yếu tố:

1. Loss Function rõ ràng
2. Center Prior
3. Linh hoạt số lượng grid positive cho từng đối tượng
4. Có khả năng nhìn toàn bộ của hình ảnh thay vì cục bộ một vài phần

Phương pháp OTA mà tác giả nghiên cứu thoả mãn cả bốn yếu tố này. Do phương pháp OTA làm tăng 25% thời gian huấn luyện, tác giả sử dụng phiên bản đơn giản hơn là **SimOTA** để thu được kết quả gần tương đương.

SimOTA đầu tiên tính mức độ phù hợp của từng cặp dự đoán-nhãn, được biểu diễn bởi chi phí (cost). Chi phí giữa nhãn $g_i$ và dự đoán $p_j$ được tính như sau:

$$\text{Cost}_{ij} = L^{cls}_{ij} + \lambda \cdot L^{reg}_{ij}$$

trong đó $\lambda$ là hệ số cân bằng, $L^{cls}_{ij}$ và $L^{reg}_{ij}$ là giá trị mất mát phân loại và mất mát hồi quy giữa nhãn $g_i$ và dự đoán $p_j$.

Sau đó, với mỗi nhãn $g_i$, chúng ta chọn top $k$ dự đoán $p_j$ có giá trị mất mát ít nhất trong một vùng trung tâm cố định (ví dụ là vùng 3×3), những grid này được chọn làm những grid positive. Giá trị $k$ là khác nhau với các vật thể khác nhau.

Chiến lược gán nhãn SimOTA làm tăng đáng kể độ chính xác của mô hình so với việc sử dụng chiến lược đa positive.

### Tăng cường dữ liệu mạnh

Tác giả sử dụng **Mosaic** và **MixUp** để tăng hiệu năng của YOLOX. Sau khi áp dụng kỹ thuật tăng cường dữ liệu mạnh, việc huấn luyện trước trên tập dữ liệu ImageNet không mang lại lợi ích nữa nên tác giả huấn luyện mô hình từ đầu.

## Các phiên bản của YOLOX

YOLOX cung cấp nhiều phiên bản khác nhau để cân bằng giữa độ chính xác và tốc độ:

| Phiên bản | Tham số (M) | mAP (COCO) | FPS (GPU) | Ghi chú |
|-----------|-------------|------------|-----------|---------|
| YOLOX-Nano | 0.91 | 25.3% | 285 | Thiết bị nhúng, IoT |
| YOLOX-Tiny | 5.06 | 32.8% | 150 | Ứng dụng thời gian thực |
| YOLOX-S | 9.0 | 40.5% | 83 | Độ chính xác cao, tốc độ tốt |
| YOLOX-M | 25.3 | 46.4% | 47 | Cân bằng chính xác/tốc độ |
| YOLOX-L | 54.2 | 49.7% | 32 | Độ chính xác cao |
| YOLOX-X | 99.1 | 51.5% | 22 | Độ chính xác tối đa |

## Ưu, nhược điểm

### Ưu điểm

YOLOX cải thiện đáng kể độ chính xác nhờ sử dụng các kỹ thuật tiên tiến như chiến lược gán nhãn động SimOTA, giúp cân bằng số lượng grid positive và negative, từ đó nâng cao hiệu quả huấn luyện. Mô hình sử dụng kiến trúc backbone CSPDarknet mạnh mẽ, loại bỏ anchor box bằng cách áp dụng chiến lược anchor-free, giúp giảm độ phức tạp và tăng tính tổng quát. Các kỹ thuật tăng cường dữ liệu như Mosaic, MixUp và RandomCrop được tích hợp, cải thiện khả năng khái quát hóa. Đồng thời, YOLOX duy trì tốc độ inference nhanh, phù hợp với các ứng dụng thời gian thực.

### Nhược điểm

YOLOX yêu cầu tài nguyên phần cứng mạnh và thời gian huấn luyện lâu hơn do sử dụng các kỹ thuật phức tạp như SimOTA và dynamic k estimation. Điều này làm tăng chi phí tính toán, đặc biệt với các mô hình lớn như YOLOX-L hoặc YOLOX-X. Các cải tiến này cũng khiến mô hình khó hiểu hơn đối với người mới bắt đầu và không tương thích ngược với các phiên bản YOLO trước đó. Trong một số ứng dụng yêu cầu độ chính xác tuyệt đối, YOLOX có thể không phải lựa chọn tối ưu.
