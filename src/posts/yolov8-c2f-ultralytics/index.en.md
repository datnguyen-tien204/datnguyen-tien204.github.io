---
title: "YOLOv8 — The C2f Module and Ultralytics' Anchor-Free Design"
date: "2025-04-08"
category: "Object Detection"
tags: ["YOLOv8", "C2f", "SPPF", "Anchor-free", "Ultralytics", "Object Detection"]
readTime: "10 min read"
excerpt: "Ultralytics' YOLOv8 (2023) builds on YOLOv5 with C2f in place of C3, an anchor-free head, and SPPF. It supports detection, segmentation, pose estimation, and classification in a single computer vision framework."
coverImage: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=1200&q=80"
featured: false
---

## YOLOv8 Overview

YOLOv8 was released on January 10, 2023. The absence of an accompanying paper makes it difficult to study the model in depth. YOLOv8 builds on YOLOv5, retaining strengths of earlier YOLO models and addressing some of their limitations.

## Network Architecture

Like earlier YOLO networks, YOLOv8 consists of 3 parts: a backbone, a neck, and a head.

![YOLOv8 architecture](images/yolo_p96_img1.png)

## Building Blocks in YOLOv8

### Convolutional Block (Conv Block)

The basic building block consists of a Conv2d layer, a BatchNorm2d layer, and a SiLU activation function.

![Structure of the convolutional block in YOLOv8](images/yolo_p97_img1.png)

**Conv2d Layer**

Convolution is a mathematical operation that slides a small matrix, called a kernel or filter, over the input. At each position, it multiplies corresponding elements and sums the products to produce a feature map. The "2D" in Conv2D indicates that the operation is applied along two spatial dimensions, typically height and width.

The main parameters are:
- **k:** Number of filters or kernels. This determines the output depth. Each filter detects different features in the input.
- **s:** Stride, the step size with which the filter moves over the input. A larger stride reduces the spatial dimensions of the output.
- **p:** Padding. Adding a border of 0 values around the input helps preserve spatial information.
- **c:** Number of input channels. For example, an RGB image has $c = 3$.

**BatchNorm2d Layer**

Batch Normalization improves training stability and accelerates convergence in deep neural networks. It keeps values passing through the network from becoming too large or too small, helping prevent training problems.

**SiLU Activation Function**

SiLU (Sigmoid Linear Unit), also called Swish, is an activation function used in neural networks. It is defined as:

$$\text{SiLU}(x) = x \cdot \sigma(x)$$

Here, $\sigma(x)$ is the sigmoid function:

$$\sigma(x) = \frac{1}{1 + e^{-x}}$$

SiLU provides smooth gradients, which are beneficial when training neural networks. Smooth gradients help avoid problems such as vanishing gradients, which can hinder learning in deep networks.

### BottleNeck Block

The bottleneck block includes a Conv Block with an optional shortcut connection. When shortcut=true, the bottleneck uses the shortcut. Otherwise, the input passes through two consecutive Conv Blocks.

**Shortcut Connection**

A shortcut connection, also called a skip connection or residual connection, bypasses one or more layers in the network. It provides a more direct path for gradients during training, mitigating the vanishing gradient problem.

![Left: A shortcut connection improves information fusion. Right: Removing the shortcut speeds up inference](images/yolo_p98_img1.png)

![Structure of the BottleNeck block](images/yolo_p98_img2.png)

**Vanishing Gradient Problem**

The vanishing gradient problem occurs when training deep neural networks. Gradients of the loss with respect to the network's parameters (weights) can become extremely small as they backpropagate from the output toward the input. Shortcut connections are an important way to mitigate this problem.

### C2f Block

C2f begins with a convolutional block and splits its output feature map. One part goes through the Bottleneck blocks, while the other goes directly to the Concat block. The model's `depth_multiple` parameter determines how many Bottleneck blocks C2f uses. The bottleneck output and the split feature map are concatenated and passed through a final convolutional block.

![Structure of the C2f block in YOLOv8](images/yolo_p99_img1.png)

### Spatial Pyramid Pooling Fast (SPPF) Block

SPPF consists of a convolutional block followed by three MaxPool2d layers. The feature maps produced by the MaxPool2d layers are concatenated at the end and passed through a convolutional block.

**Basic Idea of Spatial Pyramid Pooling**

Spatial Pyramid Pooling divides the input image into a grid and pools features independently within each cell, allowing the network to handle images of different sizes efficiently. Pooling at different levels of granularity captures multi-scale information, helping neural networks process images at different resolutions.

![Structure of the SPPF block](images/yolo_p100_img1.png)

**SPP-Fast**

SPP offers several benefits, but it can be computationally expensive. SPP-Fast addresses this with a simpler pooling scheme. A single fixed-size pooling kernel replaces the different kernel sizes across pooling levels, reducing the number of operations required.

**MaxPool2d Layer**

Pooling layers reduce the spatial dimensions of the input volume. Max pooling retains the largest value in each region of the input tensor and discards the other values.

### Detect Block

The Detect block detects objects. YOLOv8 uses an anchor-free design that predicts an object's center directly in place of predicting an offset from a predefined anchor box, as earlier YOLO versions did. Anchor-free detection reduces the number of box predictions, speeding up computationally intensive post-processing.

