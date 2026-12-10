---
title: "YOLOv10 — NMS-Free End-to-End Detection"
date: "2024-03-26"
category: "Object Detection"
tags: ["YOLOv10", "NMS-free", "Dual Assignment", "Object Detection", "Tsinghua"]
readTime: "9 min read"
excerpt: "YOLOv10 (2024, Tsinghua University) uses Dual Label Assignment to eliminate NMS from inference, substantially reducing latency while maintaining competitive accuracy."
featured: false
coverImage: "https://images.unsplash.com/photo-1701613138283-8ae971982fbd?w=1200&q=80"
---

## Overview

A research team at Tsinghua University released YOLOv10 in May 2024. YOLOv10 addresses the reliance on post-inference NMS (Non-Maximum Suppression), which adds substantial latency and complicates the deployment pipeline. To enable NMS-free detection, YOLOv10 introduces **Dual Label Assignment**.

## The Problem with NMS

NMS is a post-processing step that removes duplicate bounding boxes. It has several limitations.

1. **Higher inference latency.** NMS runs after the model produces its predictions, adding substantial processing time.
2. **Dependence on an IoU threshold.** The threshold must be tuned manually for each task.
3. **Difficulty with end-to-end optimization.** NMS is non-differentiable, so it cannot be trained jointly with the main network.

## Dual Label Assignment

YOLOv10 addresses these limitations with two parallel label assignment strategies during training.

### One-to-Many (O2M) Assignment

- Each ground-truth instance is assigned to **multiple anchors** during training.
- This provides richer gradients and helps the model converge faster.
- The O2M head is used only during training.

### One-to-One (O2O) Assignment

- Each ground-truth instance is assigned to **a single anchor**.
- This eliminates the need for NMS during inference.
- The O2O head is used during inference.

The two heads are trained jointly. The O2M head provides rich gradient signals to the backbone and neck, while the O2O head learns to produce predictions without duplicates.

## Network Architecture

### Backbone — Rank-Guided Block Design (RGD)

YOLOv10 uses an improved CSP-Darknet with **Rank-Guided Block Design**. RGD analyzes redundancy in each stage to adjust its depth automatically, avoiding over-allocation of resources to less important stages.

### Neck — Gold-YOLO Inspired

The neck integrates global information more effectively and fuses features across scales more efficiently than a conventional FPN+PAN.

### Efficient Modules

- **Spatial-Channel Decoupled Downsampling (SCDown)** separates spatial downsampling from channel transformation, reducing FLOPs without losing information.
- **Lightweight Classification Head** reduces the parameter count in the classification branch because classification is less complex than bounding-box regression.
- **Large Kernel Convolution** efficiently expands the receptive field, capturing broader context at low cost.

## YOLOv10 Variants

| Variant | Parameters (M) | FLOPs (G) | AP (%) | Latency (ms) |
|---|---|---|---|---|
| YOLOv10-N | 2.3 | 6.7 | 38.5 | 1.84 |
| YOLOv10-S | 7.2 | 21.6 | 46.3 | 2.49 |
| YOLOv10-M | 15.4 | 59.1 | 51.1 | 4.74 |
| YOLOv10-B | 19.1 | 92.0 | 52.7 | 5.74 |
| YOLOv10-L | 24.4 | 120.3 | 53.2 | 7.28 |
| YOLOv10-X | 29.5 | 160.4 | 54.4 | 10.70 |

All latency measurements were taken on a T4 GPU with TensorRT and without NMS. The benchmark uses COCO val2017.

## Advantages

- **Eliminating NMS** from the inference pipeline simplifies deployment.
- **Lower end-to-end latency** than models with comparable accuracy.
- **Dual assignment** provides rich gradients (O2M) and simplifies inference (O2O).
- **RGD** improves resource allocation compared with a fixed architecture.

## Limitations

- **O2O assignment is more complex** than conventional anchor-free assignment and requires a dual-head architecture during training.
- **The dual-head architecture** uses more memory and takes longer to train than a single-head YOLO model.
- **Limited task support.** YOLOv10 focuses on object detection and lacks the full segmentation and pose estimation support offered by YOLOv8/v11.
- Native support for NMS-free inference varies across deployment frameworks.
