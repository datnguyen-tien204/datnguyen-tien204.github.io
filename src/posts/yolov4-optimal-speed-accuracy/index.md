---
title: "YOLOv4 — Cân bằng tối ưu giữa tốc độ và độ chính xác"
date: "2024-12-30"
category: "Object Detection"
tags: ["YOLO", "YOLOv4", "CSPDarknet", "PANet", "SPP", "BoF", "BoS"]
readTime: "12 phút đọc"
excerpt: "YOLOv4 tổng hợp hàng chục kỹ thuật tiên tiến — CSPDarknet53, PANet, SPP, Mosaic augmentation, CIoU loss — tạo ra detector tối ưu chạy trên GPU thông thường."
coverImage: "https://images.unsplash.com/photo-1584116450724-188dc765968f?w=1200&q=80"
featured: false
---

## Overview

YOLOv4 được giới thiệu bởi Alexey Bochkovskiy, Chien-Yao Wang và Hong-Yuan Mark Liao vào năm 2020. Đây là bước ngoặt quan trọng khi Joseph Redmon — tác giả ban đầu của YOLO — ngừng phát triển do lo ngại về tác động xã hội của công nghệ nhận diện đối tượng. YOLOv4 tổng hợp một cách có hệ thống hàng chục kỹ thuật tiên tiến từ cộng đồng nghiên cứu, tạo ra một detector tối ưu có thể chạy trên GPU thông thường (như NVIDIA V100), đạt AP 43.5% trên COCO với tốc độ 65 FPS.

Bài báo YOLOv4 phân loại các kỹ thuật thành hai nhóm:

- **Bag of Freebies (BoF)**: Các kỹ thuật chỉ tăng chi phí huấn luyện mà không ảnh hưởng đến tốc độ inference.
- **Bag of Specials (BoS)**: Các kỹ thuật làm tăng nhẹ chi phí inference nhưng cải thiện đáng kể độ chính xác.

## Kiến trúc tổng thể

![Kiến trúc tổng thể YOLOv4](images/yolo_p48_img1.png)

YOLOv4 sử dụng kiến trúc ba phần Backbone — Neck — Head:

- **Backbone**: CSPDarknet-53
- **Neck**: SPP + PANet
- **Head**: YOLOv3 Head (dự đoán đa tỷ lệ)

## Backbone: CSPDarknet-53

### Cross Stage Partial Network (CSP)

CSPNet được thiết kế để giải quyết vấn đề tính toán trùng lặp trong các kiến trúc mạng lớn. Ý tưởng cốt lõi là chia feature map đầu vào thành hai nhánh:

- **Nhánh 1**: Đi qua các Dense Block / Residual Block thông thường.
- **Nhánh 2**: Đi thẳng qua kết nối tắt (skip connection).

Sau đó hai nhánh được concatenate lại. Điều này giảm thiểu sự tính toán trùng lặp về gradient, giúp tăng tốc độ học và giảm lượng bộ nhớ cần thiết.

![CSPBlock trong CSPDarknet-53](images/yolo_p47_img1.png)

CSPDarknet-53 áp dụng CSP vào từng stage của Darknet-53:

$$\mathbf{x}_{k+1} = H_k(\mathbf{x}_k) + f(\mathbf{x}_0)$$

Trong đó $H_k$ là các phép biến đổi trong Dense Block và $f(\mathbf{x}_0)$ là nhánh partial transition từ feature map ban đầu của stage.

**Lợi ích của CSPDarknet-53**:
- Giảm tham số và khối lượng tính toán (FLOPs) so với Darknet-53 thông thường.
- Cải thiện khả năng học biểu diễn (representational capacity) của mạng.
- Giảm thiểu memory bandwidth bottleneck.

## Neck: SPP + PANet

### Spatial Pyramid Pooling (SPP)

![SPP Module](images/yolo_p49_img2.png)

SPP được chèn vào sau backbone để tăng trường nhận thức (receptive field) mà không làm thay đổi kích thước feature map. SPP áp dụng Max Pooling với các kernel size khác nhau (1×1, 5×5, 9×9, 13×13) song song và concatenate kết quả:

