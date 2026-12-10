---
title: "YOLOv4 — The Optimal Balance Between Speed and Accuracy"
date: "2024-12-30"
category: "Object Detection"
tags: ["YOLO", "YOLOv4", "CSPDarknet", "PANet", "SPP", "BoF", "BoS"]
readTime: "12 min read"
excerpt: "YOLOv4 combines dozens of advanced techniques, including CSPDarknet53, PANet, SPP, Mosaic augmentation, and CIoU loss, into an optimized detector that runs on conventional GPUs."
coverImage: "https://images.unsplash.com/photo-1584116450724-188dc765968f?w=1200&q=80"
featured: false
---

## Overview

Alexey Bochkovskiy, Chien-Yao Wang, and Hong-Yuan Mark Liao introduced YOLOv4 in 2020. It marked a turning point after Joseph Redmon, the original author of YOLO, stopped development over concerns about the social impact of object detection technology. YOLOv4 systematically combines dozens of advanced techniques from the research community into an optimized detector that can run on conventional GPUs such as the NVIDIA V100, achieving 43.5% AP on COCO at 65 FPS.

The YOLOv4 paper groups these techniques into two categories:

- **Bag of Freebies (BoF)**: Techniques that increase training cost while leaving inference speed unchanged.
- **Bag of Specials (BoS)**: Techniques that slightly increase inference cost while substantially improving accuracy.

## Overall Architecture

![Overall YOLOv4 architecture](images/yolo_p48_img1.png)

YOLOv4 uses a three-part architecture consisting of a backbone, a neck, and a head:

- **Backbone**: CSPDarknet-53
- **Neck**: SPP + PANet
- **Head**: YOLOv3 Head (multi-scale prediction)

## Backbone: CSPDarknet-53

### Cross Stage Partial Network (CSP)

CSPNet addresses redundant computation in large network architectures. The core idea is to split the input feature map into two branches:

- **Branch 1**: Passes through standard Dense Blocks / Residual Blocks.
- **Branch 2**: Bypasses these blocks through a skip connection.

The two branches are then concatenated. This reduces redundant gradient computation, speeds up learning, and lowers memory requirements.

![CSPBlock in CSPDarknet-53](images/yolo_p47_img1.png)

CSPDarknet-53 applies CSP to each stage of Darknet-53:

$$\mathbf{x}_{k+1} = H_k(\mathbf{x}_k) + f(\mathbf{x}_0)$$

Here, $H_k$ denotes the transformations in the Dense Block, and $f(\mathbf{x}_0)$ is the partial transition branch from the stage's input feature map.

**Benefits of CSPDarknet-53**:
- Fewer parameters and fewer floating-point operations (FLOPs) than standard Darknet-53.
- Greater representational capacity.
- Reduced memory bandwidth bottlenecks.

## Neck: SPP + PANet

### Spatial Pyramid Pooling (SPP)

![SPP Module](images/yolo_p49_img2.png)

SPP follows the backbone and increases the receptive field while preserving feature map dimensions. It applies max pooling with different kernel sizes (1×1, 5×5, 9×9, 13×13) in parallel and concatenates the results:

$$\text{SPP}(x) = \text{Concat}[\text{MaxPool}_{1\times1}(x),\ \text{MaxPool}_{5\times5}(x),\ \text{MaxPool}_{9\times9}(x),\ \text{MaxPool}_{13\times13}(x)]$$

This lets the model capture context at multiple scales with little additional computation.

### Path Aggregation Network (PANet)

![PANet in YOLOv4](images/yolo_p49_img1.png)

PANet extends YOLOv3's FPN with **bottom-up path augmentation**, a bottom-up path that follows the FPN's top-down path.

- **Top-down path (FPN)**: From feature maps at 13×13 → 26×26 → 52×52, it propagates high-level semantic information to higher-resolution layers.
- **Bottom-up path (PANet)**: From feature maps at 52×52 → 26×26 → 13×13, it propagates fine-grained localization information to layers with higher-level semantics.

Combining both directions gives each prediction scale access to semantic and localization information.

**Change to the original PANet**: YOLOv4 replaces addition with concatenation, preserving more information when combining feature maps.

## Bag of Freebies (BoF)

### Data Augmentation

#### Mosaic Augmentation

One of YOLOv4's most important improvements, Mosaic randomly combines 4 different training images into a single image:

- Each image is resized and placed in one of the four corners of the new image.
- The object bounding boxes are adjusted accordingly.

**Benefits**:
- Increases the diversity of the training data.
- Teaches the model to detect objects across different scales and contexts.
- Reduces the need for a large batch size by letting Batch Normalization compute statistics across content from 4 images per training example instead of 1.

