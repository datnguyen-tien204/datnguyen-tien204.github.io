---
title: "YOLOv9 — GELAN and Programmable Gradient Information"
date: "2025-05-16"
category: "Object Detection"
tags: ["YOLOv9", "GELAN", "PGI", "RepConvN", "Information Bottleneck", "Object Detection"]
readTime: "11 min read"
excerpt: "YOLOv9 (2024) addresses information loss across deep network layers with PGI (Programmable Gradient Information) and GELAN (Generalized ELAN), achieving higher AP with fewer parameters."
coverImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&q=80"
featured: false
---

## YOLOv9 Overview

The authors of YOLOv4, YOLOR, and YOLOv7 officially presented YOLOv9 at ECCV 2024. At release, it outperformed all existing object detectors in speed and accuracy across the range from 5 FPS to 160 FPS, preserving the YOLO family's defining ability to detect objects in real time.

Following YOLOv4 and YOLOv7, YOLOv9 trains exclusively on MS COCO using a backbone initialized from scratch.

YOLOv9 introduces three main improvements:

1. **The new GELAN (Generalized-ELAN) backbone** jointly optimizes parameter count, computational complexity, accuracy, and inference speed.
2. **The PGI (Programmable Gradient Information) strategy** uses auxiliary reversible branches to produce reliable gradients during training.
3. **An advanced bag-of-freebies** improves accuracy while preserving deployment performance.

![YOLOv9 network architecture](images/yolo_p107_img1.png)

## Background Concepts

### Information Bottleneck (IB)

The information bottleneck helps explain how YOLOv9 handles information loss.

The 1×1 bottleneck in CSPBlock reduces a layer's channel dimension, or depth, while retaining most of the information. This raises two questions:

- How does a 1×1 convolution preserve information?
- What would happen if a 3×3 convolution were used for the reduction in place of a 1×1 convolution?

The following inequality describes how information decreases as it passes through neural network layers:

$$I(X, X) \geq I(X, f_\theta(X)) \geq I(X, g_\phi(f_\theta(X)))$$

The terms are:

- $I$: A function that measures similarity between two sources of information.
- $f, g$: Transformation functions representing neural network layers.
- $\theta$: Parameters of $f$.
- $\phi$: Parameters of $g$.

![A 3×3 convolution loses more information than a 1×1 convolution](images/yolo_p108_img1.png)

The "$\geq$" sign indicates that a layer may lose some information as it processes its input. As the number of layers grows, so does the potential for information loss. The deeper the network, the greater the risk of losing the original information.

In a convolutional neural network, the output size of a convolutional layer is given by:

$$\text{Output\_size} = \frac{\text{Input\_size} - \text{Kernel\_size} + 2 \times \text{Padding}}{\text{Stride}} + 1$$

Suppose the input has dimensions 16×16×100. Applying a 3×3×100 bottleneck with padding 0 and stride 1 gives:

$$\frac{16 - 3 + 2 \times 0}{1} + 1 = 14$$

This gives an output size of 14×14×100. With a 1×1×100 bottleneck, the calculation is:

$$\frac{16 - 1 + 2 \times 0}{1} + 1 = 16$$

The output retains its original size of 16×16×100. The 3×3 bottleneck reduces the spatial dimensions, causing more information loss than the 1×1 bottleneck.

### Invertible Functions

An invertible function allows the original data to be recovered after a transformation. A function $r$ is invertible if it has an inverse $v$:

$$X = v_\zeta(r_\psi(X))$$

Here, $r_\psi$ is a transformation parameterized by $\psi$, and $v_\zeta$ is the inverse of $r_\psi$, parameterized by $\zeta$.

At the architectural level, models such as **PreAct ResNet** are treated as reversible transformations because their design preserves the original input information as it propagates through the layers. In PreAct ResNet, residual connections add a layer's input directly to the result of its transformation before activation.

## Network Architecture

### Building Blocks in YOLOv9

**Convolutional Layer**

The convolutional block uses Conv2d to extract features, BatchNorm2D to normalize activations, and the nonlinear SiLU activation to increase the model's representational capacity.

![Structure of the YOLOv9 convolutional block](images/yolo_p110_img1.png)

The SiLU function is defined as:

$$\text{SiLU}(x) = x \cdot \sigma(x) = x \cdot \frac{1}{1 + e^{-x}}$$

The derivative of SiLU follows from the product rule:

$$\frac{d}{dx}\text{SiLU}(x) = \sigma(x) + x \cdot \sigma(x) \cdot (1 - \sigma(x))$$

The derivative of SiLU is always positive, allowing gradients to propagate during backpropagation without the vanishing gradient problem encountered with ReLU.

