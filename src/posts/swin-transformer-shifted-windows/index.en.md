---
title: "Swin Transformer — Hierarchical ViT with Shifted Windows"
date: "2024-08-20"
category: "Deep Learning"
tags: ["Swin Transformer", "Shifted Windows", "Hierarchical ViT", "ICCV 2021", "Object Detection"]
readTime: "12 min read"
excerpt: "Swin Transformer (ICCV 2021 Best Paper) addresses ViT's limitations in dense prediction with hierarchical feature maps and Shifted Window Attention with linear complexity."
coverImage: "images/swin_teaser.png"
featured: false
---

## Overview

Ze Liu et al. from Microsoft Research Asia presented Swin Transformer at **ICCV 2021**, where it won **Best Paper (Marr Prize)**. The name "Swin" stands for **S**hifted **win**dows, the mechanism that enables strong performance across a range of vision tasks.

![Swin Transformer's hierarchical architecture and shifted windows](images/swin_teaser.png)

## Limitations of the Original ViT

The original ViT splits an image into fixed 16×16 patches and computes **global self-attention** across the entire image. This design has several limitations.

1. **No feature pyramid.** ViT produces fixed-resolution feature maps, which are poorly suited to object detection and segmentation tasks that need multiscale features.
2. **Quadratic complexity.** For an image of size $H \times W$, the complexity is $O\left(\left(\frac{HW}{P^2}\right)^2\right)$. A 512×512 image with 16×16 patches produces 1,024 tokens, making its $1024 \times 1024$ attention matrix expensive to compute.
3. **Limited suitability for dense prediction.** Object detection and segmentation require fine-grained analysis of small regions, and ViT's fixed-resolution patches offer limited flexibility for this purpose.

## Swin Transformer Architecture

### Patch Partition and Linear Embedding

Swin starts with **4×4 pixel patches**, compared with ViT's 16×16 patches. Each patch has 48 feature dimensions ($4 \times 4 \times 3 = 48$) and is projected linearly to dimension $C$.

### Hierarchical Feature Maps — Patch Merging

Swin builds hierarchical feature maps across 4 stages, much like an FPN in a CNN.

| Stage | Resolution | Feature Dimension |
|---|---|---|
| Stage 1 | $\frac{H}{4} \times \frac{W}{4}$ | $C$ |
| Stage 2 | $\frac{H}{8} \times \frac{W}{8}$ | $2C$ |
| Stage 3 | $\frac{H}{16} \times \frac{W}{16}$ | $4C$ |
| Stage 4 | $\frac{H}{32} \times \frac{W}{32}$ | $8C$ |

**Patch Merging** concatenates 4 neighboring patches (2×2) between stages and applies a linear projection ($4C \rightarrow 2C$). This produces a 2× reduction in spatial resolution and a 2× increase in the channel count.

### Window Multi-Head Self-Attention (W-MSA)

Swin computes attention within non-overlapping **windows** of size $M \times M$ (default $M=7$).

$$\text{W-MSA complexity} = O\left(4HWC^2 + 2M^2HWC\right)$$

Global attention has complexity $O\left(4HWC^2 + 2(HW)^2C\right)$. When $M \ll HW$, windowed attention substantially reduces complexity from **quadratic** to **linear** in $HW$.

### Shifted Window Multi-Head Self-Attention (SW-MSA)

W-MSA computes attention independently within each window, so tokens in different windows cannot interact. **SW-MSA** enables cross-window interactions by shifting the window partition by $\left(\lfloor M/2 \rfloor, \lfloor M/2 \rfloor\right)$ pixels.

- **Even-numbered layers** use W-MSA (regular windows).
- **Odd-numbered layers** use SW-MSA (shifted windows).

Two consecutive blocks can be written as follows.

$$\hat{\mathbf{z}}^\ell = \text{W-MSA}(\text{LN}(\mathbf{z}^{\ell-1})) + \mathbf{z}^{\ell-1}$$

$$\mathbf{z}^\ell = \text{MLP}(\text{LN}(\hat{\mathbf{z}}^\ell)) + \hat{\mathbf{z}}^\ell$$

$$\hat{\mathbf{z}}^{\ell+1} = \text{SW-MSA}(\text{LN}(\mathbf{z}^\ell)) + \mathbf{z}^\ell$$

$$\mathbf{z}^{\ell+1} = \text{MLP}(\text{LN}(\hat{\mathbf{z}}^{\ell+1})) + \hat{\mathbf{z}}^{\ell+1}$$

### Cyclic Shift — Optimizing SW-MSA

Shifting the window boundaries can produce more windows of uneven size (9 windows instead of 4). Swin avoids padding by applying a **cyclic shift** toward the top-left of the feature map and using **masking** to prevent attention across the original feature map boundaries.

The technique keeps the number of windows fixed at $\left\lceil\frac{H}{M}\right\rceil \times \left\lceil\frac{W}{M}\right\rceil$, avoiding additional memory use.

### Relative Position Bias

Swin adds a **relative position bias** $B \in \mathbb{R}^{M^2 \times M^2}$ to the attention scores.

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d}} + B\right)V$$

