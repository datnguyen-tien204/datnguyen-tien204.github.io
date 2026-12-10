---
title: "YOLOv7 — ELAN, Auxiliary Head, and E-ELAN"
date: "2025-03-27"
category: "Object Detection"
tags: ["YOLOv7", "ELAN", "E-ELAN", "Auxiliary Head", "Implicit Knowledge", "Object Detection"]
readTime: "12 min read"
excerpt: "YOLOv7 (2022) combines the efficient ELAN architecture with an Auxiliary Head for deep supervision, extends gradient paths with E-ELAN, and incorporates Implicit Knowledge from YOLOR. It achieves the highest AP in its speed class."
coverImage: "https://images.unsplash.com/photo-1746632732438-5deb36cc9d3a?w=1200&q=80"
featured: false
---

## Overview

The authors of YOLOv4 and YOLOR officially presented YOLOv7 at CVPR 2023. At the time, it outperformed all existing object detectors in speed and accuracy across the range from 5 FPS to 160 FPS.

Like YOLOv4, YOLOv7 trains exclusively on MS COCO, using a backbone initialized from scratch. YOLOv7 introduces architectural changes and a set of bag-of-freebies techniques that improve accuracy at the cost of longer training, with inference speed unaffected.

YOLOv7 uses the following components:

1. **Backbone:** ELAN (YOLOv7-p5, YOLOv7-p6), E-ELAN (YOLOv7-E6E)
2. **Neck:** SPPCSPC + (CSP-OSA)PANet (YOLOv7-p5, YOLOv7-p6) + RepConv
3. **Head:** YOLOR + Auxiliary Head (YOLOv7-p6)

## Network Architecture

### Backbone — ELAN Block

YOLOv7 uses **ELAN (Efficient Layer Aggregation Network)** as its backbone.

An ELAN block consists of 3 parts: Cross Stage Partial, the Computation Block, and PointWiseConv. Its design draws on 2 earlier studies, CSPNet and VoVNet. The Computation Block generates new features through 3×3 convolutions. At the end of the block, feature maps are concatenated along the channel dimension, as in VoVNet, and passed through PointWiseConv (1×1 convolution).

![Backbone ELAN Block](images/yolo_p75_img1.png)

### Transition Block

The network uses 1 Transition Block to connect 2 ELAN Blocks. It combines 1×1 convolutions with max pooling to aggregate the most salient shared features.

![Transition Block connecting 2 ELAN Blocks](images/yolo_p76_img1.png)

## Neck

### SPPCSPC

YOLOv4 first used SPP, and YOLOv5 improved it with SPPF. YOLOv7 applies CSP to SPP to create **SPPCSPC**, adding 1 branch with a 1×1 convolution to the block. This speeds up inference and preserves more important information.

![SPPCSP Block](images/yolo_p76_img2.png)

### PAN (Path Aggregation Network)

PAN, used in YOLOv4, extends FPN with 1 additional path that propagates information from shallow layers back to deeper layers and combines the 2 feature maps. YOLOv7's PAN uses concatenation. After fusion with feature maps from the scale above, a **CSP-OSA module** processes the intermediate feature map before fusion with the scale below. In standard FPN or PANet, that second fusion happens directly.

![Top-Down Pathway in PAN](images/yolo_p77_img1.png)

In the bottom-up pathway, CSP-OSA processes feature maps from the scale below, and a Transition Block downsamples them in place of the standard PAN 3×3 convolution.

![Bottom-Up Pathway in PAN](images/yolo_p77_img2.png)

CSP-OSA applies CSP to the OSA module introduced in VoVNet. This module consumes less power than Resnet and DenseNet.

![CSP-OSA module](images/yolo_p77_img3.png)

The 2 pathways in more detail:

![Details of the top-down and bottom-up pathways](images/yolo_p78_img1.png)

### RepConv (Reparameter Convolution)

After PAN, a 3×3 convolution processes the feature maps at each scale to extract as much information as possible before classification. YOLOv7 replaces this 3×3 convolution with **RepConv**, which uses reparameterization, a technique first introduced in RepVGG.

Reparameterization works differently during training and inference:

- **Training:** The architecture uses multiple branches or blocks with separate weights to better learn complex features. Convolution, Batch Normalization, and Skip Connection layers can be kept separate to facilitate optimization.
- **Inference:** The branches or blocks are merged into a simpler structure. Fusing the weights from different branches into a single set reduces computational complexity and speeds up processing.

## Head — Implicit Knowledge

The YOLOv7 head uses Implicit Knowledge from YOLOR. It combines the following features and parameters:

- **Explicit Features:** Directly observable and definable attributes, such as object position, size, or class. The network extracts them through standard convolutional and fully connected layers.
- **Implicit Features:** Attributes that are difficult to observe or define directly, such as context or relationships between objects. The model learns them through additional parameters called Implicit Parameters.
- **Mechanism:** The pipeline adds implicit parameters as a layer without a direct connection to the explicit features. The parameters are independent of any particular layer and are optimized throughout training. This lets the model learn both explicit and implicit features, improving accuracy and generalization.

![Implicit Knowledge in YOLOv7](images/yolo_p79_img1.png)

## Notable Changes

### Label Assignment

Label Assignment (LA) determines which cells contain objects and count as positive samples, and which lack objects and count as negative samples. These assignments directly affect the model's loss.

The assignment process differs between two types of models:

