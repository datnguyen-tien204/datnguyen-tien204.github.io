---
title: "Anchor Assignment — From Anchor-Based Methods to OTA"
date: "2023-08-28"
category: "Algorithms"
tags: ["Anchor Assignment", "Anchor-free", "ATSS", "TAL", "OTA", "Label Assignment"]
readTime: "10 min read"
excerpt: "The evolution of label assignment in object detection, from anchor-based methods (Faster R-CNN) to anchor-free methods (FCOS), ATSS, TOOD/TAL, and Optimal Transport Assignment (OTA)."
coverImage: "https://images.unsplash.com/photo-1655993810480-c15dccf9b3a0?w=1200&q=80"
featured: false
---

## Label Assignment

Over the past 10 years, **Label Assignment (LA)** has become a crucial technique for improving object detection performance in both classification and bounding box regression.

An object detector performs 2 tasks, **object classification** and **object localization**. To draw a bounding box around an object, the model learns to adjust the positions and sizes of its initial box references, such as anchor boxes, anchor points, or other designated points, to match the ground truth. Adjusting too many candidate boxes can slow down the model and reduce the accuracy of its final boxes. Label assignment addresses this by identifying the candidates to refine as positives and treating the rest as negatives.

Label assignment methods fall into 2 categories, **anchor-based** methods that use anchor boxes and **anchor-free** methods that use anchor points.

## Evolution

The idea of label assignment appeared early in the development of object detection. Many trace it to around 2013–2014, when R-CNN appeared. Separating positive and negative samples based on region proposals is a typical example of label assignment.

## Anchor-based

![Anchor-based placement](images/algo_p136_img1.png)

In 2015, **Faster R-CNN** helped standardize and popularize label assignment in object detection, particularly through its use of anchor boxes. In anchor-based models such as Faster R-CNN, SSD, and RetinaNet, anchor boxes are predefined rectangles of different sizes.

During training, the model learns to shift and resize the anchors to match the ground truth and produce the final bounding boxes. Anchor boxes are characterized by **position** and **size**. Their positions are usually the centers of grid cells, and their sizes are determined by aspect ratio and scale.

For example, in a dataset containing many people, an anchor box might use an aspect ratio of 1:2. The first version of YOLO (YOLOv1) also uses a form of label assignment that divides the image into grid cells to predict object centers. When more than one object falls in the same cell, recall suffers. YOLOv2 substantially alleviates this limitation with anchor boxes.

## Anchor-free

![Anchor-free placement](images/algo_p136_img2.png)

Starting with **CornerNet** in 2018, followed by **CenterNet (2019)** and especially **FCOS (2019)**, anchor-free methods attracted considerable attention. These label assignment methods operate without predefined anchor boxes. They fall into two main groups.

- **Keypoint-based methods.** These models detect predefined or learned keypoints and construct bounding boxes from them. CornerNet uses two points (top-left and bottom-right), ExtremeNet detects four extreme points, and RepPoints identifies a set of points representing the object's shape and size.

- **Center-based methods.** Like anchor-based methods, these models select positive and negative samples for box refinement. They use an **anchor point** to predict the distances from that point to the 4 sides of the bounding box, reducing the number of size-related hyperparameters. (YOLOv1 can also be regarded as an anchor-free model.)

## RetinaNet and FCOS

![Performance comparison of RetinaNet and FCOS with an FPN architecture](images/algo_p137_img1.png)

From 2017–2019, **RetinaNet** and **FCOS** were two representative approaches to label assignment.

- **RetinaNet** addresses the imbalance between positive and negative anchor boxes with **Focal Loss** and uses 9 anchor box types with an IoU threshold of 0.5.
- **FCOS** selects positive samples by applying regression-range constraints to candidate points at different strides. It also combines classification with **Centerness** to improve bounding box regression.

Both models rely on fixed rules, such as anchor box sizes or regression ranges $(m_i)$, which makes them difficult to tune across tasks.

## ATSS

![Several methods for computing anchors](images/algo_p138_img1.png)

Work from 2019–2021 focused on easing the hyperparameter tuning difficulties of RetinaNet and FCOS. **ATSS (Adaptive Training Sample Selection)** combines strengths from both. For each ground-truth object, ATSS identifies candidate positives, as FCOS does, and selects the $k$ anchor boxes whose centers are closest to the ground truth at each stride. It sets the IoU threshold to the **mean plus one standard deviation** of the candidate IoU distribution.

ATSS thus replaces the hard-to-tune IoU threshold with a more manageable parameter ($k$) and uses the distance to the ground-truth center. Other methods that follow this general approach include PAA (Point-based Anchor Assignment) and OTA.

## Task-aligned One-stage Object Detection (TOOD)

A more recent direction in label assignment is to let the model **learn how to assign labels**, as in TOOD (Task-aligned One-stage Object Detection). TOOD observes that optimizing classification and localization separately can produce inconsistent anchor choices depending on the object's characteristics. This applies to both anchor points in anchor-free detectors and anchor boxes in anchor-based detectors.

![IoU comparison between ATSS and TOOD](images/algo_p138_img2.png)

TOOD introduces a **Task-aligned head (T-head)** and **Task Alignment Learning (TAL)** to optimize classification and localization jointly. TOOD computes the following score.