The learnable bias $B$ encodes the relative positions of tokens in each window, helping the model capture spatial structure more effectively than ViT's absolute position embeddings.

## Swin Transformer Variants

| Model | Channels (C) | Layer Counts | Params | ImageNet Top-1 |
|---|---|---|---|---|
| Swin-T (Tiny) | 96 | {2, 2, 6, 2} | 28M | 81.3% |
| Swin-S (Small) | 96 | {2, 2, 18, 2} | 50M | 83.0% |
| Swin-B (Base) | 128 | {2, 2, 18, 2} | 88M | 83.5% |
| Swin-L (Large) | 192 | {2, 2, 18, 2} | 197M | 86.4% |

Swin-L pretrained on ImageNet-22K achieves **87.3% top-1** accuracy on ImageNet-1K.

## Experimental Results

### Image Classification (ImageNet)
Swin outperforms ViT-based models (DeiT and ViT) while offering a speed–accuracy trade-off competitive with EfficientNet and RegNet.

| Model | Top-1 (%) | Params | FLOPs |
|---|---|---|---|
| DeiT-B | 81.8 | 86M | 17.5G |
| ViT-B/16 | 81.8 | 86M | 55.4G |
| **Swin-B** | **83.5** | **88M** | **15.4G** |

### Object Detection (COCO)
With Swin-B as its backbone, Cascade Mask R-CNN achieves **51.9 box AP** and **45.0 mask AP**, substantially outperforming ResNeXt-101 (48.1 box AP).

### Semantic Segmentation (ADE20K)
Swin-L pretrained on ImageNet-22K achieves **53.5 mIoU**, outperforming SETR (50.3 mIoU) with fewer parameters (234M vs 308M).

## Advantages

- **Hierarchical features** feed directly into dense prediction tasks (detection and segmentation). ViT requires an FPN adapter for this purpose.
- **Linear complexity** of $O(HW)$ compared with $O((HW)^2)$ allows Swin to scale to high-resolution images.
- **Flexible backbone.** Swin can replace ResNet in most detection and segmentation pipelines.

## Limitations

- **Window size hyperparameter.** The choice of $M$ depends on the task. $M=7$ is optimal for 224×224 images, but other resolutions may require adjustment.
- **Shifted window complexity.** Implementing and debugging cyclic shifts and masking is harder than working with global attention.
- **Locality bias.** Window attention has an inductive bias toward locality, which may be less suitable for tasks that require global context in early layers.

## Resources

- **Paper**: [Swin Transformer — arXiv:2103.14030](https://arxiv.org/abs/2103.14030)
- **GitHub**: [microsoft/Swin-Transformer](https://github.com/microsoft/Swin-Transformer)
- **ICCV 2021 Best Paper (Marr Prize)**