![The Detect block classifies objects and computes the loss before returning its output](images/yolo_p100_img2.png)

The Detect block contains two branches. The first predicts bounding boxes, and the second predicts classes. Each branch contains two convolutional blocks followed by a single Conv2d layer.

## Backbone

At a high level, the YOLOv8 backbone builds on EfficientNet, using a scaling strategy that balances network width, depth, and resolution.

YOLOv8 uses EfficientNet-B4 as its backbone. It is a scaled-up version of EfficientNet-B0 with 71 layers and around 19 million parameters. The choice of EfficientNet-B4 reflects its balance between speed and accuracy.

Input images are standardized to 512×512 pixels before entering the backbone. Different backbone layers produce 5 feature maps of different resolutions and sizes, denoted P3, P4, P5, P6, and P7.

YOLOv8 also uses a variant of the CSPDarknet backbone, which integrates CSP (Cross Stage Partial) into the Darknet architecture. The backbone stacks multiple C2f and Conv blocks.

![Structure of the YOLOv8 backbone](images/yolo_p101_img1.png)

## Neck

The neck uses a Path Aggregation Network (PANet) to improve feature fusion across layers. PANet extends the Feature Pyramid Network (FPN) design with bottom-up paths alongside its top-down paths. The bottom-up paths extract features, and the top-down paths propagate semantic information.

The YOLOv8 neck consists of a sequence of C2f and Upsample blocks and includes 1 SPPF block for feature aggregation.

![Structure of the YOLOv8 neck](images/yolo_p102_img1.png)

## Head

YOLOv8 replaces the anchor boxes used in traditional YOLO models with an **Anchor-Free Detection Head**, simplifying the architecture and reducing computational cost to speed up inference. The anchor-free approach also improves detection accuracy for small, densely packed objects.

The YOLOv8 detection head is based on NAS-FPN, a method that automatically generates a feature pyramid network to optimize the architecture. The YOLOv8 head takes features from the neck at 3 output resolutions: $80 \times 80$, $40 \times 40$, and $20 \times 20$.

## New Improvements

### Post-Processing Improvements

- **Improved NMS (Non-Maximum Suppression):** YOLOv8 uses a new NMS method that reduces false positives and improves detection accuracy.
- **Mixed Precision Training:** YOLOv8 combines 16-bit and 32-bit operations during training, speeding up training and reducing memory use while preserving accuracy.
- **EMA (Exponential Moving Average):** Automatically tunes model hyperparameters to optimize performance.

### New Loss Function

YOLOv8 uses **Focal Loss**, which reduces the influence of easy examples during training. Focal Loss uses a modulating factor to reduce the contribution of examples that are easy to classify and a scaling factor to control the model's sensitivity to hard examples. This loss helps improve model accuracy on imbalanced datasets.

### New Data Augmentation Method

YOLOv8 uses **Mixup** to combine two images and their labels into a new image. This increases dataset diversity and improves model generalization and robustness.

## YOLOv8 Variants

| Model | Size (pixels) | mAP .5 | Speed CPU ONNX (ms) | Speed A100 GPU TensorRT (ms) | Params (M) | FLOPs (B) |
|-------|--------------|--------|---------------------|------------------------------|------------|-----------|
| YOLOv8-n | 640 | 37.3 | 80.4 | 0.99 | 3.2 | 8.7 |
| YOLOv8-s | 640 | 44.9 | 128.4 | 1.20 | 11.2 | 28.6 |
| YOLOv8-m | 640 | 50.2 | 234.7 | 1.83 | 25.9 | 78.9 |
| YOLOv8-l | 640 | 52.9 | 375.2 | 2.39 | 43.7 | 165.2 |
| YOLOv8-x | 640 | 53.9 | 479.1 | 3.53 | 68.2 | 257.8 |

**YOLOv8-n** is the most compact variant, designed for resource-constrained devices such as IoT devices or embedded systems. **YOLOv8-s** balances efficiency and accuracy. **YOLOv8-m** targets applications that require higher accuracy. **YOLOv8-l** is a more capable variant for complex real-world tasks. **YOLOv8-x** is the most powerful variant in the YOLOv8 family and suits applications that require very high accuracy.

## Strengths and Limitations

### Strengths

- **All-in-one framework:** YOLOv8 supports detection, segmentation, pose estimation, and classification in a single framework.
- The **anchor-free head** reduces complexity and improves generalization compared with earlier versions.
- The **C2f block** improves on YOLOv5's C3 block by extracting better features with a comparable parameter count.
- **Mixed precision training** and **EMA** speed up training and improve stability.
- The Ultralytics ecosystem provides an accessible API and export to multiple formats (ONNX, TensorRT, CoreML, etc.).

### Limitations

- **No official paper:** Limited technical documentation makes it difficult to understand the design in depth.
- **Dependence on the Ultralytics ecosystem:** Extensive customization requires familiarity with the Ultralytics framework.
- For tasks with the strictest accuracy requirements, YOLOv8-x may fall short of specialized two-stage detectors.
- Larger variants (YOLOv8-l, YOLOv8-x) take longer to train when using complex augmentation techniques.
