---
title: "DenseNet - Dense Connections Across All Layers"
date: "2023-09-02"
category: "Deep Learning"
tags: ["DenseNet", "Dense Connection", "CNN", "Growth Rate", "Concatenation"]
readTime: "9 min read"
excerpt: "DenseNet extends the idea behind ResNet by concatenating the feature maps from ALL preceding layers along the channel dimension, maximizing feature reuse."
coverImage: "https://images.unsplash.com/photo-1664447972779-316251bd8bd7?w=1200&q=80"
featured: false
---


DenseNet builds on the idea behind ResNet. Its premise is that using addition to combine successive layers can restrict information flow through the network. Addition can obscure features from earlier layers. DenseNet uses **concatenation** to preserve the information x(l-1) from the preceding layer alongside the newly learned features F(x(l-1)). Combining the two increases the amount of learned information available to subsequent layers. DenseNet concatenates along the channel dimension.

In ResNet, the current layer combines its output with information from 1 preceding layer. In DenseNet, the current layer uses information from all preceding layers. This difference is expressed mathematically below.

**Residual Block in ResNet**

$$x_l = x_{l-1} + F_l(x_{l-1})$$

**DenseBlock in DenseNet**

$$x_l = F_l([x_{l-1},\ x_{l-2},\ \ldots,\ x_0])$$

![How DenseNet differs from earlier architectures](images/ch2_p26_img1.png)

## Growth Rate and Dense Block

Each concatenation increases the number of channels in the feature maps. DenseNet controls this increase with a hyperparameter called the **growth rate** (k). Each layer adds k channels.

![Channel growth in DenseNet, where "cat" denotes concatenation](images/ch2_p27_img1.png)

Continued concatenation would cause the channel count to grow substantially, making computation expensive. After a series of concatenations, DenseNet uses a 1×1 convolution to reduce the channel count to a specified value and keep the channel dimension manageable. The sequence of layers that concatenate their features before a transition layer is called a **Dense Block**.

![Overview of the DenseNet architecture, with 3 Dense Blocks and 3 Transition Layers](images/ch2_p27_img2.png)
