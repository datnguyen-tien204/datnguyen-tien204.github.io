---
title: "YOLOv5 — Modernizing YOLO with PyTorch"
date: "2025-02-09"
category: "Object Detection"
tags: ["YOLO", "YOLOv5", "Ultralytics", "PyTorch", "C3 Module", "SPPF", "AutoAnchor"]
readTime: "8 min read"
excerpt: "Ultralytics' YOLOv5 brings YOLO to PyTorch, introduces the C3 module, SPPF, and AutoAnchor, and offers 5 variants from nano to extra-large with up to 55.8% AP."
coverImage: "https://images.unsplash.com/photo-1776009009239-8d350a29cce1?w=1200&q=80"
featured: false
---

## Overview

Glenn Jocher developed YOLOv5 at Ultralytics, which released it in 2020. Earlier versions used Darknet, a C/C++ framework. YOLOv5 runs entirely on PyTorch, making it easier to integrate with the Python ecosystem and the broader deep learning community.

YOLOv5 has no official research paper. It quickly became one of the most widely used object detectors thanks to its ease of use, fast training and inference, and comprehensive tooling from Ultralytics.

YOLOv5 offers 5 variants by model size:

| Model     | mAP val (50-95) | Speed (ms) | Params (M) | FLOPs (G) |
|-----------|-----------------|------------|------------|-----------|
| YOLOv5n   | 28.0            | 45         | 1.9        | 4.5       |
| YOLOv5s   | 37.4            | 98         | 7.2        | 16.5      |
| YOLOv5m   | 45.4            | 224        | 21.2       | 49.0      |
| YOLOv5l   | 49.0            | 430        | 46.5       | 109.1     |
| YOLOv5x   | 50.7            | 766        | 86.7       | 205.7     |
| YOLOv5x6  | 55.8            | 3136       | 140.7      | 839.2     |

## Architecture

YOLOv5 retains YOLOv4's three-part backbone, neck, and head architecture, with modules optimized for PyTorch.

### Backbone: CSPDarknet with the C3 Module

YOLOv5 replaces YOLOv4's CSP Bottleneck with the **C3 Module** (Cross Stage Partial with 3 Convolutions):

![Comparison of the C3 Module and CSPResBlock](images/yolo_p53_img1.png)

The C3 Module is structured as follows:

1. The input splits into two branches.
2. **Branch 1**: Passes through a 1×1 convolution followed by N Bottleneck blocks.
3. **Branch 2**: Passes directly through a 1×1 convolution on the skip path.
4. The two branches are concatenated and passed through a final 1×1 convolution.

$$\text{C3}(x) = \text{Conv}_{1\times1}\big(\text{Concat}[\text{Bottleneck}^N(\text{Conv}_{1\times1}(x_{1})),\ \text{Conv}_{1\times1}(x_{2})]\big)$$

Compared with the CSP Bottleneck:
- **Fewer convolutions**: C3 uses 3 convolutions, compared with 5 in a standard CSP Bottleneck.
- **Greater efficiency**: It uses fewer parameters while retaining comparable representational capacity.
- **Better PyTorch integration**: It takes advantage of PyTorch's internal optimizations.

### Neck: SPPF + PANet

#### SPPF (Spatial Pyramid Pooling - Fast)

YOLOv5 replaces YOLOv4's SPP with **SPPF**, a faster version of SPP:

![Comparison of SPP and SPPF](images/yolo_p54_img1.png)

- **SPP**: Applies 3 max-pooling operations in parallel with kernel sizes of 5×5, 9×9, and 13×13, then concatenates the outputs.
- **SPPF**: Applies 5×5 max pooling sequentially 3 times, then concatenates all intermediate outputs.

The two methods produce equivalent outputs. SPPF is nearly 2 times as fast because its sequential operations make better use of the memory cache.

#### PANet

Like YOLOv4, YOLOv5 uses PANet with concatenation in place of the original PANet's addition to combine feature maps.

## Data Augmentation

YOLOv5 uses an extensive augmentation pipeline:

### Mosaic Augmentation

Inherited from YOLOv4, Mosaic combines 4 images into a single training image:

![Mosaic Augmentation](images/yolo_p54_img2.png)

### Copy-Paste Augmentation

Objects are copied from one image and pasted into another at random:

![Copy-Paste Augmentation](images/yolo_p55_img1.png)

