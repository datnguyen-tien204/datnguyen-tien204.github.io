---
title: "Swin Transformer — Hierarchical ViT với Shifted Windows"
date: "2024-08-20"
category: "Deep Learning"
tags: ["Swin Transformer", "Shifted Windows", "Hierarchical ViT", "ICCV 2021", "Object Detection"]
readTime: "12 phút đọc"
excerpt: "Swin Transformer (ICCV 2021 Best Paper) giải quyết điểm yếu của ViT trong dense prediction bằng feature map phân cấp và Shifted Window Attention với độ phức tạp tuyến tính."
coverImage: "images/swin_teaser.png"
featured: false
---

## Tổng quan

Swin Transformer được công bố tại **ICCV 2021** và giành giải **Best Paper (Marr Prize)** bởi Ze Liu et al. từ Microsoft Research Asia. Tên "Swin" là viết tắt của **S**hifted **win**dows — cơ chế then chốt giúp kiến trúc này đạt hiệu suất vượt trội trên nhiều tác vụ thị giác.

![Swin Transformer — Kiến trúc phân cấp và Shifted Windows](images/swin_teaser.png)

## Vấn đề với ViT gốc

ViT gốc chia ảnh thành các patch 16×16 cố định và tính **global self-attention** trên toàn bộ ảnh. Điều này dẫn đến:

1. **Không có feature pyramid**: ViT tạo ra feature map với resolution cố định, không phù hợp cho object detection và segmentation vốn cần multi-scale features.
2. **Độ phức tạp bậc hai**: Với ảnh $H \times W$, độ phức tạp là $O\left(\left(\frac{HW}{P^2}\right)^2\right)$. Ảnh 512×512 với patch 16×16 tạo ra 1,024 tokens — attention matrix $1024 \times 1024$ cực kỳ tốn kém.
3. **Không hiệu quả cho dense prediction**: Object detection và segmentation cần phân tích chi tiết vùng nhỏ, nhưng fixed-resolution patches của ViT không thích ứng được.

## Kiến trúc Swin Transformer

### Patch Partition và Linear Embedding

Không giống ViT dùng patch 16×16, Swin bắt đầu với **patch 4×4 pixels**. Mỗi patch có 48 chiều features ($4 \times 4 \times 3 = 48$), sau đó được chiếu tuyến tính thành chiều $C$.

### Hierarchical Feature Maps — Patch Merging

Swin xây dựng feature map phân cấp qua 4 stages, giống như FPN trong CNN:

| Stage | Độ phân giải | Chiều features |
|---|---|---|
| Stage 1 | $\frac{H}{4} \times \frac{W}{4}$ | $C$ |
| Stage 2 | $\frac{H}{8} \times \frac{W}{8}$ | $2C$ |
| Stage 3 | $\frac{H}{16} \times \frac{W}{16}$ | $4C$ |
| Stage 4 | $\frac{H}{32} \times \frac{W}{32}$ | $8C$ |

**Patch Merging**: Giữa các stage, 4 patch lân cận (2×2) được ghép lại và chiếu xuống: $4C \rightarrow 2C$ (giảm 2× resolution, tăng 2× channels).

### Window Multi-Head Self-Attention (W-MSA)

Thay vì global attention, Swin tính attention trong các **cửa sổ (windows)** không chồng lấp, mỗi cửa sổ kích thước $M \times M$ (mặc định $M=7$):

$$\text{W-MSA complexity} = O\left(4HWC^2 + 2M^2HWC\right)$$

So với global attention: $O\left(4HWC^2 + 2(HW)^2C\right)$. Với $M \ll HW$, đây là giảm đáng kể — từ **bậc hai** xuống **tuyến tính** theo $HW$.

### Shifted Window Multi-Head Self-Attention (SW-MSA)

W-MSA tính attention độc lập trong từng window, mất kết nối giữa các windows. **SW-MSA** giải quyết bằng cách dịch chuyển vị trí cắt windows đi $\left(\lfloor M/2 \rfloor, \lfloor M/2 \rfloor\right)$ pixels:

- **Layer chẵn**: W-MSA (windows thẳng)
- **Layer lẻ**: SW-MSA (windows dịch)

Hai block liên tiếp được viết:

