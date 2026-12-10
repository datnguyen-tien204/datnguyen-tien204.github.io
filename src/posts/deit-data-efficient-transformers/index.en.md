---
title: "DeiT — Efficient ViT Training with Knowledge Distillation"
date: "2024-09-10"
category: "Deep Learning"
tags: ["DeiT", "Vision Transformer", "Knowledge Distillation", "Facebook AI", "ICML 2021"]
readTime: "9 min read"
excerpt: "DeiT (Data-efficient Image Transformers) from Facebook AI shows that ViT can reach 85.2% top-1 accuracy on ImageNet with just 1.2M images by using a distillation token that learns from a CNN teacher."
coverImage: "https://images.unsplash.com/photo-1664447972779-316251bd8bd7?w=1200&q=80"
featured: false
---

## The Problem of ViT's Data Requirements

The original Vision Transformer (ViT) achieves impressive results **only when pretrained on very large datasets** such as JFT-300M (300 million images). Trained on ImageNet-1K alone (1.28 million images), ViT-B/16 reaches just **77.9%**, below ResNet-50 (79.3%).

ViT **lacks the inductive biases** of CNNs, such as locality and translation equivariance. A CNN's architecture assumes that nearby pixels are often related, so it needs less data to learn. A Transformer must learn these relationships directly from the data.

