---
title: "YOLOv3 — Phát hiện đa tỷ lệ với Darknet-53"
date: "2024-10-06"
category: "Object Detection"
tags: ["YOLO", "YOLOv3", "Darknet-53", "Multi-scale", "FPN", "Object Detection"]
readTime: "9 phút đọc"
excerpt: "YOLOv3 nâng cấp với backbone Darknet-53, dự đoán đa tỷ lệ ở 3 kích thước lưới khác nhau và phân loại đa nhãn — đạt AP 36.2% với 20 FPS trên COCO."
coverImage: "https://images.unsplash.com/photo-1615213725141-d3172b0f0c03?w=1200&q=80"
featured: false
---

## Overview

YOLOv3 là phiên bản thứ ba của thuật toán YOLO, được giới thiệu bởi Joseph Redmon và Ali Farhadi vào năm 2018. YOLOv3 cải tiến đáng kể so với YOLOv2 thông qua việc sử dụng backbone mạnh hơn (Darknet-53), dự đoán đa tỷ lệ ở 3 kích thước lưới khác nhau, và thay đổi cơ chế phân loại sang multi-label classification. Mô hình đạt AP 36.2% với tốc độ 20 FPS trên tập dữ liệu COCO.

## Các cải tiến chính

### Multi-Scale Predictions (Dự đoán đa tỷ lệ)

YOLOv3 thực hiện dự đoán ở 3 tỷ lệ khác nhau, lấy cảm hứng từ kiến trúc Feature Pyramid Network (FPN):

- **y1** (lưới lớn — 13×13): Phát hiện các đối tượng lớn. Sử dụng 3 anchor boxes lớn nhất.
- **y2** (lưới trung — 26×26): Phát hiện các đối tượng cỡ vừa. Sử dụng 3 anchor boxes trung bình. Feature map được upsampled từ y1 và concatenate với feature map 26×26 từ backbone.
- **y3** (lưới nhỏ — 52×52): Phát hiện các đối tượng nhỏ. Sử dụng 3 anchor boxes nhỏ nhất. Feature map được upsampled từ y2 và concatenate với feature map 52×52 từ backbone.

Mỗi tỷ lệ dự đoán 3 bounding box trên mỗi cell, với mỗi bounding box có $4 + 1 + C$ giá trị (tọa độ, confidence, và C class scores).

![Kiến trúc YOLOv3 với dự đoán đa tỷ lệ](images/yolo_p44_img1.png)

### Multi-Label Classification

- YOLOv2 sử dụng Softmax cho classification, giả định mỗi object chỉ thuộc một class.
- YOLOv3 thay thế Softmax bằng các hàm Sigmoid độc lập cho từng class, cho phép một object thuộc nhiều class cùng lúc (multi-label classification).
- Điều này đặc biệt hữu ích khi các class có thể overlap, ví dụ: "người" và "phụ nữ".

### Darknet-53 Backbone

YOLOv3 nâng cấp backbone từ Darknet-19 lên Darknet-53, sử dụng Residual Connections (tương tự ResNet) để huấn luyện mạng sâu hơn hiệu quả hơn.

## Backbone: Darknet-53

Darknet-53 gồm 53 lớp Convolutional với các Residual Block:

| Layer         | Filters | Size   | Repeat | Output Size |
|---------------|---------|--------|--------|-------------|
| Convolutional | 32      | 3×3    | 1      | 256×256     |
| Convolutional | 64      | 3×3/2  | 1      | 128×128     |
| Residual      |         |        | 1×     | 128×128     |
| Convolutional | 128     | 3×3/2  | 1      | 64×64       |
| Residual      |         |        | 2×     | 64×64       |
| Convolutional | 256     | 3×3/2  | 1      | 32×32       |
| Residual      |         |        | 8×     | 32×32       |
| Convolutional | 512     | 3×3/2  | 1      | 16×16       |
| Residual      |         |        | 8×     | 16×16       |
| Convolutional | 1024    | 3×3/2  | 1      | 8×8         |
| Residual      |         |        | 4×     | 8×8         |
| Avgpool       |         | Global | 1      | 1×1         |
| Connected     |         |        | 1      | 1000        |
| Softmax       |         |        |        |             |

Mỗi Residual Block gồm hai lớp Convolutional (1×1 và 3×3) với skip connection. So sánh hiệu suất trên ImageNet:

- **Darknet-53**: Top-1 accuracy 77.2%, Top-5 accuracy 93.8% với 2 tỷ phép tính/giây
- **ResNet-101**: Top-1 accuracy 77.1% với 1.51 tỷ phép tính/giây (chậm hơn 1.5×)
- **ResNet-152**: Top-1 accuracy 77.6% với 1.09 tỷ phép tính/giây (chậm hơn 2×)

