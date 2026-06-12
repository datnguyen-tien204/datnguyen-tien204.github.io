---
title: "YOLOv12 — Attention-Centric Real-Time Object Detection"
date: "2024-05-08"
category: "Object Detection"
tags: ["YOLOv12", "Area Attention", "R-ELAN", "FlashAttention", "NeurIPS", "Object Detection"]
readTime: "10 phút đọc"
excerpt: "YOLOv12 (NeurIPS 2025) — lần đầu tiên đưa attention mechanism vào YOLO mà không đánh đổi tốc độ, nhờ Area Attention, R-ELAN và FlashAttention — đạt 55.4% mAP trên COCO."
coverImage: "https://images.unsplash.com/photo-1597733336794-12d05021d510?w=1200&q=80"
featured: false
---

## Overview

YOLOv12 được công bố vào tháng 2 năm 2025 bởi Yunjie Tian, Qixiang Ye và David Doermann, được chấp nhận tại **NeurIPS 2025**. Đây là bước ngoặt quan trọng trong dòng YOLO khi lần đầu tiên tích hợp thành công **attention mechanism** vào kiến trúc real-time detection mà không đánh đổi tốc độ inference.

Trước YOLOv12, các mô hình dựa trên attention (như Vision Transformers) thường chậm hơn đáng kể so với các mô hình CNN thuần do chi phí tính toán bậc hai $O(n^2)$ của self-attention. YOLOv12 giải quyết vấn đề này thông qua ba đổi mới kỹ thuật: **Area Attention (A²)**, **R-ELAN** và tích hợp **FlashAttention**.

## Vấn đề với Attention trong Real-time Detection

Self-attention chuẩn tính toán mối quan hệ giữa mọi cặp token trong feature map. Với feature map kích thước $H \times W$, độ phức tạp là $O((HW)^2)$. Điều này dẫn đến:

- Bottleneck băng thông bộ nhớ (HBM memory bandwidth)
- Tốc độ inference chậm hơn nhiều so với convolution
- Không phù hợp cho ứng dụng real-time

## Ba Đổi Mới Chính

### Area Attention (A²)

Thay vì tính attention trên toàn bộ feature map, A² chia feature map thành các **vùng (areas)** nhỏ hơn. Mỗi vùng tính local self-attention độc lập.

Giả sử feature map $H \times W$ được chia thành các vùng $a \times a$, độ phức tạp giảm từ $O((HW)^2)$ xuống còn:

$$O\left(\frac{H}{a} \cdot \frac{W}{a} \cdot (a^2)^2\right) = O(H \cdot W \cdot a^2)$$

Khi $a \ll HW$, đây là giảm đáng kể. Bằng cách chọn kích thước vùng phù hợp, A² duy trì đủ ngữ cảnh cục bộ trong khi giảm chi phí tính toán.

### R-ELAN (Residual Efficient Layer Aggregation Networks)

R-ELAN là cải tiến từ ELAN (YOLOv7) và E-ELAN. Điểm mới:

- **Block-level residual connections**: Thêm kết nối tắt ở cấp độ block (không chỉ layer), cải thiện luồng gradient trong quá trình huấn luyện
- Giải quyết vấn đề gradient vanishing khi stack nhiều attention block
- Tăng tính ổn định khi huấn luyện các mô hình lớn (YOLOv12-l, YOLOv12-x)

Về mặt toán học, với block thứ $k$:

$$\mathbf{x}_{k+1} = \text{ELAN}_k(\mathbf{x}_k) + \mathbf{x}_k$$

### FlashAttention

FlashAttention là thuật toán attention IO-aware, tối ưu hóa việc đọc/ghi giữa HBM (High Bandwidth Memory) và SRAM của GPU:

- Tính attention theo **tiles** (khối nhỏ) được nạp vào SRAM
- Tránh materialization toàn bộ attention matrix lên HBM
- Giảm số lần truy cập HBM từ $O(N^2)$ xuống $O(N)$

Kết quả: cùng kết quả toán học nhưng nhanh hơn đáng kể (2–4× trên GPU hiện đại).

## Kiến Trúc Tổng Quan

YOLOv12 vẫn giữ cấu trúc Backbone — Neck — Head quen thuộc:

- **Backbone**: Stack các R-ELAN blocks xen kẽ A² attention
- **Neck**: FPN + PAN với R-ELAN blocks
- **Head**: Decoupled anchor-free head (giống YOLOv8/v11)

Điểm khác biệt cốt lõi so với các phiên bản trước là backbone và neck sử dụng **attention-based blocks** thay vì CNN-only blocks, lần đầu tiên trong dòng YOLO.

## Hiệu Suất trên COCO

| Phiên bản | mAP (%) | Latency (ms) | Params (M) | FLOPs (G) |
|---|---|---|---|---|
| YOLOv12n | 40.4 | 1.60 | 2.5 | 6.0 |
| YOLOv12s | 47.6 | 2.42 | 9.1 | 19.4 |
| YOLOv12m | 52.5 | 4.27 | 19.6 | 59.8 |
| YOLOv12l | 53.8 | 5.83 | 26.5 | 82.4 |
| YOLOv12x | 55.4 | 10.38 | 59.3 | 184.6 |

So sánh với các phiên bản trước (variant-N):

| Mô hình | mAP (%) | Latency (ms) |
|---|---|---|
| YOLOv10n | 38.5 | 1.84 |
| YOLOv11n | 39.5 | 1.55 |
| **YOLOv12n** | **40.4** | **1.60** |

YOLOv12n vượt YOLOv10n +1.9% mAP và YOLOv11n +0.9% mAP ở tốc độ tương đương.

## So Sánh với RT-DETR

Một trong những điểm nổi bật là YOLOv12-S đánh bại **RT-DETR-R18** (transformer-based detector) trong khi:
- Chạy nhanh hơn **42%**
- Chỉ dùng **36%** lượng tính toán (FLOPs)
- Chỉ dùng **45%** số tham số

Điều này chứng minh rằng attention trong real-time detection không nhất thiết phải đánh đổi tốc độ.

## Ưu Điểm

- **Đột phá về attention**: Lần đầu tiên YOLO tích hợp attention mechanism thực sự mà vẫn đạt tốc độ real-time
- **A² giảm chi phí**: Attention phân vùng giảm complexity từ quadratic xuống linear theo số vùng
- **R-ELAN ổn định hóa huấn luyện**: Block residual giúp train mô hình lớn dễ hơn
- **FlashAttention**: Tận dụng phần cứng GPU hiệu quả, giảm bottleneck bộ nhớ
- **Hiệu suất state-of-the-art**: Vượt trội so với YOLOv10/v11 ở mọi scale

## Nhược Điểm

- **Phụ thuộc vào flash-attn**: Cần cài đặt `flash-attn` package, phức tạp hơn khi triển khai so với PyTorch thuần
- **Yêu cầu GPU hiện đại**: FlashAttention hoạt động tốt nhất trên Ampere GPU trở lên (A100, RTX 30xx+)
- **Kiến trúc phức tạp hơn**: A² và R-ELAN khó tùy chỉnh hơn so với C2f hay CSP block đơn giản
- **Chưa hỗ trợ đầy đủ multi-task**: So với YOLOv8/v11 framework với segmentation/pose/OBB tích hợp sẵn

## Tài Nguyên

- **Paper**: [arxiv.org/abs/2502.12524](https://arxiv.org/abs/2502.12524)
- **GitHub**: [github.com/sunsmarterjie/yolov12](https://github.com/sunsmarterjie/yolov12)
- **NeurIPS 2025**: Accepted at Neural Information Processing Systems 2025
