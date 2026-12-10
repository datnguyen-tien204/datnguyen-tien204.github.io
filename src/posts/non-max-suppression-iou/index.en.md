---
title: "Non-Maximum Suppression and IoU — Filtering Object Detection Results"
date: "2023-11-13"
category: "Algorithms"
tags: ["NMS", "IoU", "Object Detection", "Post-processing"]
readTime: "6 min read"
excerpt: "NMS and IoU are fundamental to object detection. IoU measures the overlap between two bounding boxes, and NMS filters out duplicate predictions to retain the best results."
coverImage: "https://images.unsplash.com/photo-1597733336794-12d05021d510?w=1200&q=80"
featured: false
---

## The Non-Maximum Suppression Algorithm

Object detectors typically output many bounding boxes. Several of them may enclose the same object, creating redundant predictions when the goal is to produce a single box per object.

**Non-Maximum Suppression** removes redundant bounding boxes for the same object in an image.

The image below shows the output of a face detector before NMS.

![Overlapping bounding boxes before Non-Maximum Suppression](images/algo_p123_img1.png)

Before NMS, the detector returns multiple bounding boxes for 1 face. Applying NMS produces the result below.

![Detections after Non-Maximum Suppression](images/algo_p123_img2.png)

## Intersection Over Union

NMS relies on **IoU (Intersection over Union)**, a metric that measures the overlap between 2 bounding boxes.

Consider 2 boxes defined by their corner coordinates.

- **Box 1** has top-left coordinates $(x_1, y_1)$ and bottom-right coordinates $(x_2, y_2)$.
- **Box 2** has top-left coordinates $(x_3, y_3)$ and bottom-right coordinates $(x_4, y_4)$.

![Coordinates of the 2 boxes](images/algo_p124_img1.png)

IoU is the area of their intersection divided by the area of their union.

$$\text{IoU} = \frac{|A \cap B|}{|A \cup B|} = \frac{\text{area}_\text{intersection}}{\text{area}_\text{Box1} + \text{area}_\text{Box2} - \text{area}_\text{intersection}}$$

The individual box areas and the intersection area are given below.

$$\text{area}_\text{Box1} = (x_2 - x_1) \times (y_2 - y_1)$$

$$\text{area}_\text{Box2} = (x_4 - x_3) \times (y_4 - y_3)$$

$$\text{area}_\text{intersection} = \max\!\left(0,\, \min(x_2, x_4) - \max(x_1, x_3)\right) \times \max\!\left(0,\, \min(y_2, y_4) - \max(y_1, y_3)\right)$$

![IoU calculation as the intersection area divided by the union area](images/algo_p124_img2.png)

## How NMS Works and Where It Is Used

### How NMS Works

NMS proceeds in the following steps.

1. **Sort the predictions.** Rank all predicted boxes by confidence score in descending order.

2. **Select the highest-scoring box.** Keep it as the current best prediction.

3. **Measure overlap.** Compute how much each remaining box overlaps the current best prediction, typically using Intersection over Union (IoU).

4. **Suppress overlapping boxes.** Discard any box whose overlap with the current best prediction exceeds the threshold, since it likely corresponds to the same object.

5. **Repeat from step 2.** Continue with the remaining predictions until no boxes are left to process.

### Limitations of NMS

NMS is effective in practice and has several limitations.

- **Threshold sensitivity.** NMS requires a threshold that strongly affects the final predictions. A threshold set too high or too low can degrade detection performance.

- **Impact on speed.** On large-scale tasks, the computational cost of NMS can reduce overall throughput. This is a major reason YOLOv10 eliminates NMS to speed up inference and enable end-to-end detection.

- **Difficulty with complex scenes.** In crowds or scenes with many overlapping objects, NMS can struggle to distinguish adjacent instances.