$$\text{SPP}(x) = \text{Concat}[\text{MaxPool}_{1\times1}(x),\ \text{MaxPool}_{5\times5}(x),\ \text{MaxPool}_{9\times9}(x),\ \text{MaxPool}_{13\times13}(x)]$$

Điều này cho phép mô hình nắm bắt thông tin context ở nhiều mức độ khác nhau mà không cần tăng độ phức tạp tính toán đáng kể.

### Path Aggregation Network (PANet)

![PANet trong YOLOv4](images/yolo_p49_img1.png)

PANet cải tiến FPN của YOLOv3 bằng cách thêm một **bottom-up path augmentation** — một đường dẫn từ dưới lên trên sau đường dẫn từ trên xuống (top-down) của FPN.

- **Top-down path (FPN)**: Từ feature map 13×13 → 26×26 → 52×52, truyền thông tin ngữ nghĩa cao (high-level semantic) xuống các tầng có độ phân giải cao hơn.
- **Bottom-up path (PANet)**: Từ feature map 52×52 → 26×26 → 13×13, truyền thông tin vị trí chính xác (low-level localization) lên các tầng có ngữ nghĩa cao hơn.

Sự kết hợp hai hướng giúp mỗi tỷ lệ dự đoán có được cả thông tin ngữ nghĩa và thông tin vị trí.

**Thay đổi so với PANet gốc**: YOLOv4 thay thế Addition trong PANet gốc bằng Concatenation, giúp giữ lại nhiều thông tin hơn khi kết hợp các feature map.

## Bag of Freebies (BoF)

### Data Augmentation

#### Mosaic Augmentation

Một trong những cải tiến quan trọng nhất của YOLOv4. Mosaic ghép 4 ảnh huấn luyện khác nhau thành một ảnh duy nhất theo cách ngẫu nhiên:

- Mỗi ảnh được resize và đặt vào một trong bốn góc của ảnh mới.
- Bounding box của các đối tượng được điều chỉnh tương ứng.

**Lợi ích**:
- Tăng tính đa dạng của dữ liệu huấn luyện.
- Mô hình học cách phát hiện đối tượng ở nhiều tỷ lệ và ngữ cảnh khác nhau.
- Giảm nhu cầu batch size lớn — Batch Normalization tính toán trên 4 ảnh thay vì 1.

#### Self-Adversarial Training (SAT)

SAT là một kỹ thuật augmentation mới, thực hiện theo hai bước:

1. **Bước 1 (Adversarial attack)**: Mạng tự tấn công ảnh đầu vào bằng cách điều chỉnh ảnh theo hướng ngược gradient để tạo ra ảnh khó nhận diện hơn.
2. **Bước 2 (Normal training)**: Mạng được huấn luyện bình thường trên ảnh đã bị biến đổi.

Điều này giúp mô hình học được các đặc trưng bất biến hơn và tăng khả năng tổng quát hóa.

### Loss Functions cải tiến

#### CIoU Loss

YOLOv4 sử dụng CIoU (Complete IoU) Loss thay cho MSE Loss của YOLOv3 cho localization:

$$\mathcal{L}_{\text{CIoU}} = 1 - \text{IoU} + \frac{\rho^2(\mathbf{b}, \mathbf{b}^{gt})}{c^2} + \alpha v$$

![Minh họa tính toán BBox với CIoU](images/yolo_p50_img1.png)

Trong đó:
- $\rho^2(\mathbf{b}, \mathbf{b}^{gt})$ là bình phương khoảng cách Euclidean giữa tâm của predicted box và ground truth box.
- $c$ là đường chéo của hộp bao nhỏ nhất chứa cả hai box.
- $\alpha v$ là một số hạng phạt sự khác biệt tỷ lệ khung hình (aspect ratio).

CIoU xem xét đồng thời ba yếu tố: overlap area, khoảng cách trung tâm, và tỷ lệ khung hình — cho phép hội tụ nhanh hơn và chính xác hơn.

$$v = \frac{4}{\pi^2}\left(\arctan\frac{w^{gt}}{h^{gt}} - \arctan\frac{w}{h}\right)^2$$

