---
title: "YOLOX — Anchor-Free Detection and the Decoupled Head"
date: "2025-05-27"
category: "Object Detection"
tags: ["YOLOX", "Anchor-free", "Decoupled Head", "SimOTA", "Object Detection"]
readTime: "9 min read"
excerpt: "YOLOX (2021, Megvii) brings anchor-free detection to YOLO with a Decoupled Head for separate classification and regression and SimOTA for label assignment, achieving 50.1% AP on COCO."
coverImage: "https://images.unsplash.com/photo-1644088379091-d574269d422f?w=1200&q=80"
featured: false
---

## Overview

Megvii Technology released YOLOX on arXiv in July 2021. Built with PyTorch and based on Ultralytics' YOLOv3, YOLOX introduces five main changes:

1. Anchor-free architecture
2. Multi-positive assignment
3. Decoupled detection head
4. Advanced label assignment (SimOTA)
5. Strong data augmentation

YOLOX achieved state-of-the-art results in 2021 with a favorable speed–accuracy trade-off, reaching **50.1% AP** and **68.9 FPS** on a Tesla V100.

## YOLOX Model Architecture

The YOLOX architecture has three main parts: a backbone, a neck, and a head.

### Backbone

YOLOX uses **CSPDarknet** as its backbone, with the following improvements:

- **CSPNet (Cross Stage Partial Network):** Reduces redundant computation and improves the model's ability to learn features from the data.
- **Residual Connections:** Improve gradient propagation and help the model converge faster.
- **Focus Module:** Concentrates spatial information, reducing spatial dimensions while retaining important information.

The YOLOX backbone extracts features at multiple levels, enabling the model to detect objects of different sizes.

### Neck

YOLOX uses **PANet (Path Aggregation Network)** as its neck, with the following improvements:

- **FPN (Feature Pyramid Network):** Improves detection across object sizes by aggregating features from different layers.
- **Bottom-Up Path Augmentation:** Passes information from lower-level to higher-level features, improving the representations at those layers.

### Head

YOLOX replaces the Coupled Head used in earlier YOLO versions with a **Decoupled Head**:

- **Decoupled Head:** Separates bounding box regression and classification into branches so each task can be optimized independently.
- **Anchor-Free Design:** Removes the need for anchors, reducing complexity.
- **GIoU Loss:** Uses GIoU (Generalized Intersection over Union) as the loss function to improve bounding box accuracy.

## Key Changes

### Decoupled Head

Each YOLO head performs two tasks: classification and regression. A coupled head handles both tasks in one branch, while a decoupled head uses two or more separate branches.

In a coupled head, classification and regression can interfere with each other and reduce overall model accuracy. Most object detectors therefore use a decoupled head, whether they are one-stage or two-stage detectors.

![Coupled and decoupled heads in YOLOX](images/yolo_p62_img1.png)

The authors' experiments showed that coupling the head reduced detector performance and that replacing the coupled head sped up convergence.

![Comparison of coupled and decoupled heads](images/yolo_p62_img2.png)

To decouple the head, the authors replaced one 1×1 convolutional layer with four 1×1 and four 3×3 convolutional layers.

![The YOLOv3 head compared with the YOLOX decoupled head](images/yolo_p63_img1.png)

### Anchor-free

The YOLO models from YOLOv2 through YOLOR use anchors. This approach requires determining suitable anchors for training through clustering or evolutionary search. The resulting anchors are domain-specific and generalize poorly. Anchors also make the detection head more complex and increase the number of predictions per image.

Converting YOLO to an anchor-free design is straightforward. Each head makes one prediction per location in place of predictions for three anchors, directly predicting the object's height and width. On COCO, for example, the output of each YOLOX head has shape $H \times W \times 85$ (down from $H \times W \times 255$). These changes reduce the detector's parameter count and GFLOPs, increasing speed. They also improve accuracy, a less expected result.

### Multi-positive

Alongside the anchor-free design, YOLOX uses multi-positive assignment to compensate for the imbalance caused by removing anchors. Assigning only one positive grid cell per object reduces accuracy. Other grid cells that can detect the object well provide additional gradient signals and reduce the imbalance between positive and negative cells during training.

![Single-Positive and Multi-Positive Assignment](images/yolo_p64_img1.png)

With this technique, the authors assign the central 3×3 region as positive, substantially improving model accuracy.

### SimOTA

Assigning multiple positives as described above substantially improves accuracy. In a separate study, the same authors identified four requirements for good label assignment:

1. A well-defined Loss Function
2. A Center Prior
3. A flexible number of positive grid cells for each object
4. A global view of the image beyond individual local regions

The authors' OTA method satisfies all four requirements. Because OTA increases training time by 25%, the authors use a simpler version, **SimOTA**, that achieves nearly equivalent results.

SimOTA first scores the match between each prediction and label using a cost. The cost between label $g_i$ and prediction $p_j$ is:

$$\text{Cost}_{ij} = L^{cls}_{ij} + \lambda \cdot L^{reg}_{ij}$$

Here, $\lambda$ is a balancing coefficient, and $L^{cls}_{ij}$ and $L^{reg}_{ij}$ are the classification and regression losses between label $g_i$ and prediction $p_j$.

For each label $g_i$, SimOTA then selects the top $k$ predictions $p_j$ with the lowest loss within a fixed central region, such as a 3×3 region, and designates those cells as positives. The value of $k$ varies by object.

SimOTA substantially improves model accuracy compared with multi-positive assignment.

### Strong Data Augmentation

The authors use **Mosaic** and **MixUp** to improve YOLOX performance. With strong data augmentation, pretraining on ImageNet no longer improved performance, so the authors trained the model from scratch.

## YOLOX Variants

YOLOX offers several variants with different accuracy–speed trade-offs:

| Variant | Parameters (M) | mAP (COCO) | FPS (GPU) | Notes |
|-----------|-------------|------------|-----------|---------|
| YOLOX-Nano | 0.91 | 25.3% | 285 | Embedded and IoT devices |
| YOLOX-Tiny | 5.06 | 32.8% | 150 | Real-time applications |
| YOLOX-S | 9.0 | 40.5% | 83 | High accuracy and good speed |
| YOLOX-M | 25.3 | 46.4% | 47 | Balance of accuracy and speed |
| YOLOX-L | 54.2 | 49.7% | 32 | High accuracy |
| YOLOX-X | 99.1 | 51.5% | 22 | Highest accuracy |

## Strengths and Limitations

### Strengths

YOLOX improves accuracy substantially through techniques such as dynamic SimOTA label assignment, which balances positive and negative grid cells for more effective training. It uses a strong CSPDarknet backbone and eliminates anchor boxes through an anchor-free design, reducing complexity and improving generalization. Augmentations such as Mosaic, MixUp, and RandomCrop further improve generalization. YOLOX also maintains fast inference, making it suitable for real-time applications.

### Limitations

YOLOX requires substantial hardware resources and longer training times because it uses complex techniques such as SimOTA and dynamic k estimation. This increases computational cost, particularly for larger models such as YOLOX-L or YOLOX-X. The changes also make the model harder for newcomers to understand and break backward compatibility with earlier YOLO versions. YOLOX may fall short in some applications with the strictest accuracy requirements.