#### Self-Adversarial Training (SAT)

SAT is an augmentation technique that runs in two steps:

1. **Step 1 (Adversarial attack)**: The network attacks its own input by adjusting the image in the direction opposite to the gradient, making its contents harder to detect.
2. **Step 2 (Normal training)**: The network trains as usual on the modified image.

This helps the model learn more invariant features and generalize better.

### Improved Loss Functions

#### CIoU Loss

YOLOv4 uses CIoU (Complete IoU) Loss for localization in place of YOLOv3's MSE Loss:

$$\mathcal{L}_{\text{CIoU}} = 1 - \text{IoU} + \frac{\rho^2(\mathbf{b}, \mathbf{b}^{gt})}{c^2} + \alpha v$$

![Illustration of bounding box calculations with CIoU](images/yolo_p50_img1.png)

The terms are:
- $\rho^2(\mathbf{b}, \mathbf{b}^{gt})$ is the squared Euclidean distance between the centers of the predicted and ground-truth boxes.
- $c$ is the diagonal of the smallest enclosing box that contains both boxes.
- $\alpha v$ penalizes differences in aspect ratio.

CIoU accounts for overlap area, center distance, and aspect ratio together, enabling faster and more accurate convergence.

$$v = \frac{4}{\pi^2}\left(\arctan\frac{w^{gt}}{h^{gt}} - \arctan\frac{w}{h}\right)^2$$

$$\alpha = \frac{v}{(1 - \text{IoU}) + v}$$

### Other BoF Techniques

- **DropBlock regularization**: Drops contiguous blocks of a feature map in place of the randomly selected points used in standard Dropout, making it more effective for CNNs.
- **Class label smoothing**: Uses soft targets (e.g., 0.1/0.9) in place of hard 0/1 targets to reduce overconfidence.
- **Cosine Annealing LR Scheduler**: Varies the learning rate according to a cosine function:

![Cosine Annealing Learning Rate](images/yolo_p52_img1.png)

$$\eta_t = \eta_{\min} + \frac{1}{2}(\eta_{\max} - \eta_{\min})\left(1 + \cos\frac{t\pi}{T}\right)$$

- **Genetic algorithm for hyperparameter optimization**: Searches for the optimal set of hyperparameters during the first 10 epochs.
- **Random training shapes**: Trains on randomly selected image sizes, as in YOLOv2.

## Bag of Specials (BoS)

### Mish Activation

The backbone uses Mish activation in place of Leaky ReLU:

$$\text{Mish}(x) = x \cdot \tanh(\ln(1 + e^x))$$

Mish is smooth (differentiable everywhere) and unbounded above, with a small negative lower bound. These properties help improve generalization.

### Multi-input Weighted Residual Connections (MiWRC)

Used in the neck, these connections combine feature maps from multiple layers with learned weights:

$$\mathbf{O} = \sum_{i} w_i \cdot \mathbf{I}_i, \quad w_i = \frac{e^{w_i'}}{\sum_j e^{w_j'}}$$

### Other BoS Techniques

- **SPP block**: As described in the neck section, it increases the receptive field with little additional computation.
- **SAM block (modified)**: The Spatial Attention Module switches from pointwise to spatial attention, allowing the model to focus on important regions of the feature map.
- **PAN (modified)**: Path Aggregation Network with concatenation in place of addition.

## Results

Results on COCO test-dev:

| Model            | AP    | AP50  | AP75  | FPS (V100) |
|------------------|-------|-------|-------|------------|
| YOLOv3-608       | 33.0  | 57.9  | 34.4  | 20         |
| EfficientDet-D3  | 45.8  | 65.0  | 49.3  | 11.8       |
| **YOLOv4-608**   | **43.5** | **65.7** | **47.3** | **65**  |
| YOLOv4-tiny      | 22.0  | 41.2  | 21.9  | 371        |

YOLOv4 achieves 43.5% AP at 65 FPS on an NVIDIA V100, outperforming YOLOv3 in both accuracy and speed.

## Strengths and Limitations

### Strengths

- Systematically combines advanced techniques to achieve a state-of-the-art accuracy–speed trade-off.
- CSPDarknet-53 uses fewer FLOPs and less memory than standard Darknet-53.
- Mosaic augmentation makes training more effective with small batches.
- CIoU Loss substantially improves localization accuracy.
- Runs well on conventional GPUs such as the RTX 2080 Ti.

### Limitations

- The architecture has many components, making it difficult to customize and debug.
- Anchor-based detection requires K-means clustering to optimize anchors for new datasets.
- The model predates the adoption of increasingly popular anchor-free detection techniques.
- Training is complex and involves tuning many hyperparameters.
