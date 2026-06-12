---
title: "YOLOv11 — C3k2, C2PSA và Multi-task Vision Framework"
date: "2024-04-07"
category: "Object Detection"
tags: ["YOLOv11", "C3k2", "C2PSA", "Ultralytics", "Multi-task", "Object Detection"]
readTime: "8 phút đọc"
excerpt: "YOLOv11 (2024, Ultralytics) — tiến hóa framework all-in-one với C3k2 block, C2PSA attention, hỗ trợ 5 tác vụ vision: detection, segmentation, pose, classification và OBB."
featured: false
coverImage: "https://images.unsplash.com/photo-1644325349124-d1756b79dd42?w=1200&q=80"
---

## Tổng quan

YOLOv11 được Ultralytics phát hành vào tháng 9 năm 2024. Đây là phiên bản kế tiếp của YOLOv8, tập trung vào việc cải thiện kiến trúc backbone và neck, đồng thời mở rộng hỗ trợ đa tác vụ (multi-task). YOLOv11 duy trì tính nhất quán với hệ sinh thái Ultralytics, cho phép chuyển đổi linh hoạt giữa các tác vụ mà không cần thay đổi nhiều code.

## C3k2 Module

C3k2 là module backbone chính của YOLOv11, là biến thể cải tiến của C2f (YOLOv8).

- C3k2 sử dụng **hai convolution nhỏ** thay vì một convolution lớn trong mỗi bottleneck, tăng tính phi tuyến và khả năng bắt đặc trưng.
- Tham số `k` điều chỉnh kernel size: `k=True` (mặc định) dùng kernel lớn cho receptive field rộng hơn, `k=False` dùng kernel 3×3 thông thường.
- So với C2f (YOLOv8): C3k2 có khả năng bắt ngữ cảnh tốt hơn với số lượng tham số tương đương hoặc ít hơn ở một số cấu hình.

Cấu trúc tổng quan của C3k2:

```
Input → Split → [Bottleneck × n (C3k)] + Identity → Concat → Conv → Output
```

## C2PSA Block

**Cross Stage Partial with Position-Sensitive Attention (C2PSA)** được đặt sau SPPF trong backbone:

- Tích hợp **Position-Sensitive Attention** giúp mô hình tập trung vào các vùng không gian quan trọng trong feature map.
- Thay thế cho SPPF đơn thuần trong YOLOv8, bổ sung khả năng chú ý vào vị trí.
- Attention score được tính theo cơ chế scaled dot-product attention:

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

Với $Q$, $K$, $V$ được tạo ra từ feature map sau SPPF, và $d_k$ là chiều của key vector.

## Kiến trúc tổng quan

| Thành phần | Chi tiết |
|---|---|
| Backbone | CSPDarknet với C3k2 blocks + SPPF + C2PSA |
| Neck | FPN+PAN với C3k2 blocks |
| Head | Decoupled anchor-free (giống YOLOv8) |

- **Backbone**: Các C3k2 block thay thế C2f ở tất cả các stage, SPPF giữ nguyên, C2PSA được thêm vào sau SPPF.
- **Neck**: FPN (Feature Pyramid Network) + PAN (Path Aggregation Network) với C3k2 thay vì C2f.
- **Head**: Decoupled head anchor-free kế thừa từ YOLOv8 — tách nhánh classification và regression.

## Hỗ trợ đa tác vụ

YOLOv11 là framework all-in-one hỗ trợ 5 tác vụ vision:

| Tác vụ | Mô tả |
|---|---|
| Detection | Phát hiện đối tượng chuẩn (bounding box + class) |
| Segmentation | Instance segmentation (mask cho từng đối tượng) |
| Pose | Keypoint/skeleton estimation (ước tính tư thế) |
| Classification | Image classification (phân loại ảnh) |
| OBB | Oriented Bounding Box (cho ảnh vệ tinh, góc xoay tùy ý) |

## Các phiên bản YOLOv11

| Phiên bản | Tham số (M) | FLOPs (G) | COCO AP (%) |
|---|---|---|---|
| YOLOv11n | 2.6 | 6.5 | 39.5 |
| YOLOv11s | 9.4 | 21.5 | 47.0 |
| YOLOv11m | 20.1 | 68.0 | 51.5 |
| YOLOv11l | 25.3 | 86.9 | 53.4 |
| YOLOv11x | 56.9 | 194.9 | 54.7 |

Benchmark trên COCO val2017, input size 640×640.

## So sánh với YOLOv8

| Metric | YOLOv8x | YOLOv11m | YOLOv11x |
|---|---|---|---|
| Tham số (M) | 68.2 | 20.1 | 56.9 |
| AP (%) | 53.9 | 51.5 | 54.7 |
| FLOPs (G) | 257.8 | 68.0 | 194.9 |

YOLOv11m đạt 51.5% AP với chỉ 20.1M tham số, so với YOLOv8x cần 68.2M tham số để đạt 53.9% AP — hiệu quả tham số cải thiện đáng kể.

## Ưu điểm

- **Framework all-in-one** hỗ trợ 5 tác vụ trong một codebase thống nhất.
- **C3k2 hiệu quả hơn C2f** ở một số benchmark về tỷ lệ tham số/độ chính xác.
- **C2PSA** cải thiện khả năng tập trung vào vùng quan trọng, đặc biệt hữu ích khi đối tượng nhỏ.
- **OBB support** mở rộng ứng dụng sang ảnh vệ tinh, ảnh trên không (aerial images).
- Tích hợp tốt với hệ sinh thái Ultralytics (Ultralytics HUB, export ONNX/TRT).

## Nhược điểm

- YOLOv11m (51.5% AP) tương đương YOLOv8x (53.9%) ít tham số hơn nhưng **cải thiện chưa đột phá** về độ chính xác tuyệt đối.
- **OBB và Pose** vẫn cần dữ liệu đặc thù cho từng domain — không thể dùng COCO pretrained trực tiếp.
- C2PSA thêm độ phức tạp kiến trúc so với SPPF đơn thuần — khó customize hơn.
