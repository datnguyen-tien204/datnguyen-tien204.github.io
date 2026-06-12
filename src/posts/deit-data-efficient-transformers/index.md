---
title: "DeiT — Huấn luyện ViT hiệu quả với Knowledge Distillation"
date: "2024-09-10"
category: "Deep Learning"
tags: ["DeiT", "Vision Transformer", "Knowledge Distillation", "Facebook AI", "ICML 2021"]
readTime: "9 phút đọc"
excerpt: "DeiT (Data-efficient Image Transformers) của Facebook AI chứng minh ViT có thể đạt 85.2% top-1 trên ImageNet chỉ với 1.2M ảnh, nhờ distillation token học từ teacher CNN."
coverImage: "https://images.unsplash.com/photo-1664447972779-316251bd8bd7?w=1200&q=80"
featured: false
---

## Vấn đề: ViT cần quá nhiều dữ liệu

Vision Transformer (ViT) gốc đạt kết quả ấn tượng, nhưng **chỉ khi được pre-train trên tập dữ liệu cực lớn** như JFT-300M (300 triệu ảnh). Khi train thuần túy trên ImageNet-1K (1.28 triệu ảnh), ViT-B/16 chỉ đạt **77.9%** — thấp hơn ResNet-50 (79.3%).

Nguyên nhân: ViT **thiếu inductive bias** của CNN (locality, translation equivariance). CNN "biết trước" rằng pixel gần nhau thường liên quan, nên cần ít dữ liệu hơn để học. Transformer phải học điều này từ dữ liệu thuần túy.

