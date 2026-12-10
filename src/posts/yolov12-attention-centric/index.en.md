---
title: "YOLOv12 — Attention-Centric Real-Time Object Detection"
date: "2024-05-08"
category: "Object Detection"
tags: ["YOLOv12", "Area Attention", "R-ELAN", "FlashAttention", "NeurIPS", "Object Detection"]
readTime: "10 min read"
excerpt: "YOLOv12 (NeurIPS 2025) is the first YOLO model to incorporate attention without sacrificing speed. It uses Area Attention, R-ELAN, and FlashAttention to reach 55.4% mAP on COCO."
coverImage: "https://images.unsplash.com/photo-1597733336794-12d05021d510?w=1200&q=80"
featured: false
---

## Overview

Yunjie Tian, Qixiang Ye, and David Doermann released YOLOv12 in February 2025, and the paper was accepted at **NeurIPS 2025**. It marked the first successful integration of an **attention mechanism** into a real-time YOLO detector without sacrificing inference speed.

Before YOLOv12, attention-based models such as Vision Transformers were typically much slower than pure CNNs because of the quadratic $O(n^2)$ cost of self-attention. YOLOv12 addresses this cost with three technical advances, **Area Attention (A²)**, **R-ELAN**, and the integration of **FlashAttention**.

## The Problem with Attention in Real-Time Detection

Standard self-attention computes interactions between every pair of tokens in a feature map. For a feature map of size $H \times W$, the complexity is $O((HW)^2)$. This has several consequences.

- A memory bandwidth bottleneck at HBM
- Much slower inference than with convolution
- Poor suitability for real-time applications

## Three Key Innovations

### Area Attention (A²)

A² divides the feature map into smaller **areas** and computes local self-attention independently within each area.

Suppose a feature map of size $H \times W$ is partitioned into areas of size $a \times a$. The complexity decreases from $O((HW)^2)$ to

$$O\left(\frac{H}{a} \cdot \frac{W}{a} \cdot (a^2)^2\right) = O(H \cdot W \cdot a^2)$$

When $a \ll HW$, this is a substantial reduction. Choosing an appropriate area size allows A² to retain sufficient local context while reducing computation.

### R-ELAN (Residual Efficient Layer Aggregation Networks)

R-ELAN builds on ELAN (YOLOv7) and E-ELAN.

- **Block-level residual connections** extend skip connections beyond individual layers to entire blocks, improving gradient flow during training
- The connections mitigate vanishing gradients when many attention blocks are stacked
- They improve training stability for large models (YOLOv12-l, YOLOv12-x)

For block $k$, this can be written as

$$\mathbf{x}_{k+1} = \text{ELAN}_k(\mathbf{x}_k) + \mathbf{x}_k$$

### FlashAttention

FlashAttention is an IO-aware attention algorithm that optimizes reads and writes between HBM (High Bandwidth Memory) and GPU SRAM.

- It computes attention in **tiles** (small blocks) loaded into SRAM
- It avoids materializing the full attention matrix in HBM
- It reduces HBM accesses from $O(N^2)$ to $O(N)$

It produces the same mathematical result and runs substantially faster (2–4× on modern GPUs).

## Overall Architecture

YOLOv12 retains the familiar Backbone — Neck — Head structure.

- **Backbone.** A stack of R-ELAN blocks interleaved with A² attention
- **Neck.** FPN + PAN with R-ELAN blocks
- **Head.** A decoupled anchor-free head as in YOLOv8/v11

For the first time in the YOLO family, both the backbone and neck use **attention-based blocks**, replacing the CNN-only blocks of earlier versions.

## Performance on COCO

| Variant | mAP (%) | Latency (ms) | Params (M) | FLOPs (G) |
|---|---|---|---|---|
| YOLOv12n | 40.4 | 1.60 | 2.5 | 6.0 |
| YOLOv12s | 47.6 | 2.42 | 9.1 | 19.4 |
| YOLOv12m | 52.5 | 4.27 | 19.6 | 59.8 |
| YOLOv12l | 53.8 | 5.83 | 26.5 | 82.4 |
| YOLOv12x | 55.4 | 10.38 | 59.3 | 184.6 |

The table compares the N variants across generations.

| Model | mAP (%) | Latency (ms) |
|---|---|---|
| YOLOv10n | 38.5 | 1.84 |
| YOLOv11n | 39.5 | 1.55 |
| **YOLOv12n** | **40.4** | **1.60** |

At comparable speeds, YOLOv12n improves mAP by +1.9% over YOLOv10n and +0.9% over YOLOv11n.

## Comparison with RT-DETR

YOLOv12-S outperforms the transformer-based detector **RT-DETR-R18** while
- Running **42%** faster
- Using just **36%** of the computation (FLOPs)
- Using just **45%** of the parameters

These results show that attention can be used in real-time detection without sacrificing speed.

## Advantages

- **Attention at real-time speeds.** YOLO integrates a full attention mechanism while maintaining real-time inference for the first time
- **Lower cost with A².** Partitioning attention into areas reduces complexity from quadratic to linear in the number of areas
- **More stable training with R-ELAN.** Block-level residual connections make large models easier to train
- **FlashAttention** makes efficient use of GPU hardware and alleviates memory bottlenecks
- **State-of-the-art performance.** It outperforms YOLOv10/v11 at every model scale

## Limitations

- **Dependence on flash-attn.** The `flash-attn` package must be installed, making deployment more complex than with PyTorch alone
- **Modern GPU requirements.** FlashAttention works best on Ampere or newer GPUs (A100, RTX 30xx+)
- **More complex architecture.** A² and R-ELAN are harder to customize than simpler C2f or CSP blocks
- **Incomplete multi-task support.** YOLOv8/v11 provide built-in support for segmentation, pose estimation, and OBB

## Resources

- **Paper**: [arxiv.org/abs/2502.12524](https://arxiv.org/abs/2502.12524)
- **GitHub**: [github.com/sunsmarterjie/yolov12](https://github.com/sunsmarterjie/yolov12)
- **NeurIPS 2025**: Accepted at Neural Information Processing Systems 2025
