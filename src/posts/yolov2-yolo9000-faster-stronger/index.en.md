---
title: "YOLOv2 (YOLO9000) — Faster, Stronger, Better"
date: "2024-10-03"
category: "Object Detection"
tags: ["YOLO", "YOLOv2", "YOLO9000", "Darknet-19", "Anchor Box", "Batch Normalization"]
readTime: "7 min read"
excerpt: "YOLOv2 extends YOLOv1 with Batch Normalization, anchor boxes, K-means clustering, and a Darknet-19 backbone, bringing detection to more than 9000 object categories."
coverImage: "https://images.unsplash.com/photo-1605546290557-ff57ffe5abcc?w=1200&q=80"
featured: false
---

## Overview

YOLOv2 (also known as YOLO9000) is the second version of the YOLO algorithm, introduced by Joseph Redmon and Ali Farhadi in 2016. YOLOv2 was designed to improve performance and speed substantially over YOLOv1 and expand detection to more than 9000 object categories, hence the name YOLO9000.

## Key Improvements

YOLOv2 introduces several technical improvements over YOLOv1.

### Batch Normalization

- Batch Normalization is added after every convolutional layer to stabilize training and accelerate convergence.
- Dropout is removed because Batch Normalization already acts as a regularizer.
- These changes improve mAP by about 2%.

### High Resolution Classifier

- YOLOv1 trains its classifier at 224×224 and then increases the resolution to 448×448 for detection.
- YOLOv2 fine-tunes its classifier at 448×448 for 10 epochs before switching to detection, allowing the network to adapt to the higher resolution.
- This improves mAP by about 4%.

### Anchor Boxes (Convolutional With Anchor Boxes)

- YOLOv2 uses predefined anchor boxes in place of the direct bounding box coordinate predictions in YOLOv1.
- It removes the fully connected layers and uses anchor boxes to predict bounding boxes.
- Each anchor box represents a characteristic shape and size, making it easier for the model to learn different object aspect ratios.
- The input size decreases from 448×448 to 416×416 so that the final feature map has odd spatial dimensions (13×13), giving it a single central cell for detecting large objects near the center of the image.

### Dimension Clusters (K-means Clustering)

- YOLOv2 uses K-means clustering on the training set to find suitable anchor box dimensions automatically.
- It uses an IoU-based distance in place of Euclidean distance so the clusters reflect how well bounding boxes overlap.
- It uses k=5 anchor boxes to balance complexity and recall.

### Direct Location Prediction

- YOLOv1 predicts coordinate offsets directly, without constraints, making the network unstable early in training.
- YOLOv2 predicts coordinates relative to the grid cell using a sigmoid function, which keeps the offset values in the interval [0, 1].

$$b_x = \sigma(t_x) + c_x$$
$$b_y = \sigma(t_y) + c_y$$
$$b_w = p_w e^{t_w}$$
$$b_h = p_h e^{t_h}$$

Here, $c_x$ and $c_y$ are the coordinates of the cell's upper-left corner, and $p_w$ and $p_h$ are the prior width and height of the anchor box.

### Fine-Grained Features (Passthrough Layer)

- A Passthrough Layer combines a higher-resolution feature map (26×26) with a lower-resolution feature map (13×13).
- As with skip connections in ResNet, this helps the model detect small objects.
- The 26×26×512 feature map is reshaped to 13×13×2048 and concatenated with the 13×13 feature map.

### Multi-Scale Training

- YOLOv2 is trained at several input sizes, from 320×320 to 608×608, changing the size every 10 batches.
- This helps the model learn to detect objects at different scales.
- At a small input size of 288×288, YOLOv2 runs at more than 90 FPS with mAP close to that of Fast R-CNN.

## Backbone: Darknet-19

YOLOv2 uses Darknet-19 as its backbone, with 19 convolutional layers and 5 max-pooling layers.

| Type          | Filters | Size/Stride | Output      |
|---------------|---------|-------------|-------------|
| Convolutional | 32      | 3×3         | 224×224     |
| Maxpool       |         | 2×2/2       | 112×112     |
| Convolutional | 64      | 3×3         | 112×112     |
| Maxpool       |         | 2×2/2       | 56×56       |
| Convolutional | 128     | 3×3         | 56×56       |
| Convolutional | 64      | 1×1         | 56×56       |
| Convolutional | 128     | 3×3         | 56×56       |
| Maxpool       |         | 2×2/2       | 28×28       |
| Convolutional | 256     | 3×3         | 28×28       |
| Convolutional | 128     | 1×1         | 28×28       |
| Convolutional | 256     | 3×3         | 28×28       |
| Maxpool       |         | 2×2/2       | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Convolutional | 256     | 1×1         | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Convolutional | 256     | 1×1         | 14×14       |
| Convolutional | 512     | 3×3         | 14×14       |
| Maxpool       |         | 2×2/2       | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 512     | 1×1         | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 512     | 1×1         | 7×7         |
| Convolutional | 1024    | 3×3         | 7×7         |
| Convolutional | 1000    | 1×1         | 7×7         |
| Avgpool       |         | Global      | 1000        |
| Softmax       |         |             |             |

## YOLO9000

YOLO9000 extends YOLOv2 through a technique called **WordTree**, which combines ImageNet classification data and COCO detection data for joint training. WordTree organizes labels into a WordNet-based hierarchy, allowing the model to learn relationships between classes and predict more than 9000 object categories.

## Advantages and Limitations

### Advantages

- Batch Normalization, anchor boxes, and Multi-Scale Training bring substantial improvements over YOLOv1.
- Darknet-19 is lighter than VGG-16 (8.52 billion operations versus 30.69 billion) while attaining high accuracy on ImageNet.
- Multi-Scale Training makes the model more flexible by enabling detection at different scales.
- YOLO9000 can detect more than 9000 object categories, far more than conventional detectors.

### Limitations

- Small objects remain difficult to detect, although the Passthrough Layer helps.
- The backbone lacks modern techniques such as residual connections.
- YOLO9000 has limited detection performance on classes that are present only in ImageNet and absent from COCO.
