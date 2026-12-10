---
title: "DAMO-YOLO — MAE-NAS Backbone and RepGFPN"
date: "2023-08-31"
category: "Object Detection"
tags: ["DAMO-YOLO", "MAE-NAS", "RepGFPN", "ZeroHead", "Knowledge Distillation", "Object Detection"]
readTime: "9 min read"
excerpt: "DAMO-YOLO (Alibaba DAMO Academy) combines an automatically designed MAE-NAS backbone, an efficient RepGFPN neck, ZeroHead, and advanced knowledge distillation to outperform similarly sized state-of-the-art models."
coverImage: "https://images.unsplash.com/photo-1545987796-200677ee1011?w=1200&q=80"
featured: false
---

## Overview

Alibaba Group released DAMO-YOLO on arXiv in 2022-11. Drawing on existing techniques, DAMO-YOLO balances detection speed and accuracy and outperforms other YOLO methods of its time. It achieves state-of-the-art results while maintaining fast inference.

DAMO-YOLO builds on the YOLO framework and substantially revises the detector architecture. Its main changes include the following.

- A new detection backbone found through neural architecture search.
- A deeper neck.
- A simplified detection head.
- Distillation to improve performance further.

![DAMO-YOLO improves substantially on the latency and accuracy of contemporary state-of-the-art models](images/yolo_p87_img1.png)

DAMO-YOLO also provides effective training strategies and deployment tools to help solve practical problems in industrial applications quickly.

## Model Architecture

### Backbone — NAS Backbone (MAE-NAS)

The backbone architecture plays an important role in object detection. Earlier YOLO models mainly used DarkNet, while YOLOv6 and YOLOv7 began exploring other manually designed backbones. Advances in NAS (Neural Architecture Search) have shown that architectures found through NAS can perform well on detection tasks.

DAMO-YOLO uses Alibaba's **MAE-NAS** to search for a suitable backbone architecture.

**MAE-NAS** is a training-free NAS method based on information theory that uses entropy to evaluate networks at initialization. Conventional NAS methods require training and repeated evaluation. MAE-NAS searches through many architectures quickly, reducing costs and improving the chances of finding an optimal design.

The main features of MAE-NAS are as follows.

- It uses K1K3 as the basic search module.
- It uses GPU inference latency directly as the search budget in place of FLOPs.
- It incorporates spatial pyramid pooling and focus modules into the final backbone.

![Comparison of CSP-Darknet and MAE-NAS backbones across model sizes](images/yolo_p88_img1.png)

### Neck — RepGFPN

In an FPN (Feature Pyramid Network), multi-scale feature fusion aggregates outputs from different stages of the backbone. A conventional FPN integrates these features through a top-down path. PAFPN addresses the limitations of one-way information flow by adding a bottom-up fusion path.

In GiraffeDet (ICLR 2022), the researchers proposed a Light-Backbone Heavy-Neck architecture and achieved state-of-the-art performance with a **GFPN (Generalized FPN)**. GFPN allows extensive exchange between high-level semantic information and low-level spatial information.

The main features of GFPN are as follows.

- It fuses features at different scales from the current and preceding layers.
- The $\log_2(n)$ cross-layer connections improve information flow.
- The design scales to deeper networks.

![Overview of the DAMO-YOLO architecture. MAE-NAS serves as the backbone, Efficient RepGFPN acts as the neck, and ZeroHead contains a single task projection layer for each loss.](images/yolo_p89_img1.png)

The researchers tested GFPN in DAMO-YOLO and obtained higher accuracy than with PANet. GFPN also increased inference latency. Their analysis of the original GFPN identified the following causes.

- Features at different scales share the same channel count, making it difficult to tune channel counts to balance the representational capacity of high-level semantic and low-level spatial features.
- GFPN uses Queen-Fusion, which performs many upsampling and downsampling operations and slows inference.
- Feature fusion based on 3×3 convolutions is inefficient.

Building on GFPN, the researchers proposed **Efficient-RepGFPN** as a neck for real-time object detection. It makes three main changes.

1. Use different channel counts at different feature scales to control the representational capacity of high-level and low-level features.
2. Remove the extra upsampling operation in Queen-Fusion, substantially reducing inference latency at a small cost in accuracy.
3. Replace convolution-based fusion with CSPNet connections and apply structural re-parameterization and ELAN connections to improve accuracy with little additional computation.

At a fixed compute budget, ablation studies found that depth = 3 and width = (96, 192, 384) gave the highest accuracy. CSP + Reparam + ELAN outperformed the convolution-only approach.

### Head — ZeroHead

The detection head in DAMO-YOLO is called ZeroHead. Decoupled heads are commonly used for detection and can achieve higher AP at some additional computational cost.

Ablation results show that a "large neck, small head" architecture performs better. The researchers therefore replaced the decoupled head used in earlier methods with a design that retains only a linear projection layer for classification and regression. They call it **ZeroHead**.

