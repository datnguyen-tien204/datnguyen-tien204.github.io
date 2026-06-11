---
title: "YOLOv12-NAE: Designing Attention for Small Objects in UAV Imagery"
date: "2025-11-20"
category: Research
tags: ["Object Detection", "YOLO", "Computer Vision", "UAV"]
readTime: "8 min read"
featured: true
excerpt: "How we modified YOLOv12's attention mechanism to improve small object detection in disaster-scene UAV imagery — the design decisions, ablations, and what surprised us."
coverImage: "https://images.unsplash.com/photo-1579353977828-2a4eab540b9a?w=800&q=80"
---

# YOLOv12-NAE: Designing Attention for Small Objects in UAV Imagery

Small objects are hard. A car that fills 400 pixels in a ground-level photo shrinks to a 6×6 smudge when photographed from a drone at 100 meters altitude. Standard YOLO attention heads weren't designed for this — they spread receptive field budget across the whole feature map, wasting capacity on large, easy background regions.

This post is a behind-the-scenes look at how we designed **Narrow Attention Enhancement (NAE)** for YOLOv12, what we ablated, and the result that surprised us.

## The Problem with Wide Attention

YOLOv12's base attention operates globally across the spatial grid. For a 640×640 input, that's a 20×20 grid at the C3 level — 400 positions attending to each other. That's fine for large objects, but the signal from a 6-pixel bounding box gets diluted quickly.

> "Wide attention in high-resolution feature maps is expensive and noisy for small targets."

We found that the gradient signal from small-object ground truth boxes was consistently weaker than from large objects during training — which is expected, but the effect was stronger than we anticipated.

## Our Approach: Narrow Windows + Channel Squeeze

NAE does two things:

1. **Narrow window attention** — restrict attention to a W×W local window around each position instead of global attention. We tested W ∈ {3, 5, 7} and found W=5 optimal for the UAV-Disaster dataset.

2. **Channel squeeze-excitation** — before attention, apply a lightweight SE block to reweight feature channels toward those most activated by small-object textures.

The combined module adds ~0.4M parameters and roughly 1.2 GFLOPs — negligible cost.

## Ablation Results

| Config | mAP50 | mAP50-95 |
|--------|-------|----------|
| YOLOv12 baseline | 0.781 | 0.442 |
| + Narrow window (W=5) | 0.801 | 0.459 |
| + SE channel reweight | 0.814 | 0.468 |
| **NAE full** | **0.843** | **0.481** |

The surprise: narrow window alone gave a +2% improvement, but the channel squeeze-excitation added another +1.4% — more than we expected for such a lightweight addition.

## What Didn't Work

- **Deformable attention**: theoretically sound for small objects, but inference latency increased 3× — unacceptable for real-time UAV applications.
- **Dilated convolutions in attention**: increased false positives significantly on crowded scenes.
- **W=3 windows**: too restrictive — the model missed objects near window boundaries.

## Takeaways

If you're adapting YOLO for small-object detection:

1. Don't trust global attention to allocate capacity fairly — small objects will lose.
2. Channel reweighting is cheap and underrated.
3. Measure gradient norms per object size during training — it'll show you exactly where the model is struggling.

The code and pretrained weights are available at [val-utehy/YOLOv12-NAE](https://github.com/val-utehy/YOLOv12-NAE).