**DeiT** (Data-efficient Image Transformers) của Touvron et al. (Facebook AI Research + Sorbonne University, ICML 2021 — [arXiv:2012.12877](https://arxiv.org/abs/2012.12877)) giải quyết vấn đề này mà không thêm dữ liệu, chỉ bằng:

1. **Công thức training tối ưu** (augmentation, regularization)
2. **Knowledge Distillation** từ teacher CNN

## Knowledge Distillation là gì?

Knowledge Distillation là kỹ thuật một model nhỏ hơn (student) học từ model lớn hơn (teacher):

- **Teacher**: Model lớn, được train tốt, có accuracy cao
- **Student**: Model nhỏ hơn, học cả từ ground-truth labels và từ soft predictions của teacher

Soft predictions của teacher mang thông tin phong phú hơn one-hot labels. Ví dụ, teacher có thể nói "ảnh này 70% mèo, 25% chó, 5% thỏ" — thông tin về similarity giữa classes giúp student học tốt hơn.

**Loss function** kết hợp:

$$\mathcal{L} = (1-\lambda)\, \mathcal{L}_{CE}(y, \hat{y}) + \lambda\, \tau^2\, \mathcal{L}_{KL}\!\left(\frac{\hat{y}_s}{\tau}, \frac{\hat{y}_t}{\tau}\right)$$

Trong đó $\tau$ là temperature (làm mềm distribution), $\hat{y}_s$ và $\hat{y}_t$ là predictions của student và teacher.

## Distillation Token — Cải tiến chính của DeiT

DeiT thêm một **distillation token** vào chuỗi input, bên cạnh class token:

$$\mathbf{z}_0 = [\mathbf{x}_{class};\; \mathbf{x}_{dist};\; \mathbf{x}_p^1\mathbf{E};\; \ldots;\; \mathbf{x}_p^N\mathbf{E}] + \mathbf{E}_{pos}$$

- **Class token** $\mathbf{x}_{class}$: học từ cross-entropy loss với ground-truth
- **Distillation token** $\mathbf{x}_{dist}$: học từ hard label của teacher (argmax của teacher's prediction)

Hai token này tương tác với nhau và với các patch tokens qua toàn bộ Transformer Encoder, sau đó tạo ra hai predictions độc lập.

Khi inference, prediction cuối là trung bình cộng của hai outputs:
$$\hat{y} = \frac{1}{2}(\hat{y}_{cls} + \hat{y}_{dist})$$

## Kiến trúc DeiT

Kiến trúc **giống hệt ViT-Base** ngoại trừ distillation token bổ sung. Không thêm parameters đáng kể vì chỉ thêm 1 token vào chuỗi độ dài $N+2$ thay vì $N+1$.

| Component | ViT-B | DeiT-B |
|---|---|---|
| Patch size | 16×16 | 16×16 |
| Layers | 12 | 12 |
| Hidden dim | 768 | 768 |
| Heads | 12 | 12 |
| Params | 86M | 86M |
| Extra | — | Distillation token |

## Training Recipe

Đây là điểm khác biệt quan trọng của DeiT. Ngoài distillation, DeiT sử dụng training recipe mạnh:

| Kỹ thuật | Chi tiết |
|---|---|
| **Data Augmentation** | RandAugment, Random Erasing, Mixup, CutMix |
| **Regularization** | Stochastic Depth (drop path), Label Smoothing (0.1) |
| **Optimizer** | AdamW với cosine LR schedule |
| **Warmup** | 5 epochs linear warmup |
| **Epochs** | 300 epochs trên ImageNet-1K |

Teacher sử dụng: **RegNetY-16GF** (CNN, 84.4% top-1) — hiệu quả hơn transformer teachers.

## Kết quả

### So sánh trên ImageNet-1K (train from scratch, không external data)

| Model | Params | Top-1 (%) | Throughput (img/s) |
|---|---|---|---|
| ResNet-50 | 25M | 79.3 | 1,226 |
| EfficientNet-B4 | 19M | 82.9 | 302 |
| ViT-B/16 | 86M | 77.9 | 831 |
| **DeiT-B** | 86M | **81.8** | 831 |
| **DeiT-B (distilled)** | 86M | **83.4** | 831 |
| **DeiT-B↑384 (distilled)** | 86M | **85.2** | 85 |

DeiT-B cải thiện ViT-B **+3.9%** chỉ bằng training recipe tốt hơn. Với distillation, đạt **83.4%** — vượt EfficientNet-B4 nhỏ hơn 4× về params.

### Variants

| Model | Params | ImageNet Top-1 |
|---|---|---|
| DeiT-Ti (Tiny) | 5M | 72.2% |
| DeiT-S (Small) | 22M | 79.8% |
| DeiT-B (Base) | 86M | 81.8% |
| DeiT-B (distilled) | 86M | 83.4% |
| DeiT-B↑384 (distilled) | 86M | 85.2% |

## Phân tích: Tại sao Distillation Token hoạt động?

Điều thú vị: distillation token học được **representation khác** với class token, mặc dù chúng đều đi qua cùng một Transformer Encoder.

- **Class token** tập trung vào semantic features phù hợp với human-labeled categories
- **Distillation token** học theo CNN teacher — capture được inductive biases của CNN (texture, local patterns)

Sự kết hợp hai nguồn thông tin này tạo ra model mạnh hơn cả hai.

## So sánh với Swin Transformer

| | DeiT-B | Swin-B |
|---|---|---|
| Architecture | ViT + distillation | Hierarchical + shifted windows |
| ImageNet Top-1 | 83.4% | 83.5% |
| FLOPs | 17.5G | 15.4G |
| Dense prediction | Khó (fixed resolution) | Tốt (hierarchical) |
| Training data | ImageNet-1K only | ImageNet-1K only |

DeiT là bằng chứng rằng **training recipe** quan trọng không kém kiến trúc. Swin thêm inductive biases về locality qua windows, DeiT học locality qua distillation từ CNN.

## Ưu Điểm

- **Không cần pre-training dataset khổng lồ**: Train tốt chỉ với ImageNet-1K
- **Training recipe tổng quát**: Kỹ thuật augmentation/regularization của DeiT được áp dụng rộng rãi cho ViT variants sau này
- **Distillation token elegant**: Cải tiến nhỏ (+1 token) mang lại cải thiện đáng kể
- **Knowledge transfer từ CNN**: Tận dụng inductive biases của CNN mà không cần hardcode

## Nhược Điểm

- **Cần CNN teacher**: Training pipeline phức tạp hơn — cần train hoặc có sẵn teacher model
- **Fixed resolution**: Như ViT, không có hierarchical features → cần adapter cho dense prediction
- **Sensitvity to teacher**: Chất lượng distillation phụ thuộc vào teacher quality

## Tài nguyên

- **Paper**: [Training data-efficient image transformers — arXiv:2012.12877](https://arxiv.org/abs/2012.12877)
- **GitHub**: [facebookresearch/deit](https://github.com/facebookresearch/deit)
- **ICML 2021**
