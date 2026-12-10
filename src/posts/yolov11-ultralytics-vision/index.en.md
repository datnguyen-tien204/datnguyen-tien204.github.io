---
title: "YOLOv11 — C3k2, C2PSA, and a Multi-Task Vision Framework"
date: "2024-04-07"
category: "Object Detection"
tags: ["YOLOv11", "C3k2", "C2PSA", "Ultralytics", "Multi-task", "Object Detection"]
readTime: "8 min read"
excerpt: "YOLOv11 (2024, Ultralytics) extends the unified framework with C3k2 blocks and C2PSA attention. It supports 5 vision tasks spanning detection, segmentation, pose estimation, classification, and OBB."
featured: false
coverImage: "https://images.unsplash.com/photo-1644325349124-d1756b79dd42?w=1200&q=80"
---

## Overview

Ultralytics released YOLOv11 in September 2024 as the successor to YOLOv8. It improves the backbone and neck and extends multi-task support. YOLOv11 remains consistent with the Ultralytics ecosystem, so switching between tasks requires few code changes.

## C3k2 Module

C3k2 is the main backbone module in YOLOv11 and an improved variant of C2f (YOLOv8).

- C3k2 uses **two small convolutions** in place of a single large convolution in each bottleneck, increasing nonlinearity and improving feature extraction.
- The `k` parameter controls the kernel size. With `k=True` (the default), it uses a larger kernel for a wider receptive field. With `k=False`, it uses a standard 3×3 kernel.
- In some configurations, C3k2 captures context better than C2f (YOLOv8) with comparable or fewer parameters.

The diagram shows the overall structure of C3k2.

```
Input → Split → [Bottleneck × n (C3k)] + Identity → Concat → Conv → Output
```

## C2PSA Block

**Cross Stage Partial with Position-Sensitive Attention (C2PSA)** follows SPPF in the backbone.

- It incorporates **Position-Sensitive Attention**, allowing the model to focus on important spatial regions in the feature map.
- It extends the SPPF-only design in YOLOv8 by adding positional attention.
- Attention scores are computed using scaled dot-product attention.

$$\text{Attention}(Q, K, V) = \text{softmax}\left(\frac{QK^T}{\sqrt{d_k}}\right)V$$

Here, $Q$, $K$, and $V$ are derived from the feature map after SPPF, and $d_k$ is the dimensionality of the key vector.

## Overall Architecture

| Component | Details |
|---|---|
| Backbone | CSPDarknet with C3k2 blocks + SPPF + C2PSA |
| Neck | FPN+PAN with C3k2 blocks |
| Head | Decoupled anchor-free head as in YOLOv8 |

- **Backbone.** C3k2 blocks replace C2f at every stage, and C2PSA is added after the existing SPPF module.
- **Neck.** FPN (Feature Pyramid Network) + PAN (Path Aggregation Network) use C3k2 in place of C2f.
- **Head.** The decoupled anchor-free head inherited from YOLOv8 uses separate branches for classification and regression.

## Multi-Task Support

YOLOv11 supports 5 vision tasks in a single framework.

| Task | Description |
|---|---|
| Detection | Standard object detection (bounding box and class) |
| Segmentation | Instance segmentation (a mask for each object) |
| Pose | Pose estimation using keypoints or skeletons |
| Classification | Image classification |
| OBB | Oriented Bounding Box detection (for arbitrarily rotated objects in satellite imagery) |

## YOLOv11 Variants

| Variant | Parameters (M) | FLOPs (G) | COCO AP (%) |
|---|---|---|---|
| YOLOv11n | 2.6 | 6.5 | 39.5 |
| YOLOv11s | 9.4 | 21.5 | 47.0 |
| YOLOv11m | 20.1 | 68.0 | 51.5 |
| YOLOv11l | 25.3 | 86.9 | 53.4 |
| YOLOv11x | 56.9 | 194.9 | 54.7 |

The benchmark uses COCO val2017 with a 640×640 input size.

## Comparison with YOLOv8

| Metric | YOLOv8x | YOLOv11m | YOLOv11x |
|---|---|---|---|
| Parameters (M) | 68.2 | 20.1 | 56.9 |
| AP (%) | 53.9 | 51.5 | 54.7 |
| FLOPs (G) | 257.8 | 68.0 | 194.9 |

YOLOv11m achieves 51.5% AP with just 20.1M parameters. YOLOv8x uses 68.2M parameters to reach 53.9% AP, so the newer model is considerably more parameter-efficient.

## Advantages

- **A unified framework** supports 5 tasks in a single codebase.
- **C3k2 offers a better parameter-to-accuracy trade-off than C2f** on some benchmarks.
- **C2PSA** helps the model focus on important regions, which is especially useful for small objects.
- **OBB support** extends the framework to satellite and aerial imagery.
- It integrates well with the Ultralytics ecosystem, including Ultralytics HUB and ONNX/TRT export.

## Limitations

- YOLOv11m (51.5% AP) comes close to YOLOv8x (53.9%) with fewer parameters, but the **gains in absolute accuracy remain limited**.
- **OBB and Pose** still require domain-specific data. COCO-pretrained weights cannot be used directly.
- C2PSA makes the architecture more complex than SPPF alone, making it harder to customize.
