---
title: "YOLOv2 (YOLO9000) — Nhanh hơn, mạnh hơn, tốt hơn"
date: "2024-10-03"
category: "Object Detection"
tags: ["YOLO", "YOLOv2", "YOLO9000", "Darknet-19", "Anchor Box", "Batch Normalization"]
readTime: "7 phút đọc"
excerpt: "YOLOv2 mở rộng YOLOv1 với Batch Normalization, anchor boxes, K-means clustering và Darknet-19 backbone — mở rộng khả năng phát hiện lên hơn 9000 đối tượng."
coverImage: "https://images.unsplash.com/photo-1605546290557-ff57ffe5abcc?w=1200&q=80"
featured: false
---

## Overview

YOLOv2 (còn được gọi là YOLO9000) là phiên bản thứ hai của thuật toán YOLO, được giới thiệu bởi Joseph Redmon và Ali Farhadi vào năm 2016. YOLOv2 được thiết kế nhằm cải thiện đáng kể hiệu suất và tốc độ so với YOLOv1, đồng thời mở rộng khả năng phát hiện lên hơn 9000 loại đối tượng khác nhau — đó là lý do tên gọi YOLO9000.

## Các cải tiến chính

YOLOv2 giới thiệu một loạt các cải tiến kỹ thuật so với YOLOv1:

### Batch Normalization

- Thêm Batch Normalization vào sau tất cả các lớp Convolutional, giúp ổn định quá trình huấn luyện và tăng tốc hội tụ.
- Loại bỏ Dropout vì Batch Normalization đã đóng vai trò như một bộ điều chuẩn (regularizer).
- Cải thiện mAP khoảng 2%.

### High Resolution Classifier

- YOLOv1 huấn luyện classifier ở độ phân giải 224×224, sau đó tăng lên 448×448 khi detection.
- YOLOv2 fine-tune classifier ở độ phân giải 448×448 trong 10 epoch trước khi chuyển sang detection, giúp mạng thích nghi tốt hơn với độ phân giải cao.
- Cải thiện mAP khoảng 4%.

### Anchor Boxes (Convolutional With Anchor Boxes)

- Thay vì dự đoán trực tiếp tọa độ Bounding Box như YOLOv1, YOLOv2 sử dụng các Anchor Box (hộp neo) được định nghĩa trước.
- Loại bỏ các lớp Fully Connected và sử dụng Anchor Box để dự đoán Bounding Box.
- Mỗi Anchor Box đại diện cho một hình dạng và kích thước đặc trưng, giúp mô hình học được các tỷ lệ khác nhau của đối tượng dễ dàng hơn.
- Thay đổi kích thước đầu vào từ 448×448 xuống 416×416 để feature map cuối cùng có kích thước lẻ (13×13), từ đó có một cell chính giữa để phát hiện các đối tượng lớn nằm giữa ảnh.

### Dimension Clusters (K-means Clustering)

- Thay vì chọn kích thước Anchor Box thủ công, YOLOv2 sử dụng K-means clustering trên tập dữ liệu huấn luyện để tự động tìm ra các kích thước Anchor Box tối ưu.
- Sử dụng IoU-based distance thay vì Euclidean distance để đảm bảo các cluster phản ánh đúng chất lượng overlap của bounding box.
- Chọn k=5 anchor boxes để cân bằng giữa độ phức tạp và recall.

### Direct Location Prediction

- YOLOv1 dự đoán offset tọa độ trực tiếp, không có ràng buộc nào, dẫn đến việc mạng không ổn định trong giai đoạn đầu huấn luyện.
- YOLOv2 dự đoán tọa độ tương đối so với vị trí của grid cell thông qua hàm sigmoid, đảm bảo giá trị luôn nằm trong khoảng [0, 1]:

$$b_x = \sigma(t_x) + c_x$$
$$b_y = \sigma(t_y) + c_y$$
$$b_w = p_w e^{t_w}$$
$$b_h = p_h e^{t_h}$$