**DeiT** (Data-efficient Image Transformers), developed by Touvron et al. (Facebook AI Research + Sorbonne University, ICML 2021 — [arXiv:2012.12877](https://arxiv.org/abs/2012.12877)), addresses this problem without additional data by using two techniques.

1. **An optimized training recipe** (augmentation and regularization)
2. **Knowledge distillation** from a CNN teacher

## What Is Knowledge Distillation?

Knowledge distillation is a technique in which a smaller model (the student) learns from a larger model (the teacher).

- **Teacher** — A well-trained, large model with high accuracy.
- **Student** — A smaller model that learns from both the ground-truth labels and the teacher's soft predictions.

The teacher's soft predictions carry more information than one-hot labels. For example, the teacher might assign an image probabilities of 70% cat, 25% dog, and 5% rabbit. These similarities between classes help the student learn more effectively.

The **loss function** combines the two objectives.

$$\mathcal{L} = (1-\lambda)\, \mathcal{L}_{CE}(y, \hat{y}) + \lambda\, \tau^2\, \mathcal{L}_{KL}\!\left(\frac{\hat{y}_s}{\tau}, \frac{\hat{y}_t}{\tau}\right)$$

Here, $\tau$ is the temperature that softens the distribution, and $\hat{y}_s$ and $\hat{y}_t$ are the student and teacher predictions.

## Distillation Token — DeiT's Main Innovation

DeiT adds a **distillation token** to the input sequence alongside the class token.

$$\mathbf{z}_0 = [\mathbf{x}_{class};\; \mathbf{x}_{dist};\; \mathbf{x}_p^1\mathbf{E};\; \ldots;\; \mathbf{x}_p^N\mathbf{E}] + \mathbf{E}_{pos}$$

- **Class token** $\mathbf{x}_{class}$ learns from cross-entropy loss against the ground truth.
- **Distillation token** $\mathbf{x}_{dist}$ learns from the teacher's hard label (the argmax of the teacher's prediction).

The two tokens interact with each other and with the patch tokens throughout the Transformer encoder, then produce two independent predictions.

At inference time, the final prediction is the arithmetic mean of the two outputs.
$$\hat{y} = \frac{1}{2}(\hat{y}_{cls} + \hat{y}_{dist})$$

## DeiT Architecture

The architecture is **identical to ViT-Base** apart from the distillation token. The sequence has length $N+2$, up from $N+1$. The 1 additional token adds a negligible number of parameters.

| Component | ViT-B | DeiT-B |
|---|---|---|
| Patch size | 16×16 | 16×16 |
| Layers | 12 | 12 |
| Hidden dim | 768 | 768 |
| Heads | 12 | 12 |
| Params | 86M | 86M |
| Extra | — | Distillation token |

## Training Recipe

Alongside distillation, DeiT uses a training recipe with strong augmentation and regularization.

| Technique | Details |
|---|---|
| **Data Augmentation** | RandAugment, Random Erasing, Mixup, CutMix |
| **Regularization** | Stochastic Depth (drop path), Label Smoothing (0.1) |
| **Optimizer** | AdamW with a cosine learning rate schedule |
| **Warmup** | 5 epochs of linear warmup |
| **Epochs** | 300 epochs on ImageNet-1K |

DeiT uses **RegNetY-16GF** (a CNN with 84.4% top-1 accuracy), which works better as a teacher than the Transformer models.

## Results

### Comparison on ImageNet-1K (Trained from Scratch Without External Data)

| Model | Params | Top-1 (%) | Throughput (img/s) |
|---|---|---|---|
| ResNet-50 | 25M | 79.3 | 1,226 |
| EfficientNet-B4 | 19M | 82.9 | 302 |
| ViT-B/16 | 86M | 77.9 | 831 |
| **DeiT-B** | 86M | **81.8** | 831 |
| **DeiT-B (distilled)** | 86M | **83.4** | 831 |
| **DeiT-B↑384 (distilled)** | 86M | **85.2** | 85 |

The improved training recipe alone gives DeiT-B a **+3.9%** gain over ViT-B. Distillation brings it to **83.4%**, outperforming EfficientNet-B4, which has 4× fewer parameters.

### Variants

| Model | Params | ImageNet Top-1 |
|---|---|---|
| DeiT-Ti (Tiny) | 5M | 72.2% |
| DeiT-S (Small) | 22M | 79.8% |
| DeiT-B (Base) | 86M | 81.8% |
| DeiT-B (distilled) | 86M | 83.4% |
| DeiT-B↑384 (distilled) | 86M | 85.2% |

## Analysis of Why the Distillation Token Works

The distillation token learns a **different representation** from the class token even though both pass through the same Transformer encoder.

- The **class token** focuses on semantic features relevant to human-labeled categories.
- The **distillation token** learns from the CNN teacher, capturing its inductive biases toward textures and local patterns.

Combining these sources of information yields a stronger model than either source alone.

## Comparison with Swin Transformer

| | DeiT-B | Swin-B |
|---|---|---|
| Architecture | ViT + distillation | Hierarchical + shifted windows |
| ImageNet Top-1 | 83.4% | 83.5% |
| FLOPs | 17.5G | 15.4G |
| Dense prediction | Difficult (fixed resolution) | Good (hierarchical) |
| Training data | ImageNet-1K only | ImageNet-1K only |

DeiT shows that the **training recipe** matters as much as the architecture. Swin introduces a locality bias through windows, while DeiT learns locality by distilling a CNN.

## Advantages

- **No need for a large pretraining dataset.** DeiT trains effectively on ImageNet-1K alone.
- **General-purpose training recipe.** DeiT's augmentation and regularization techniques have been widely adopted by later ViT variants.
- **Simple distillation token.** A small change (+1 token) yields a substantial improvement.
- **Knowledge transfer from CNNs.** DeiT learns the CNN's inductive biases without hard-coding them.

## Disadvantages

- **Requires a CNN teacher.** The training pipeline is more complex because it requires a pretrained teacher or a separate teacher training run.
- **Fixed resolution.** Like ViT, DeiT lacks hierarchical features and requires an adapter for dense prediction.
- **Sensitivity to the teacher.** Distillation quality depends on the quality of the teacher.

## Resources

- **Paper** [Training data-efficient image transformers — arXiv:2012.12877](https://arxiv.org/abs/2012.12877)
- **GitHub** [facebookresearch/deit](https://github.com/facebookresearch/deit)
- **ICML 2021**
