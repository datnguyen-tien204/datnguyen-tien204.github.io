---
title: "YOLOv5 — Hiện đại hóa YOLO trên nền PyTorch"
date: "2025-02-09"
category: "Object Detection"
tags: ["YOLO", "YOLOv5", "Ultralytics", "PyTorch", "C3 Module", "SPPF", "AutoAnchor"]
readTime: "8 phút đọc"
excerpt: "YOLOv5 của Ultralytics chuyển YOLO sang PyTorch, giới thiệu C3 module, SPPF và AutoAnchor — cung cấp 5 biến thể từ nano đến extra-large với AP lên tới 55.8%."
coverImage: "https://images.unsplash.com/photo-1776009009239-8d350a29cce1?w=1200&q=80"
featured: false
---

## Overview

YOLOv5 được phát triển bởi Glenn Jocher tại Ultralytics và phát hành vào năm 2020. Không giống như các phiên bản trước được viết bằng Darknet (framework C/C++), YOLOv5 được triển khai hoàn toàn trên PyTorch, giúp dễ dàng tích hợp với hệ sinh thái Python và cộng đồng deep learning hiện đại.

YOLOv5 không có bài báo khoa học chính thức, nhưng nhanh chóng trở thành một trong những object detector phổ biến nhất nhờ ease-of-use, tốc độ huấn luyện và inference, cùng với bộ công cụ hỗ trợ toàn diện từ Ultralytics.

YOLOv5 cung cấp 5 biến thể theo kích thước mô hình:

| Model     | mAP val (50-95) | Speed (ms) | Params (M) | FLOPs (G) |
|-----------|-----------------|------------|------------|-----------|
| YOLOv5n   | 28.0            | 45         | 1.9        | 4.5       |
| YOLOv5s   | 37.4            | 98         | 7.2        | 16.5      |
| YOLOv5m   | 45.4            | 224        | 21.2       | 49.0      |
| YOLOv5l   | 49.0            | 430        | 46.5       | 109.1     |
| YOLOv5x   | 50.7            | 766        | 86.7       | 205.7     |
| YOLOv5x6  | 55.8            | 3136       | 140.7      | 839.2     |

## Kiến trúc

YOLOv5 giữ nguyên cấu trúc ba phần Backbone — Neck — Head như YOLOv4, nhưng với các module được tối ưu hóa cho PyTorch.

### Backbone: CSPDarknet với C3 Module

YOLOv5 thay thế CSP Bottleneck của YOLOv4 bằng **C3 Module** (Cross Stage Partial với 3 Convolutions):

![So sánh C3 Module và CSPResBlock](images/yolo_p53_img1.png)

C3 Module cấu trúc như sau:

1. Đầu vào được chia thành hai nhánh.
2. **Nhánh 1**: Đi qua một Conv 1×1, sau đó qua N Bottleneck block.
3. **Nhánh 2**: Đi qua một Conv 1×1 trực tiếp (skip path).
4. Hai nhánh được Concatenate và đi qua một Conv 1×1 cuối.

$$\text{C3}(x) = \text{Conv}_{1\times1}\big(\text{Concat}[\text{Bottleneck}^N(\text{Conv}_{1\times1}(x_{1})),\ \text{Conv}_{1\times1}(x_{2})]\big)$$

So với CSP Bottleneck:
- **Ít Conv hơn**: C3 sử dụng 3 Conv thay vì 5 Conv trong CSP Bottleneck thông thường.
- **Hiệu quả hơn**: Ít tham số hơn nhưng giữ được khả năng biểu diễn tương đương.
- **Tích hợp tốt hơn với PyTorch**: Tận dụng các tối ưu hóa nội bộ của PyTorch.

### Neck: SPPF + PANet

#### SPPF (Spatial Pyramid Pooling - Fast)

YOLOv5 thay thế SPP của YOLOv4 bằng **SPPF** — phiên bản nhanh hơn của SPP:

![So sánh SPP và SPPF](images/yolo_p54_img1.png)

- **SPP**: Áp dụng 3 MaxPool song song với kernel size 5×5, 9×9, 13×13, sau đó concatenate.
- **SPPF**: Áp dụng MaxPool 5×5 tuần tự 3 lần, sau đó concatenate tất cả kết quả trung gian.

Hai phương pháp cho output tương đương nhưng SPPF nhanh hơn gần 2 lần vì các phép tính được thực hiện tuần tự thay vì song song, tận dụng được memory cache tốt hơn.

#### PANet

Giống YOLOv4, YOLOv5 sử dụng PANet với Concatenation (thay vì Addition trong PANet gốc) để kết hợp feature maps.

## Data Augmentation

YOLOv5 sử dụng một pipeline augmentation mạnh mẽ:

### Mosaic Augmentation

Kế thừa từ YOLOv4, ghép 4 ảnh thành một ảnh huấn luyện duy nhất:

![Mosaic Augmentation](images/yolo_p54_img2.png)

### Copy-Paste Augmentation

Sao chép các đối tượng từ ảnh này và dán vào ảnh khác một cách ngẫu nhiên:

![Copy-Paste Augmentation](images/yolo_p55_img1.png)

- Tăng tần suất xuất hiện của các đối tượng hiếm trong tập huấn luyện.
- Tạo ra các tình huống mới như đối tượng bị che khuất một phần (occlusion).
- Đặc biệt hiệu quả cho các bài toán instance segmentation.