1. **Anchor-based (e.g., RetinaNet, YOLOv2+):** Cells are assigned anchor boxes and use them to predict bounding boxes. The predictions include a center $(c_x, c_y)$, length $w$, and width $h$.

2. **Anchor-free (e.g., FCOS):** These models operate without anchor boxes. They identify positive samples using distances from cell centers to the bounding box edges $(l, t, r, b)$ and predict those edges directly from each cell center.

![Differences between anchor-based RetinaNet and anchor-free FCOS](images/yolo_p80_img1.png)

![Detailed anchor calculations for anchor-based and anchor-free methods](images/yolo_p81_img1.png)

The two approaches differ primarily in the number of anchors per cell, how they assign positive and negative labels to anchors, and how they predict bounding boxes.

YOLOv7 uses **SimOTA**, a similarity-based method for optimal label assignment. SimOTA computes similarity using IoU (Intersection over Union) or GIoU and uses optimal transport to assign labels to anchors, addressing imbalanced label assignment.

## YOLOv7 Variants

### YOLOv7-p5

The models in this group train on 640×640 images. The YOLOv7-p5 group includes 3 models: YOLOv7-tiny, YOLOv7, and YOLOv7x.

**Model Scaling:** To create different variants efficiently, the YOLOv7 authors proposed a scaling method for concatenation-based models. Model scaling operates along 3 dimensions:

- **Depth scaling:** Increases the number of layers.
- **Width scaling:** Increases the number of channels.
- **Resolution scaling:** Adjusts the input image size.

The YOLOv7 authors calculated that scaling depth by a factor of 1.5 called for scaling width by a factor of 1.25. Applying joint depth and width scaling to the ELAN Block increases the number of layers in its Computation Block from 4 → 6 (a factor of 1.5), and the concatenated channel count from 64×4 → 64×5 (a factor of 1.25).

![Scaling 1 dimension immediately affects the other in a concatenation-based model](images/yolo_p83_img1.png)

![First ELAN Block before scaling (left) and after scaling (right)](images/yolo_p83_img2.png)

### YOLOv7-p6

The models in this group train on 1280×1280 images. The YOLOv7-p6 group includes 3 models: **YOLOv7-w6**, **YOLOv7-e6**, and **YOLOv7-d6**.

The scaling rules for YOLOv7-p5 also apply to YOLOv7-p6. Using YOLOv7-w6 as the baseline, the authors kept the same channel and layer counts in the YOLOv7-w6 ELAN Computation Block as in YOLOv7. YOLOv7-w6 differs from YOLOv7 in the number of backbone stages.

![YOLOv7 has 5 backbone stages, and YOLOv7-w6 has 6](images/yolo_p84_img1.png)

### Auxiliary Head (Deep Supervision)

Adding an Auxiliary Head to classification or semantic segmentation is straightforward because the ground-truth targets for these 2 tasks are well defined. In object detection, determining the targets through label assignment is a research topic in its own right.

![Ways to use the Auxiliary Head. Assigner denotes label assignment, GT denotes ground truth, Aux Head denotes the Auxiliary Head, and the Lead Head produces predictions at inference](images/yolo_p84_img2.png)

YOLOv7 uses SimOTA for label assignment. In YOLOv7, the Aux Head gets its training targets from the **Lead Head** predictions in place of its own. The Lead Head has strong learning capacity, so the targets derived from it provide better representations and correlate more closely with ground truth. The Aux Head thus learns from better targets.

This can also be viewed as "residual learning." The Aux Head precedes the Lead Head and learns information that the Lead Head has already captured. The Lead Head can then focus on learning residual information it had previously missed.

![Standard model (left) and model with an Aux Head (right)](images/yolo_p85_img1.png)

YOLOv7 refines this Lead Head guidance (Guided Lead Head) by generating 2 distinct targets from the Lead Head:

- One for the Lead Head itself (**fine label**)
- One for the Aux Head (**coarse label**)

All YOLOv7 Aux Heads are attached to the neck.

### YOLOv7-E6E and E-ELAN

YOLOv7-E6E also trains with an image size of 1280, as in the YOLOv7-p6 group, but departs from the standard model scaling rule. The YOLOv7 authors found that applying the standard rule to ELAN and increasing the layer count in the Computation Block would disrupt ELAN's stability.

The authors therefore created **E-ELAN (Extended ELAN)**:

![E-ELAN architecture](images/yolo_p86_img1.png)

The architectural extension applies to both ELAN in the backbone and CSP-OSA in the neck. YOLOv7-E6E also uses an Auxiliary Head, as do the YOLOv7-p6 models.

## Strengths and Limitations

### Strengths

- **Strong classification and object detection performance:** YOLOv7 achieves high performance through techniques such as SimOTA, reparameterization, and Implicit Knowledge.
- **Integration of new techniques:** Modules such as ELAN, E-ELAN, and SPPCSPC, combined with optimization methods, help YOLOv7 use computational resources efficiently.
- **Multiple model sizes:** YOLOv7 offers variants of different sizes (YOLOv7-p5, YOLOv7-p6, etc.), making it easier to match a model to hardware requirements.
- **Auxiliary Head with Guided Lead Head** improves deep supervision and helps the model learn residual information.

### Limitations

- **Demanding hardware requirements:** YOLOv7 requires powerful hardware for optimal performance, particularly for larger variants or high-resolution video.
- **Difficult parameter tuning:** Integrating many new techniques and structures makes it challenging for users new to YOLOv7 to tune its parameters for optimal results.