![Structure of the convolutional block with SiLU activation](images/yolo_p111_img1.png)

![Comparison of SiLU and ReLU](images/yolo_p111_img2.png)

**Comparison with ReLU**

ReLU is defined as:

$$\text{ReLU}(x) = \max(0, x)$$

Its derivative is:

$$\frac{d}{dx}\text{ReLU}(x) = \begin{cases} 1, & x > 0 \\ 0, & x < 0 \end{cases}$$

A major drawback of ReLU is that its gradient is 0 for $x < 0$. This can lead to dead ReLUs, where neurons cannot update their weights because the gradient is 0. SiLU is smooth across $x = 0$, helping preserve gradient flow across the input range.

**ADown**

ADown downsamples image inputs through a series of transformations. It takes an input with $c_1$ channels and reduces the channel count to $c_2$. ADown has two branches that operate on different parts of the input.

![ADown layer structure](images/yolo_p112_img1.png)

The first branch ($x_1$) reduces spatial resolution using a 2D convolution with a 3×3 kernel, stride 2, and padding 1. The second branch ($x_2$) downsamples using max pooling (max_pool2d) with a 3×3 kernel and stride 2, then applies a 1×1 convolution to adjust the output channel count. Finally, torch.cat concatenates the two branches.

**RepConvN (Re-param Convolution)**

RepConvN is a reparameterizable convolutional layer that learns features with a complex structure during training and can be converted to a simpler structure for inference.

![RepConvN block structure](images/yolo_p113_img1.png)

During training, the block uses two parallel convolutional branches with 3×3 and 1×1 kernels, along with a shortcut that uses batch normalization. After training, fuse_convs merges the branches and batch normalization into a single convolutional layer.

**RepNBottleneck**

RepNBottleneck combines a bottleneck architecture with reparameterization to improve learning and inference. Its shortcut preserves information across layers and reduces information loss in deep networks.

![RepNBottleneck block structure](images/yolo_p113_img2.png)

**RepNCSP (Re-param Cross Stage Partial)**

In RepNCSP, the input with $c_1$ channels is split into two branches by convolutional layers ($cv_1$ and $cv_2$) with 1×1 kernels, each with $c\_$ hidden channels. A sequence of bottlenecks processes the output of $cv_1$. Finally, the outputs of the $cv_1$ and $cv_2$ branches are combined and passed through a final convolutional layer ($cv_3$), which produces $c_2$ output channels.

### Backbone — GELAN

Like its predecessors, YOLOv9 uses a backbone to extract information from the input image. YOLOv9 builds on the ELAN and E-ELAN designs from YOLOv7 to create a new backbone called **Generalized-ELAN (GELAN)**.

GELAN applies the CSP design more extensively to the earlier ELAN module.

![Overview of the GELAN architecture](images/yolo_p114_img1.png)

![Comparison of GELAN with other backbones](images/yolo_p114_img2.png)

GELAN draws on ideas from CSPNet and ELAN:

- **CSPNet (Cross Stage Partial Network)** divides network training into separate stages and uses partial residual connections between them. This improves gradient propagation, reduces gradient loss as the network grows deeper, and lowers computational cost.
- **ELAN (Efficient Layer Aggregation Network)** integrates information from multiple layers and optimizes gradient propagation throughout the network. This preserves important features from shallow layers as the network grows deeper.

GELAN combines the benefits of both designs. CSPNet improves gradient propagation across stages, and ELAN improves information integration across layers.

In more detail, a GELAN module contains multiple RepNCSP layers, typically 4:

![RepNCSPELAN4 block structure in GELAN](images/yolo_p115_img1.png)

![Comparison of GELAN with other backbones](images/yolo_p116_img1.png)

### Neck

The backbone sends features from different levels to the neck for fusion and further processing, or to the auxiliary branch to support prediction.

![YOLOv9 neck architecture](images/yolo_p116_img2.png)

RepNCSP and CBL blocks then process the features and preserve more of their information. An SPPF (Spatial Pyramid Pooling Fast) module adds multi-scale information.

**Spatial Pyramid Pooling**

In object detection, Spatial Pyramid Pooling (SPP) converts a variable-size feature map into a fixed-length feature vector. It divides the map into subregions at multiple scales (e.g., 1×1, 2×2, 4×4, ...) and applies pooling to each region. This lets the model process images of different native sizes without resizing them.

![YOLOv9 Spatial Pyramid Pooling structure](images/yolo_p117_img1.png)

**SPPELAN**

To improve multi-scale feature aggregation, YOLOv9 introduces a new architecture that combines SPP with YOLOv7's ELAN.

