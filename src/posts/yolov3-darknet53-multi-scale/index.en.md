---
title: "YOLOv3 — Multi-Scale Detection with Darknet-53"
date: "2024-10-06"
category: "Object Detection"
tags: ["YOLO", "YOLOv3", "Darknet-53", "Multi-scale", "FPN", "Object Detection"]
readTime: "9 min read"
excerpt: "YOLOv3 adds a Darknet-53 backbone, multi-scale prediction at 3 grid sizes, and multi-label classification, reaching 36.2% AP at 20 FPS on COCO."
coverImage: "https://images.unsplash.com/photo-1615213725141-d3172b0f0c03?w=1200&q=80"
featured: false
---

## Overview

YOLOv3 is the third version of the YOLO algorithm, introduced by Joseph Redmon and Ali Farhadi in 2018. YOLOv3 improves substantially on YOLOv2 with a more capable backbone (Darknet-53), multi-scale predictions across 3 grid sizes, and a switch to multi-label classification. The model reaches 36.2% AP at 20 FPS on COCO.

## Key Improvements

### Multi-Scale Predictions

Inspired by the Feature Pyramid Network (FPN) architecture, YOLOv3 makes predictions at 3 different scales.

- **y1** (large cells, 13×13 grid) detects large objects. It uses the 3 largest anchor boxes.
- **y2** (medium cells, 26×26 grid) detects medium-sized objects. It uses the 3 medium-sized anchor boxes. The feature map from y1 is upsampled and concatenated with the 26×26 feature map from the backbone.
- **y3** (small cells, 52×52 grid) detects small objects. It uses the 3 smallest anchor boxes. The feature map from y2 is upsampled and concatenated with the 52×52 feature map from the backbone.

Each scale predicts 3 bounding boxes per cell, with $4 + 1 + C$ values per box for coordinates, confidence, and C class scores.

![YOLOv3 architecture with multi-scale predictions](images/yolo_p44_img1.png)

### Multi-Label Classification

- YOLOv2 uses Softmax for classification, assuming that each object belongs to a single class.
- YOLOv3 replaces Softmax with independent Sigmoid functions for each class, allowing an object to belong to multiple classes at once (multi-label classification).
- This is particularly useful when classes overlap, such as "person" and "woman".

### Darknet-53 Backbone

YOLOv3 upgrades the backbone from Darknet-19 to Darknet-53, using residual connections similar to those in ResNet to train a deeper network more effectively.

## Backbone: Darknet-53

Darknet-53 has 53 convolutional layers organized into residual blocks.

| Layer         | Filters | Size   | Repeat | Output Size |
|---------------|---------|--------|--------|-------------|
| Convolutional | 32      | 3×3    | 1      | 256×256     |
| Convolutional | 64      | 3×3/2  | 1      | 128×128     |
| Residual      |         |        | 1×     | 128×128     |
| Convolutional | 128     | 3×3/2  | 1      | 64×64       |
| Residual      |         |        | 2×     | 64×64       |
| Convolutional | 256     | 3×3/2  | 1      | 32×32       |
| Residual      |         |        | 8×     | 32×32       |
| Convolutional | 512     | 3×3/2  | 1      | 16×16       |
| Residual      |         |        | 8×     | 16×16       |
| Convolutional | 1024    | 3×3/2  | 1      | 8×8         |
| Residual      |         |        | 4×     | 8×8         |
| Avgpool       |         | Global | 1      | 1×1         |
| Connected     |         |        | 1      | 1000        |
| Softmax       |         |        |        |             |

Each residual block contains two convolutional layers (1×1 and 3×3) with a skip connection. The following results compare performance on ImageNet.

- **Darknet-53** achieves 77.2% Top-1 accuracy and 93.8% Top-5 accuracy at 2 billion operations per second
- **ResNet-101** achieves 77.1% Top-1 accuracy at 1.51 billion operations per second (1.5× slower)
- **ResNet-152** achieves 77.6% Top-1 accuracy at 1.09 billion operations per second (2× slower)

Darknet-53 matches the performance of ResNet-152 while running twice as fast.

## Overall Architecture (Backbone, Neck, Head)

![Overall YOLOv3 architecture](images/yolo_p45_img1.png)

### Backbone

Darknet-53 extracts features from the input image. The backbone provides three feature maps at different scales.

- 52×52 feature map (after Residual ×8 with 256 filters)
- 26×26 feature map (after Residual ×8 with 512 filters)
- 13×13 feature map (after Residual ×4 with 1024 filters)

### Neck

The neck aggregates features from different layers of the backbone. YOLOv3 uses an FPN-like structure.

- The 13×13 feature map passes through a series of convolutional layers to produce the y1 output for large objects.
- The 13×13 feature map is upsampled (×2) to 26×26, concatenated with the 26×26 feature map from the backbone, and processed to produce the y2 output for medium-sized objects.
- The 26×26 feature map is upsampled (×2) to 52×52, concatenated with the 52×52 feature map from the backbone, and processed to produce the y3 output for small objects.

### Head

The head makes final predictions at each scale. For a 416×416 input image and C classes, it produces the tensors below.

- **y1** has shape $13 \times 13 \times 3 \times (4 + 1 + C)$
- **y2** has shape $26 \times 26 \times 3 \times (4 + 1 + C)$
- **y3** has shape $52 \times 52 \times 3 \times (4 + 1 + C)$

## Anchor Boxes in YOLOv3

YOLOv3 uses K-means clustering (k=9) to find 9 anchor boxes, distributed evenly across the 3 prediction scales. The COCO anchors are grouped by size.

- **Small anchors** (for 52×52) are (10×13), (16×30), and (33×23)
- **Medium anchors** (for 26×26) are (30×61), (62×45), and (59×119)
- **Large anchors** (for 13×13) are (116×90), (156×198), and (373×326)

## Performance

The table shows results on COCO.

| Model         | AP    | AP50  | AP75  | APS   | APM   | APL   | FPS |
|---------------|-------|-------|-------|-------|-------|-------|-----|
| SSD321        | 28.0  | 45.4  | 29.3  | 6.0   | 28.3  | 49.8  | 61  |
| DSSD321       | 28.0  | 46.1  | 29.2  | 7.4   | 28.1  | 47.6  | 46  |
| SSD513        | 31.2  | 50.4  | 33.3  | 10.2  | 34.5  | 49.8  | 19  |
| DSSD513       | 33.2  | 53.3  | 35.2  | 13.0  | 35.4  | 51.1  | 5.5 |
| RetinaNet     | 39.1  | 59.1  | 42.3  | 21.8  | 42.7  | 50.2  | 5   |
| **YOLOv3-608** | **33.0** | **57.9** | **34.4** | **18.3** | **35.4** | **41.9** | **20** |

YOLOv3 achieves 36.2% AP at 608×608 and runs substantially faster than methods with comparable accuracy.

## Advantages and Limitations

### Advantages

- Multi-scale predictions improve detection across object sizes, particularly for small objects.
- Residual connections let Darknet-53 train a deeper network more effectively.
- Multi-label classification with Sigmoid handles overlapping classes.
- Inference is fast enough for many practical applications (20 FPS at 608×608).

### Limitations

- Performance on small objects (APS = 18.3%) remains below that of methods such as RetinaNet.
- The architecture is more complex than YOLOv1 and YOLOv2, making it harder to customize.
- The model lacks the advanced augmentation and regularization techniques used in later versions.