$$\alpha = \frac{v}{(1 - \text{IoU}) + v}$$

### Các kỹ thuật BoF khác

- **DropBlock regularization**: Loại bỏ một vùng liên tục (block) trong feature map thay vì các điểm ngẫu nhiên như Dropout thông thường, hiệu quả hơn cho CNN.
- **Class label smoothing**: Thay vì dùng nhãn 0/1 cứng, sử dụng nhãn mềm (ví dụ: 0.1/0.9) để giảm overconfidence.
- **Cosine Annealing LR Scheduler**: Điều chỉnh learning rate theo hàm cosine:

![Cosine Annealing Learning Rate](images/yolo_p52_img1.png)

$$\eta_t = \eta_{\min} + \frac{1}{2}(\eta_{\max} - \eta_{\min})\left(1 + \cos\frac{t\pi}{T}\right)$$

- **Genetic algorithm for hyperparameter optimization**: Sử dụng giải thuật di truyền để tìm tập hyperparameter tối ưu trong 10 epoch đầu.
- **Random training shapes**: Huấn luyện với nhiều kích thước ảnh ngẫu nhiên (tương tự YOLOv2).

## Bag of Specials (BoS)

### Mish Activation

Thay thế Leaky ReLU bằng Mish activation trong backbone:

$$\text{Mish}(x) = x \cdot \tanh(\ln(1 + e^x))$$

Mish có ưu điểm là smooth (có đạo hàm tại mọi điểm), không bị giới hạn trên nhưng có giới hạn dưới nhẹ, giúp cải thiện khả năng tổng quát hóa.

### Multi-input Weighted Residual Connections (MiWRC)

Sử dụng trong Neck, cho phép kết hợp các feature map từ nhiều tầng với trọng số học được:

$$\mathbf{O} = \sum_{i} w_i \cdot \mathbf{I}_i, \quad w_i = \frac{e^{w_i'}}{\sum_j e^{w_j'}}$$

### Các kỹ thuật BoS khác

- **SPP block**: Như đã mô tả ở phần Neck — tăng receptive field mà không tốn nhiều tính toán.
- **SAM block (modified)**: Spatial Attention Module được điều chỉnh từ pointwise attention sang spatial attention, thêm cơ chế tập trung vào các vùng quan trọng trong feature map.
- **PAN (modified)**: Path Aggregation Network với Concatenation thay vì Addition.

## Kết quả

Trên tập dữ liệu COCO test-dev:

| Model            | AP    | AP50  | AP75  | FPS (V100) |
|------------------|-------|-------|-------|------------|
| YOLOv3-608       | 33.0  | 57.9  | 34.4  | 20         |
| EfficientDet-D3  | 45.8  | 65.0  | 49.3  | 11.8       |
| **YOLOv4-608**   | **43.5** | **65.7** | **47.3** | **65**  |
| YOLOv4-tiny      | 22.0  | 41.2  | 21.9  | 371        |

YOLOv4 đạt AP 43.5% với tốc độ 65 FPS trên NVIDIA V100, vượt trội so với YOLOv3 về cả độ chính xác lẫn tốc độ.

## Ưu, nhược điểm

### Ưu điểm

- Tổng hợp có hệ thống nhiều kỹ thuật tiên tiến, tạo ra detector đạt state-of-the-art về tỷ lệ accuracy/speed.
- CSPDarknet-53 giảm FLOPs và memory sử dụng so với Darknet-53 thông thường.
- Mosaic augmentation giúp huấn luyện hiệu quả hơn với batch size nhỏ.
- CIoU Loss cải thiện đáng kể độ chính xác localization.
- Có thể chạy trên GPU thông thường (RTX 2080 Ti) với hiệu suất tốt.

### Nhược điểm

- Kiến trúc phức tạp với nhiều thành phần, khó tùy chỉnh và debug.
- Vẫn sử dụng anchor-based detection, cần K-means clustering để tối ưu anchor cho dataset mới.
- Chưa tận dụng được các kỹ thuật anchor-free detection ngày càng phổ biến.
- Quá trình huấn luyện phức tạp với nhiều hyperparameter cần điều chỉnh.