$$t = s^\alpha \times u^\beta$$

Here, $s$ and $u$ are the prediction matrices for the classification and bounding box branches, respectively, and $\alpha$ and $\beta$ are hyperparameters controlling each branch's influence.

For each ground-truth object, TOOD treats the $m$ anchors with the highest $t$ scores as positives and the remaining anchors as negatives. This strategy favors anchors that yield accurate classification scores and box locations.

## OTA — Optimal Transport Assignment

![Label assignment strategies in RetinaNet and FCOS](images/algo_p139_img1.png)

**OTA (Optimal Transport Assignment)** addresses label assignment for CNN-based detectors such as YOLO, RetinaNet, FCOS, and CenterNet. These detectors predict class labels and regress offsets for a predefined set of anchors. Training requires specifying classification (cls) and regression (reg) targets for each anchor, a process called **label assignment in object detection**.

Different detectors use different strategies to match each anchor to a ground-truth (gt) object or to the background.

- **RetinaNet** uses IoU to divide anchor boxes from different pyramid levels into positives and negatives. It first assigns the best anchor box for each object, then labels anchor boxes with IoU $> \theta_p$ as positive and those with IoU $< \theta_n$ as negative. The remaining anchors are ignored during training.
- **FCOS** assigns anchor points using spatial and scale constraints. It first selects positive candidates from the anchor points inside the gt box, then uses the scale range for each pyramid level to select the final positives.

### The Ambiguous Anchor Problem

![Ambiguous anchor points in object detection](images/algo_p140_img1.png)

These methods consider each gt object independently, so they miss global context. This causes difficulties with **ambiguous anchors**, which can qualify as positives for multiple gt objects at once. Arbitrarily assigning an ambiguous anchor to a gt object or to the background can cause problems during training and inference.

A stronger label assignment strategy seeks a **global optimum**, finding reliable assignments for all gt objects in the image jointly.

### The Optimal Transport Problem

The authors formulate label assignment as an **Optimal Transport (OT)** problem, a special case of linear programming (LP) in optimization theory.

Suppose there are $m$ suppliers and $n$ consumers in a given area. The $i$th supplier has $s_i$ units of goods, and the $j$th consumer needs $d_j$ units. The cost of transporting one unit from supplier $i$ to consumer $j$ is denoted by $c_{ij}$. The goal of OT is to find a transport plan

$$\pi^* = \{\pi_{i,j} \mid i = 1, 2, \ldots, m;\; j = 1, 2, \ldots, n\}$$

that delivers all goods from the suppliers to the consumers at minimum total transport cost,

$$\min_{\pi} \sum_{i=1}^{m} \sum_{j=1}^{n} c_{ij} \pi_{ij}$$

subject to the following constraints.

$$\sum_{j=1}^{n} \pi_{ij} = s_i, \quad \forall i = 1, \ldots, m$$

$$\sum_{i=1}^{m} \pi_{ij} = d_j, \quad \forall j = 1, \ldots, n$$

$$\pi_{ij} \geq 0$$

This linear programming problem can be solved in polynomial time. OTA uses the fast **Sinkhorn-Knopp** iterative method to solve it.

### OT for Label Assignment

Suppose there are $m$ ground-truth targets and $n$ anchors for an input image $I$. Each gt acts as a supplier of $k$ positive labels ($s_i = k$), and each anchor acts as a consumer that needs one label ($d_j = 1$). The cost $c_{fg}$ of transporting one positive label from $\text{gt}_i$ to anchor $a_j$ is a weighted sum of the classification (cls) and regression (reg) losses.

$$c_{fg}(\text{gt}_i, a_j) = \lambda_\text{cls} \mathcal{L}_\text{cls}(\text{gt}_i, a_j) + \lambda_\text{reg} \mathcal{L}_\text{reg}(\text{gt}_i, a_j)$$

Many anchors are treated as negatives during training. The authors introduce the **background** as an additional supplier that provides only negative labels. The background can supply $n - m \times k$ negative labels. The cost of transporting one negative label from the background to anchor $a_j$ is

$$c_{bg}(a_j) = \mathcal{L}_\text{cls}(\emptyset, a_j)$$

where $\emptyset$ denotes the background class.

The supply vector $s$ is updated accordingly.

$$s = \left\{\underbrace{k, k, \ldots, k}_{m \text{ gt}},\; n - m \times k\right\}$$

Given the cost matrix, the supply vector $s$, and the demand vector $d$, the optimal transport plan $\pi^*$ can be obtained by solving the OT problem with **Sinkhorn-Knopp** iteration. OTA increases total training time by less than **20%** and adds no cost at test time.

## Timeline of Label Assignment Methods

| Year | Method | Key Features |
|---|---|---|
| 2015 | Faster R-CNN | Anchor-based, fixed IoU threshold |
| 2017 | RetinaNet | Focal Loss, 9 anchor types |
| 2019 | FCOS | Anchor-free, center-based |
| 2019 | CornerNet, CenterNet | Anchor-free, keypoint-based |
| 2019–2021 | ATSS | Adaptive threshold, combines both approaches |
| 2021 | TOOD/TAL | Task-aligned, learns label assignment |
| 2021 | OTA | Optimal Transport, global optimization |