Trong đó $c_x$, $c_y$ là tọa độ góc trên trái của cell, $p_w$, $p_h$ là kích thước prior của anchor box.

### Fine-Grained Features (Passthrough Layer)

- Thêm một Passthrough Layer để kết hợp feature map ở độ phân giải cao hơn (26×26) với feature map ở độ phân giải thấp hơn (13×13).
- Tương tự như skip connections trong ResNet, giúp mô hình phát hiện tốt hơn các đối tượng nhỏ.
- Feature map 26×26×512 được reshape thành 13×13×2048 và concatenate với feature map 13×13.

### Multi-Scale Training

- YOLOv2 được huấn luyện với nhiều kích thước ảnh đầu vào khác nhau (từ 320×320 đến 608×608), mỗi 10 batch thay đổi kích thước một lần.
- Giúp mô hình học được cách phát hiện đối tượng ở nhiều tỷ lệ khác nhau.
- Ở kích thước đầu vào nhỏ (288×288), YOLOv2 chạy được ở hơn 90 FPS với mAP gần bằng Fast R-CNN.

## Backbone: Darknet-19

YOLOv2 sử dụng Darknet-19 làm backbone, gồm 19 lớp Convolutional và 5 lớp MaxPooling:

| Type          | Filters | Size/Stride | Output      |
|---------------|---------|-------------|-------------|
| Convolutional | 32      | 3×3         | 224×224     |
| Maxpool       |         | 2×2/2       | 112×112     |
| Convolutional | 64      | 3×3         | 112×112     |
| Maxpool       |         | 2×2/2       | 56×56       |
| Convolutional | 128     | 3×3         | 56×56       |
| Convolutional | 64      | 1×1         | 56×56       |
| Convolutional | 128     | 3×3         | 56×56       |
| Maxpool       |         | 2×2/2       | 28×28       |
| Convolutional | 256     | 3×3         | 28×28       |
| Convolutional | 128     | 1×1         | 28×28       |
| Convolutional | 256     | 3×3         | 28×28       |
| Maxpool       |         | 2×2/2       | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Convolutional | 256     | 1×1         | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Convolutional | 256     | 1×1         | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Maxpool       |         | 2×2/2       | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 512     | 1×1         | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 512     | 1×1         | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 1000    | 1×1         | 7×7         |
| Avgpool       |         | Global      | 1000        |
| Softmax       |         |             |             |

## YOLO9000

YOLO9000 mở rộng YOLOv2 bằng cách sử dụng một kỹ thuật gọi là **WordTree** — kết hợp dữ liệu từ ImageNet (classification) và COCO (detection) để huấn luyện đồng thời. WordTree tổ chức các nhãn theo cấu trúc phân cấp dựa trên WordNet, cho phép mô hình học được mối quan hệ giữa các class và dự đoán trên hơn 9000 loại đối tượng.

## Ưu, nhược điểm

### Ưu điểm

- Cải thiện đáng kể so với YOLOv1 nhờ Batch Normalization, Anchor Box và Multi-Scale Training.
- Darknet-19 nhẹ hơn VGG-16 (8.52 tỷ phép tính so với 30.69 tỷ) nhưng vẫn đạt độ chính xác cao trên ImageNet.
- Khả năng phát hiện đa tỷ lệ với Multi-Scale Training giúp mô hình linh hoạt hơn.
- YOLO9000 có thể phát hiện hơn 9000 loại đối tượng, vượt xa các detector thông thường.

### Nhược điểm

- Vẫn gặp khó khăn với các đối tượng nhỏ, mặc dù Passthrough Layer đã cải thiện phần nào.
- Kiến trúc Backbone chưa tận dụng được các kỹ thuật hiện đại như Residual Connection.
- Hiệu suất phát hiện của YOLO9000 trên các lớp chỉ có trong ImageNet (không có trong COCO) còn hạn chế.