### Random Affine

Áp dụng các biến đổi affine ngẫu nhiên bao gồm xoay, cắt (shear), co giãn và dịch chuyển:

![Random Affine Transformation](images/yolo_p55_img2.png)

Các tham số điển hình:
- Rotation: ±degrees
- Translation: ±translate (fraction of image size)
- Scale: scale range
- Shear: ±shear degrees

### MixUp Augmentation

Pha trộn hai ảnh và nhãn tương ứng theo một tỷ lệ $\lambda$ được lấy ngẫu nhiên từ Beta distribution:

![MixUp Augmentation](images/yolo_p55_img3.png)

$$\tilde{x} = \lambda x_i + (1-\lambda) x_j$$
$$\tilde{y} = \lambda y_i + (1-\lambda) y_j$$

Trong đó $\lambda \sim \text{Beta}(\alpha, \alpha)$. YOLOv5 sử dụng MixUp ở cuối pipeline augmentation với xác suất thấp.

## AutoAnchor

YOLOv5 giới thiệu **AutoAnchor** — cơ chế tự động tối ưu hóa anchor boxes cho dataset cụ thể:

1. **Kiểm tra anchor fitness**: Đánh giá anchor boxes mặc định trên dataset bằng cách tính best possible recall (BPR) — tỷ lệ ground truth boxes có thể được match với ít nhất một anchor.

2. **Tự động chạy lại K-means**: Nếu BPR < 0.98, hệ thống tự động chạy K-means clustering (với k=9) trên tất cả bounding boxes trong dataset để tìm ra anchor boxes phù hợp hơn.

3. **Evolutionary optimization**: Sau K-means, áp dụng thêm genetic algorithm để tinh chỉnh anchor sizes.

$$\text{BPR} = \frac{1}{N_{gt}} \sum_{i=1}^{N_{gt}} \mathbb{1}\left[\max_j \text{IoU}(b_i^{gt}, a_j) > \theta\right]$$

Với $\theta = 0.5$ là ngưỡng IoU để một anchor được xem là "match" với ground truth.

## Training Features

### Auto Learning Rate Scheduling

YOLOv5 sử dụng kết hợp:
- **Warmup**: Linear warmup trong 3 epoch đầu.
- **Cosine LR**: Cosine annealing sau warmup.

### Exponential Moving Average (EMA)

YOLOv5 duy trì một EMA model trong suốt quá trình huấn luyện:

$$\theta_{\text{EMA}} \leftarrow \alpha \cdot \theta_{\text{EMA}} + (1-\alpha) \cdot \theta_{\text{model}}$$

EMA model thường cho kết quả tốt hơn model cuối cùng vì nó là trung bình của nhiều checkpoint, giảm thiểu noise trong quá trình huấn luyện.

### Multi-scale Training

Huấn luyện với kích thước ảnh ngẫu nhiên trong khoảng $[\text{imgsz} \times 0.5, \text{imgsz} \times 1.5]$, được làm tròn đến bội số của 32.

## Loss Function

YOLOv5 sử dụng:

- **Objectness Loss**: Binary Cross-Entropy với label smoothing.
- **Classification Loss**: Binary Cross-Entropy với label smoothing (multi-label như YOLOv3).
- **Box Loss**: CIoU Loss (kế thừa từ YOLOv4).

$$\mathcal{L} = \lambda_{\text{box}} \mathcal{L}_{\text{CIoU}} + \lambda_{\text{obj}} \mathcal{L}_{\text{obj}} + \lambda_{\text{cls}} \mathcal{L}_{\text{cls}}$$

Các hệ số mặc định: $\lambda_{\text{box}} = 0.05$, $\lambda_{\text{obj}} = 1.0$, $\lambda_{\text{cls}} = 0.5$.

## Export và Deployment

Một điểm mạnh lớn của YOLOv5 là hỗ trợ export sang nhiều định dạng:

- **ONNX**: Tương thích với nhiều inference framework.
- **TensorRT**: Tối ưu cho NVIDIA GPU.
- **CoreML**: Triển khai trên thiết bị Apple.
- **TFLite / TF.js**: Triển khai trên thiết bị mobile và web.
- **OpenVINO**: Tối ưu cho Intel hardware.

## Ưu, nhược điểm

### Ưu điểm

- Triển khai trên PyTorch giúp dễ dàng tích hợp với hệ sinh thái Python hiện đại.
- Cung cấp 5 biến thể (nano đến extra-large) phù hợp với nhiều yêu cầu về tốc độ và độ chính xác.
- AutoAnchor tự động tối ưu hóa anchor cho dataset mới, giảm công sức thiết lập.
- Pipeline augmentation mạnh mẽ (Mosaic, Copy-Paste, MixUp) cải thiện đáng kể độ chính xác.
- Công cụ export đa nền tảng tốt, dễ dàng triển khai production.
- Cộng đồng lớn và tài liệu phong phú từ Ultralytics.

### Nhược điểm

- Không có bài báo khoa học chính thức, gây tranh cãi trong cộng đồng nghiên cứu.
- Vẫn sử dụng anchor-based detection (anchor-free được giới thiệu từ YOLOv6 trở đi).
- Hiệu suất trên đối tượng rất nhỏ vẫn còn hạn chế so với các phương pháp chuyên biệt.
- YOLOv5n và YOLOv5s có độ chính xác thấp hơn đáng kể so với các biến thể lớn hơn.
