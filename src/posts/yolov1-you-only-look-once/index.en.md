---
title: "YOLOv1 — Detecting Objects in a Single Look"
date: "2024-03-16"
category: "Object Detection"
tags: ["YOLO", "YOLOv1", "Object Detection", "CNN", "Real-time"]
readTime: "8 min read"
excerpt: "YOLOv1 (2015) is Joseph Redmon's pioneering object detection architecture, replacing the two-stage approach with a single forward pass over an S×S grid."
coverImage: "https://images.unsplash.com/photo-1673732250907-b6a8ea5e6f0b?w=1200&q=80"
featured: false
---

## Overview

YOLOv1 (You Only Look Once version 1) is the first version of the YOLO algorithm, introduced by Joseph Redmon and colleagues in 2015. YOLOv1 stands out for its ability to detect objects in images at very high speed. Traditional object detectors use two stages, first proposing candidate object regions and then classifying them. YOLOv1 instead divides the input image into a grid and classifies objects directly by predicting bounding boxes and class probabilities in each cell.

## Core Idea

YOLO passes the input image through a CNN to produce an S×S feature map, called a grid. It detects objects in each cell of this S×S grid. In effect, YOLO detects objects across the entire image without a separate region proposal step.

Each cell predicts B bounding boxes and probabilities for C classes. A bounding box contains 5 values, comprising its center coordinates (x,y), its width and height (w,h), and a confidence score. The score indicates whether the bounding box contains an object. If the box contains no object, the other box predictions and the classification predictions are ignored, filtering out regions without objects. This use of confidence is similar to the first stage of a two-stage detector, which identifies regions likely to contain objects.

Each cell therefore predicts a tensor with $B \times 5 + C$ elements. B is the number of bounding boxes, the factor of 5 accounts for the 5 values in each box (center coordinates, dimensions, and confidence), and C is the number of classes. For a feature map with $S \times S$ cells, the network's prediction tensor contains $S \times S \times (B \times 5 + C)$ elements.

## Network Architecture

Unlike newer models, YOLOv1 has no feature aggregation neck. This limits YOLOv1's performance.

![YOLOv1 network architecture](images/yolo_p37_img1.png)

YOLOv1 takes a 448×448 image as input. The image passes through a series of CNN layers that extract features and spatial information.

## Loss Function

Computing a loss requires at least 2 inputs, the network's prediction and the target it should match. The YOLOv1 loss is given by Equation 3.1.

$$\mathcal{L} = \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(x_i - \hat{x}_i)^2 + (y_i - \hat{y}_i)^2\right]$$

$$+ \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(\sqrt{w_i} - \sqrt{\hat{w}_i})^2 + (\sqrt{h_i} - \sqrt{\hat{h}_i})^2\right]$$

$$+ \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} (C_i - \hat{C}_i)^2 + \lambda_{\text{noobj}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{noobj}} (C_i - \hat{C}_i)^2$$

$$+ \sum_{i=0}^{S^2} \mathbb{1}_i^{\text{obj}} \sum_{c \in \text{classes}} (p_i(c) - \hat{p}_i(c))^2 \tag{3.1}$$

The loss function has 3 components, namely Confidence Loss, Classification Loss, and Localization (Regression) Loss.

### Confidence Loss

This term measures confidence error across the entire image, with S×S cells and B bounding boxes per cell (Equation 3.2).

$$\sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} (C_i - \hat{C}_i)^2 + \lambda_{\text{noobj}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{noobj}} (C_i - \hat{C}_i)^2 \tag{3.2}$$

For a single bounding box in a cell, the loss is $(C_i - \hat{C}_i)^2$. Its target, $\hat{C}_i$, is the IoU between the predicted bounding box and the ground-truth bounding box.

Among the B bounding boxes predicted in cell i, the box j with the highest IoU with the ground-truth bounding box has $\mathbb{1}_{ij}^{\text{obj}} = 1$. For the other boxes, the indicator is $= 0$.

Cells without objects greatly outnumber cells with objects, so their loss contribution would otherwise be much larger. The weight $\lambda_{\text{noobj}} = 0.5$ reduces the contribution of cells without objects.

### Classification Loss

$$\sum_{i=0}^{S^2} \mathbb{1}_i^{\text{obj}} \sum_{c \in \text{classes}} (p_i(c) - \hat{p}_i(c))^2 \tag{3.3}$$

The classification target $c$ is a one-hot vector, as in standard classification tasks. Classification loss is computed only for cells containing an object and is 0 for all other cells.

### Localization (Regression) Loss

$$\lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(x_i - \hat{x}_i)^2 + (y_i - \hat{y}_i)^2\right] + \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(\sqrt{w_i} - \sqrt{\hat{w}_i})^2 + (\sqrt{h_i} - \sqrt{\hat{h}_i})^2\right] \tag{3.4}$$

As with Confidence Loss, this term is evaluated for each bounding box in each cell. The loss is computed when the cell contains an object and is 0 otherwise.

The terms for bounding box width and height use square roots to account for differences in box size. An error of a few pixels matters less for a large box than for a small one.

## Advantages and Limitations

### Advantages

- YOLOv1 is fast because it detects objects in a single forward pass, making it suitable for real-time applications.
- The model is simpler and easier to deploy than more complex two-stage architectures such as Faster R-CNN.

### Limitations

- YOLOv1 can predict only one object per cell. When two objects occupy the same cell or objects are grouped together, YOLOv1 struggles to detect them individually.
- With only 2 bounding boxes, YOLOv1 struggles with objects whose aspect ratios differ from those seen during training.
- YOLOv1's regression loss is suboptimal, leading to imprecise bounding box predictions.