$$\hat{\mathbf{z}}^\ell = \text{W-MSA}(\text{LN}(\mathbf{z}^{\ell-1})) + \mathbf{z}^{\ell-1}$$

$$\mathbf{z}^\ell = \text{MLP}(\text{LN}(\hat{\mathbf{z}}^\ell)) + \hat{\mathbf{z}}^\ell$$

$$\hat{\mathbf{z}}^{\ell+1} = \text{SW-MSA}(\text{LN}(\mathbf{z}^\ell)) + \mathbf{z}^\ell$$

$$\mathbf{z}^{\ell+1} = \text{MLP}(\text{LN}(\hat{\mathbf{z}}^{\ell+1})) + \hat{\mathbf{z}}^{\ell+1}$$

### Cyclic Shift — Tối ưu hóa SW-MSA

Shifted windows tạo ra số lượng windows không đều (9 windows thay vì 4). Thay vì padding, Swin dùng **cyclic shift**: dịch chuyển feature map theo hướng top-left và áp dụng **masking** để ngăn attention xuyên qua ranh giới vật lý.

Kỹ thuật này giữ số windows cố định $\left\lceil\frac{H}{M}\right\rceil \times \left\lceil\frac{W}{M}\right\rceil$, đảm bảo không tốn thêm bộ nhớ.

### Relative Position Bias

Swin thêm **relative position bias** $B \in \mathbb{R}^{M^2 \times M^2}$ vào attention score:

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d}} + B\right)V$$

Bias $B$ là learnable và mã hóa vị trí tương đối giữa các token trong window, giúp mô hình nhận biết cấu trúc không gian tốt hơn so với absolute position embedding của ViT.

## Các biến thể Swin Transformer

| Model | Channels (C) | Số layers | Params | ImageNet Top-1 |
|---|---|---|---|---|
| Swin-T (Tiny) | 96 | {2, 2, 6, 2} | 28M | 81.3% |
| Swin-S (Small) | 96 | {2, 2, 18, 2} | 50M | 83.0% |
| Swin-B (Base) | 128 | {2, 2, 18, 2} | 88M | 83.5% |
| Swin-L (Large) | 192 | {2, 2, 18, 2} | 197M | 86.4% |

Swin-L với pre-train ImageNet-22K đạt **87.3% top-1** trên ImageNet-1K.

## Kết quả Thực nghiệm

### Image Classification (ImageNet)
Swin vượt các ViT-based models (DeiT, ViT) trong khi có speed-accuracy tradeoff cạnh tranh với EfficientNet và RegNet:

| Model | Top-1 (%) | Params | FLOPs |
|---|---|---|---|
| DeiT-B | 81.8 | 86M | 17.5G |
| ViT-B/16 | 81.8 | 86M | 55.4G |
| **Swin-B** | **83.5** | **88M** | **15.4G** |

### Object Detection (COCO)
Swin-B làm backbone cho Cascade Mask R-CNN đạt **51.9 box AP** và **45.0 mask AP**, vượt xa ResNeXt-101 (48.1 box AP).

### Semantic Segmentation (ADE20K)
Swin-L với ImageNet-22K pre-train đạt **53.5 mIoU** — vượt SETR (50.3 mIoU) với ít tham số hơn (234M vs 308M).

## Ưu Điểm

- **Hierarchical features**: Phù hợp trực tiếp với các task dense prediction (detection, segmentation) — không cần FPN adapter như ViT
- **Linear complexity**: $O(HW)$ thay vì $O((HW)^2)$ — scale tốt với ảnh độ phân giải cao
- **Flexible backbone**: Có thể thay thế ResNet trong hầu hết pipeline detection/segmentation

## Nhược Điểm

- **Window size hyperparameter**: Cần chọn $M$ phù hợp với task — $M=7$ tối ưu cho 224×224 nhưng cần điều chỉnh với resolution khác
- **Shifted window phức tạp**: Implementation cyclic shift + masking khó debug hơn global attention
- **Locality bias**: Window attention vẫn có inductive bias về locality, có thể không lý tưởng cho task cần global context rất sớm

## Tài nguyên

- **Paper**: [Swin Transformer — arXiv:2103.14030](https://arxiv.org/abs/2103.14030)
- **GitHub**: [microsoft/Swin-Transformer](https://github.com/microsoft/Swin-Transformer)
- **ICCV 2021 Best Paper (Marr Prize)**