![YOLOv9 SPPELAN structure](images/yolo_p117_img2.png)

The SPPELAN layer takes three parameters: $c_1$ (input channels), $c_2$ (output channels), and $c_3$ (intermediate channels). A 1×1 convolution ($cv_1$) reduces the input channel count to $c_3$. Three pooling layers (SP), each using 5×5 max pooling, follow. A final 1×1 convolution ($cv_5$) combines all the features.

**Path Aggregation Network**

Like earlier YOLO versions, YOLOv9 uses PAN to extract features at multiple scales.

![YOLOv9 PAN structure](images/yolo_p118_img1.png)

## Auxiliary — Programmable Gradient Information (PGI)

YOLOv7 introduced the Auxiliary Head to help extract important information during training. The model omits the Auxiliary Head at inference to speed up prediction.

YOLOv9 introduces an **auxiliary reversible branch** to produce reliable gradients for updating network parameters. The goal is to obtain reliable gradients by using a reversible architecture.

![YOLOv9 Auxiliary Head with the auxiliary reversible branch](images/yolo_p119_img1.png)

When the information bottleneck causes deep features in the main branch to lose important information, the auxiliary reversible branch supplies a reliable gradient signal. This signal guides the network to learn parameters that extract accurate, relevant information.

The paper's approach uses auxiliary supervision to generate useful gradients that update the representation of the original input, allowing the main branch to operate without retaining all of the original information. The design also works with shallow networks. Removing the auxiliary reversible branch at inference preserves the original network's inference efficiency.

## Composite Backbone

A Composite Backbone combines multiple backbones to exploit their individual strengths in feature extraction. It combines layers or branches from several networks in place of relying on a single backbone such as ResNet or CSPNet.

![Composite Backbone block](images/yolo_p120_img1.png)

The Composite Backbone design gives rise to **CBLinear** and **CBFuse**:

- **CBLinear:** Splits a layer's output channels into multiple branches. It convolves the input and splits the output using the channel counts specified by $c_{2s}$ for each branch.

![Composite Backbone Linear block](images/yolo_p120_img2.png)

- **CBFuse:** Fuses outputs from multiple layers. It interpolates the earlier layer outputs to the spatial size of the final layer, then sums all the outputs.

![Composite Backbone Fuse block](images/yolo_p121_img1.png)

## Head

Like other versions, YOLOv9 uses YOLOR for its head, incorporating Implicit Knowledge as described in the YOLOR section.

## YOLOv9 Variants

| Model | Test Size | APval | AP50val | AP75val | Params. | FLOPs |
|-------|-----------|-------|---------|---------|---------|-------|
| YOLOv9-T | 640 | 38.3% | 53.1% | 41.3% | 2.0M | 7.7G |
| YOLOv9-S | 640 | 46.8% | 63.4% | 50.7% | 7.1M | 26.4G |
| YOLOv9-M | 640 | 51.4% | 68.1% | 56.1% | 20.0M | 76.3G |
| YOLOv9-C | 640 | 53.0% | 70.2% | 57.8% | 25.3M | 102.1G |
| YOLOv9-E | 640 | 55.6% | 72.8% | 60.6% | 57.3M | 189.0G |

**YOLOv9-T** is the lightest variant and targets resource-constrained devices. **YOLOv9-S** balances efficiency and accuracy. **YOLOv9-M** targets applications that require higher accuracy. **YOLOv9-C** provides stronger performance with high object detection accuracy. **YOLOv9-E** is the most powerful variant, designed for applications with exceptionally high accuracy requirements.

## Strengths and Limitations

### Strengths

- **Addresses the Information Bottleneck:** PGI supplies reliable gradients through the auxiliary reversible branch, enabling deeper layers to learn more effectively without losing information.
- **GELAN combines the strengths of CSPNet and ELAN:** It optimizes both gradient propagation (CSPNet) and cross-layer information integration (ELAN).
- **RepConvN** uses a complex structure during training and fuses it into a simpler structure for inference, avoiding additional inference cost.
- **State-of-the-art performance** at release with far fewer parameters than comparable detectors.
- **Composite Backbone** can flexibly combine features from multiple sources.

### Limitations

- **PGI complexity:** Designing and tuning the auxiliary reversible branch requires a strong understanding of information theory and reversible network architectures.
- **Longer training** because gradient computation covers both the main and auxiliary reversible branches.
- **Lack of official support from major frameworks:** YOLOv9 has a smaller tooling ecosystem than Ultralytics' YOLOv8.
- Removing the Auxiliary Head for inference requires a separate processing step, making deployment more complex than for conventional single-head models.