Darknet-53 đạt hiệu suất tương đương ResNet-152 nhưng nhanh hơn gấp đôi.

## Kiến trúc tổng thể: Backbone, Neck, Head

![Kiến trúc tổng thể YOLOv3](images/yolo_p45_img1.png)

### Backbone

Darknet-53 đóng vai trò là backbone — trích xuất các đặc trưng (features) từ ảnh đầu vào. Ba feature map ở các tỷ lệ khác nhau được trích xuất từ backbone:

- Feature map 52×52 (sau Residual ×8 với 256 filters)
- Feature map 26×26 (sau Residual ×8 với 512 filters)
- Feature map 13×13 (sau Residual ×4 với 1024 filters)

### Neck

Neck chịu trách nhiệm tổng hợp thông tin từ các tầng khác nhau của backbone. YOLOv3 sử dụng FPN-like structure:

- Feature map 13×13 được xử lý qua một loạt các lớp Convolutional để tạo ra đầu ra y1 (dự đoán đối tượng lớn).
- Feature map 13×13 được upsampled (×2) thành 26×26 và concatenate với feature map 26×26 từ backbone, sau đó xử lý để tạo ra đầu ra y2 (dự đoán đối tượng vừa).
- Feature map 26×26 được upsampled (×2) thành 52×52 và concatenate với feature map 52×52 từ backbone, sau đó xử lý để tạo ra đầu ra y3 (dự đoán đối tượng nhỏ).

### Head

Head thực hiện dự đoán cuối cùng tại mỗi tỷ lệ. Với ảnh đầu vào 416×416 và C class:

- **y1**: Tensor $13 \times 13 \times 3 \times (4 + 1 + C)$
- **y2**: Tensor $26 \times 26 \times 3 \times (4 + 1 + C)$
- **y3**: Tensor $52 \times 52 \times 3 \times (4 + 1 + C)$

## Anchor Boxes trong YOLOv3

YOLOv3 sử dụng K-means clustering (k=9) để tìm 9 anchor boxes, phân chia đều cho 3 tỷ lệ dự đoán. Ví dụ trên COCO:

- **Anchor nhỏ** (cho 52×52): (10×13), (16×30), (33×23)
- **Anchor trung** (cho 26×26): (30×61), (62×45), (59×119)
- **Anchor lớn** (cho 13×13): (116×90), (156×198), (373×326)

## Hiệu suất

Trên tập dữ liệu COCO:

| Model         | AP    | AP50  | AP75  | APS   | APM   | APL   | FPS |
|---------------|-------|-------|-------|-------|-------|-------|-----|
| SSD321        | 28.0  | 45.4  | 29.3  | 6.0   | 28.3  | 49.8  | 61  |
| DSSD321       | 28.0  | 46.1  | 29.2  | 7.4   | 28.1  | 47.6  | 46  |
| SSD513        | 31.2  | 50.4  | 33.3  | 10.2  | 34.5  | 49.8  | 19  |
| DSSD513       | 33.2  | 53.3  | 35.2  | 13.0  | 35.4  | 51.1  | 5.5 |
| RetinaNet     | 39.1  | 59.1  | 42.3  | 21.8  | 42.7  | 50.2  | 5   |
| **YOLOv3-608** | **33.0** | **57.9** | **34.4** | **18.3** | **35.4** | **41.9** | **20** |

YOLOv3 đạt AP 36.2% ở cấu hình 608×608 với tốc độ xử lý vượt trội so với các phương pháp có độ chính xác tương đương.

## Ưu, nhược điểm

### Ưu điểm

- Dự đoán đa tỷ lệ giúp phát hiện tốt các đối tượng ở nhiều kích thước khác nhau, đặc biệt là đối tượng nhỏ.
- Darknet-53 với Residual Connections cho phép huấn luyện mạng sâu hơn hiệu quả hơn.
- Multi-label classification với Sigmoid cho phép xử lý các class có thể overlap.
- Tốc độ xử lý vẫn đủ nhanh cho nhiều ứng dụng thực tế (20 FPS ở 608×608).

### Nhược điểm

- Hiệu suất trên các đối tượng nhỏ (APS = 18.3%) vẫn còn thấp hơn so với các phương pháp như RetinaNet.
- Kiến trúc phức tạp hơn YOLOv1 và YOLOv2, khó tùy chỉnh hơn.
- Chưa sử dụng các kỹ thuật augmentation và regularization tiên tiến được áp dụng ở các phiên bản sau.