ZeroHead makes efficient use of the detection head's compute budget, leaving room for more complex necks such as RepGFPN. ZeroHead can be regarded as a **coupled head**, a major departure from the decoupled heads used in earlier methods.

## Other Notable Changes

### Label Assignment — AlignOTA

Label assignment is an important component of object detection. Earlier static assignment methods typically consider only the IoU between an anchor and a ground-truth box, which can cause the assignment to underweight classification.

![Difference between static and dynamic assignment](images/yolo_p91_img1.png)

To address this, the authors revised how assignment scores are calculated. The alignment cost is computed as follows.

$$\text{AssignCost} = C_{reg} + C_{cls}$$

$$\alpha = \text{IoU}(\text{reg}_{gt}, \text{reg}_{pred})$$

$$C_{reg} = -\ln(\alpha)$$

$$C_{cls} = (\alpha - \text{cls}_{pred})^2 \times \text{CE}(\text{cls}_{pred}, \alpha)$$

To balance classification and regression losses during label assignment, the authors incorporated Focal Loss into the classification cost and replaced one-hot classification targets with IoU. This relaxes the classification constraints.

The table compares the improved AlignOTA with simOTA.

| Method | AP | AP50 | AP75 |
|--------|----|------|------|
| simOTA | 45.6 | 60.2 | 50.8 |
| AlignOTA (Improved) | 47.2 | 62.4 | 52.7 |

### Distillation Enhancement

Model distillation is an effective way to improve model performance. DAMO-YOLO training has two stages.

- **First stage.** Use strong mosaic-based data augmentation. Distillation at this stage speeds convergence and improves results.
- **Second stage.** Use limited mosaic data augmentation. Continuing distillation at this stage provides no additional improvement.

The authors attribute this to a substantial shift in the data distribution between the stages. Distillation in the second stage can disrupt the distribution of information learned in the first. They therefore apply distillation during the first stage and disable it for the second.

![Classification error and AP curves during distillation. Weighted error distillation converges considerably faster and yields higher accuracy with a weight of 0.5.](images/yolo_p93_img1.png)

The researchers introduced two distillation techniques.

1. **Alignment module.** It aligns the feature map sizes of the teacher and student models.
2. **Normalization.** It reduces the effects of scale variation between the teacher and student and can be interpreted as a dynamic temperature factor in the KL loss.

They also use ZeroHead as the detection head. ZeroHead consists of a single linear layer for task projection. This lets the model optimize distillation and classification losses in the same feature space, improving alignment between the two objectives.

## DAMO-YOLO Variants

| Variant | Parameters (M) | FLOPs (G) | FPS (GPU) | Applications |
|-----------|-------------|-----------|-----------|----------|
| DAMO-YOLO-Tiny | 5.2 | 1.2 | 250 | IoT, real-time applications |
| DAMO-YOLO-Small | 12.8 | 2.8 | 150 | Balanced accuracy and speed |
| DAMO-YOLO-Medium | 25.6 | 5.6 | 100 | Industrial and commercial applications |
| DAMO-YOLO-Large | 54.2 | 12.8 | 50 | Servers and large-scale applications |

**DAMO-YOLO-Tiny** suits real-time tasks and IoT devices. **DAMO-YOLO-Small** balances speed and accuracy for mid-range applications. **DAMO-YOLO-Medium** offers better performance with little additional compute. **DAMO-YOLO-Large** is the most capable variant and prioritizes the highest accuracy and performance.

## Advantages and Disadvantages of DAMO-YOLO

### Advantages

- **Strong performance in practical tasks.** DAMO-YOLO is optimized for high accuracy (AP) and low inference latency, making it suitable for real-time industrial applications.
- **Flexible combination of techniques.** DAMO-YOLO combines Mosaic augmentation, Focal Loss, and AlignOTA to improve overall performance across datasets of different scales and objects of different sizes.
- **Model optimization through distillation.** DAMO-YOLO uses self-distillation in the first stage to converge faster and improve performance with little computational overhead.
- **Efficiency across model sizes.** The DAMO-YOLO variants (Tiny, Small, Medium, Large) address a range of applications, from embedded edge devices to powerful servers.
- **Improved detection head (ZeroHead).** ZeroHead simplifies the detection head, reduces complexity, and better aligns the classification and distillation losses.

### Disadvantages

- **Reliance on early distillation.** Concentrating distillation in the first stage limits opportunities for further optimization later, especially when the data or its distribution changes.
- **Complex hyperparameter tuning.** DAMO-YOLO uses several hyperparameters, including the distillation loss weight, detection head size, and AlignOTA settings, which require considerable tuning effort.
- **Limitations on complex tasks.** DAMO-YOLO performs well on common tasks. Its effectiveness on problems such as multimodal detection and heterogeneous data requires further study.
- **Computational complexity.** Techniques such as AlignOTA and Focal Loss can slightly increase computational cost compared with simpler methods.
