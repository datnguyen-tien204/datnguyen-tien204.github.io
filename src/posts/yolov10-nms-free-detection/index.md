---
title: "YOLOv10 — NMS-Free End-to-End Detection"
date: "2024-03-26"
category: "Object Detection"
tags: ["YOLOv10", "NMS-free", "Dual Assignment", "Object Detection", "Tsinghua"]
readTime: "9 phút đọc"
excerpt: "YOLOv10 (2024, Tsinghua University) — loại bỏ NMS khỏi inference bằng Dual Label Assignment, giảm độ trễ đáng kể trong khi duy trì độ chính xác cạnh tranh."
featured: false
coverImage: "https://images.unsplash.com/photo-1701613138283-8ae971982fbd?w=1200&q=80"
---

## Tổng quan

YOLOv10 được công bố vào tháng 5 năm 2024 bởi nhóm nghiên cứu từ Đại học Tsinghua. Vấn đề cốt lõi mà YOLOv10 giải quyết là sự phụ thuộc vào NMS (Non-Maximum Suppression) sau giai đoạn inference, vốn gây ra độ trễ đáng kể và làm phức tạp pipeline triển khai. YOLOv10 đề xuất cơ chế **Dual Label Assignment** để đạt được NMS-free detection.

## Vấn đề với NMS

NMS là bước hậu xử lý loại bỏ các bounding box trùng lặp. Tuy nhiên, NMS gặp phải các hạn chế sau:

1. **Tăng độ trễ inference** — NMS chạy tuần tự sau khi mô hình đã dự đoán, thêm thời gian xử lý đáng kể.
2. **Phụ thuộc vào ngưỡng IoU** cần tinh chỉnh thủ công cho từng bài toán.
3. **Khó tối ưu end-to-end** — NMS không khả vi (non-differentiable), không thể huấn luyện cùng mạng chính.

## Dual Label Assignment

YOLOv10 giải quyết vấn đề NMS bằng cách sử dụng hai chiến lược gán nhãn song song trong quá trình huấn luyện:

### One-to-Many (O2M) Assignment

- Mỗi ground-truth được gán cho **nhiều anchor** trong quá trình huấn luyện.
- Tạo ra gradient phong phú, giúp mô hình hội tụ nhanh hơn.
- Nhánh O2M head chỉ được sử dụng trong training, không dùng khi inference.

### One-to-One (O2O) Assignment

- Mỗi ground-truth chỉ được gán cho **một anchor duy nhất**.
- Loại bỏ hoàn toàn nhu cầu NMS trong giai đoạn inference.
- Nhánh O2O head là nhánh được sử dụng khi inference.

Hai nhánh head được huấn luyện đồng thời: O2M head cung cấp gradients phong phú cho backbone/neck học tốt, O2O head học cách đưa ra dự đoán không trùng lặp.

## Kiến trúc mạng

### Backbone — Rank-Guided Block Design (RGD)

YOLOv10 sử dụng CSP-Darknet cải tiến với **Rank-Guided Block Design**: phân tích mức độ redundancy của từng stage để tự động điều chỉnh độ sâu phù hợp, tránh phân bổ tài nguyên dư thừa vào các stage ít quan trọng.

### Neck — Gold-YOLO inspired

Neck tích hợp thông tin toàn cục tốt hơn, kết hợp feature từ nhiều scale hiệu quả hơn so với FPN+PAN truyền thống.

### Các module hiệu quả

- **Spatial-Channel Decoupled Downsampling (SCDown)**: Tách biệt spatial downsampling và channel transformation, giảm FLOPs mà không mất thông tin.
- **Lightweight Classification Head**: Giảm tham số ở nhánh classification vì phân loại ít phức tạp hơn regression bounding box.
- **Large Kernel Convolution**: Mở rộng receptive field hiệu quả, bắt được ngữ cảnh rộng hơn với chi phí thấp.

## Các phiên bản YOLOv10

| Phiên bản | Tham số (M) | FLOPs (G) | AP (%) | Độ trễ (ms) |
|---|---|---|---|---|
| YOLOv10-N | 2.3 | 6.7 | 38.5 | 1.84 |
| YOLOv10-S | 7.2 | 21.6 | 46.3 | 2.49 |
| YOLOv10-M | 15.4 | 59.1 | 51.1 | 4.74 |
| YOLOv10-B | 19.1 | 92.0 | 52.7 | 5.74 |
| YOLOv10-L | 24.4 | 120.3 | 53.2 | 7.28 |
| YOLOv10-X | 29.5 | 160.4 | 54.4 | 10.70 |

Tất cả độ trễ được đo trên T4 GPU với TensorRT, không sử dụng NMS. Benchmark trên COCO val2017.

## Ưu điểm

- **Loại bỏ hoàn toàn NMS** khỏi inference pipeline — đơn giản hóa triển khai.
- **Độ trễ thấp hơn** so với các mô hình cùng mức độ chính xác khi so sánh end-to-end latency.
- **Dual assignment** đảm bảo cả gradient phong phú (O2M) lẫn inference đơn giản (O2O).
- **RGD** giúp phân bổ tài nguyên tốt hơn so với kiến trúc cố định.

## Nhược điểm

- **O2O assignment phức tạp hơn** so với anchor-free truyền thống, cần kiến trúc head kép trong huấn luyện.
- **Cần kiến trúc head kép**: tăng bộ nhớ và thời gian huấn luyện so với single-head YOLO.
- **Hỗ trợ tác vụ hạn chế**: YOLOv10 chưa hỗ trợ đầy đủ segmentation, pose estimation như YOLOv8/v11 — chủ yếu tập trung vào object detection.
- Không phải tất cả framework triển khai đều hỗ trợ NMS-free inference native.