- Increases the frequency of rare objects in the training set.
- Creates new scenarios, such as partial object occlusion.
- Is particularly effective for instance segmentation.

### Random Affine

Random affine transformations include rotation, shearing, scaling, and translation:

![Random Affine Transformation](images/yolo_p55_img2.png)

Typical parameters:
- Rotation: ±degrees
- Translation: ±translate (fraction of image size)
- Scale: scale range
- Shear: ±shear degrees

### MixUp Augmentation

MixUp blends two images and their labels using a weight $\lambda$ sampled from a Beta distribution:

![MixUp Augmentation](images/yolo_p55_img3.png)

$$\tilde{x} = \lambda x_i + (1-\lambda) x_j$$
$$\tilde{y} = \lambda y_i + (1-\lambda) y_j$$

Here, $\lambda \sim \text{Beta}(\alpha, \alpha)$. YOLOv5 applies MixUp with low probability at the end of the augmentation pipeline.

## AutoAnchor

YOLOv5 introduces **AutoAnchor**, which automatically optimizes anchor boxes for a given dataset:

1. **Anchor fitness check**: Evaluates the default anchor boxes on the dataset by computing best possible recall (BPR), the fraction of ground-truth boxes that can be matched to at least one anchor.

2. **Automatic K-means rerun**: If BPR < 0.98, the system automatically runs K-means clustering (with k=9) on all bounding boxes in the dataset to find better-fitting anchors.

3. **Evolutionary optimization**: After K-means, a genetic algorithm fine-tunes the anchor sizes.

$$\text{BPR} = \frac{1}{N_{gt}} \sum_{i=1}^{N_{gt}} \mathbb{1}\left[\max_j \text{IoU}(b_i^{gt}, a_j) > \theta\right]$$

Here, $\theta = 0.5$ is the IoU threshold used to match an anchor to a ground-truth box.

## Training Features

### Auto Learning Rate Scheduling

YOLOv5 combines:
- **Warmup**: Linear warmup over the first 3 epochs.
- **Cosine LR**: Cosine annealing after warmup.

### Exponential Moving Average (EMA)

YOLOv5 maintains an EMA model throughout training:

$$\theta_{\text{EMA}} \leftarrow \alpha \cdot \theta_{\text{EMA}} + (1-\alpha) \cdot \theta_{\text{model}}$$

The EMA model often outperforms the final model because averaging across checkpoints reduces noise from training.

### Multi-scale Training

Training uses random image sizes in the range $[\text{imgsz} \times 0.5, \text{imgsz} \times 1.5]$, rounded to a multiple of 32.

## Loss Function

YOLOv5 uses:

- **Objectness Loss**: Binary Cross-Entropy with label smoothing.
- **Classification Loss**: Binary Cross-Entropy with label smoothing (multi-label, as in YOLOv3).
- **Box Loss**: CIoU Loss (inherited from YOLOv4).

$$\mathcal{L} = \lambda_{\text{box}} \mathcal{L}_{\text{CIoU}} + \lambda_{\text{obj}} \mathcal{L}_{\text{obj}} + \lambda_{\text{cls}} \mathcal{L}_{\text{cls}}$$

The default weights are $\lambda_{\text{box}} = 0.05$, $\lambda_{\text{obj}} = 1.0$, and $\lambda_{\text{cls}} = 0.5$.

## Export and Deployment

YOLOv5 supports export to several formats:

- **ONNX**: Compatible with many inference frameworks.
- **TensorRT**: Optimized for NVIDIA GPUs.
- **CoreML**: Deployment on Apple devices.
- **TFLite / TF.js**: Deployment on mobile devices and the web.
- **OpenVINO**: Optimized for Intel hardware.

## Strengths and Limitations

### Strengths

- The PyTorch implementation integrates easily with the modern Python ecosystem.
- The 5 variants, from nano to extra-large, cover a range of speed and accuracy requirements.
- AutoAnchor automatically optimizes anchors for new datasets, reducing setup effort.
- The augmentation pipeline (Mosaic, Copy-Paste, MixUp) substantially improves accuracy.
- Cross-platform export tools simplify production deployment.
- Ultralytics provides extensive documentation, and the model has a large community.

### Limitations

- The absence of an official research paper has been a point of contention in the research community.
- It uses anchor-based detection, with anchor-free detection introduced from YOLOv6 onward.
- Performance on very small objects still lags behind specialized methods.
- YOLOv5n and YOLOv5s are substantially less accurate than the larger variants.
