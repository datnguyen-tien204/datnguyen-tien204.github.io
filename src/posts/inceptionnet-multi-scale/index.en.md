---
title: "InceptionNet - Parallel Multi-Scale Feature Learning"
date: "2023-11-04"
category: "Deep Learning"
tags: ["InceptionNet", "GoogLeNet", "Inception Module", "CNN", "ImageNet"]
readTime: "8 min read"
excerpt: "InceptionNet (GoogLeNet, 2014) is the CNN architecture from Google that won ILSVRC 2014. Its Inception blocks learn features at multiple scales in parallel using 1×1, 3×3, and 5×5 convolutions."
coverImage: "https://images.unsplash.com/photo-1644088379091-d574269d422f?w=1200&q=80"
featured: false
---


InceptionNet is a convolutional neural network (CNN) architecture that Google developed to improve on earlier CNNs on the ImageNet Large Scale Visual Recognition Challenge (ILSVRC) benchmark. It uses an "Inception module" that combines 1×1, 3×3, and 5×5 convolutions on the input, along with auxiliary classifiers to improve performance. InceptionNet won ILSVRC 2014 and has been used for image classification, object detection, and image segmentation.

## Inception Block

Conventional convolutional neural networks use convolution and pooling layers to extract features from their inputs. These networks often emphasize either local or global features, limiting their ability to capture both. The Inception block in InceptionNet is designed to learn a combination of local and global features from its input.

The modular design lets the network learn feature maps at different scales. The block then concatenates these maps into a more comprehensive representation of the input. This lets the network capture both low-level and high-level features useful for tasks such as image classification.

![Architecture of an Inception block](images/ch2_p24_img1.png)

By using Inception blocks, InceptionNet learns a more comprehensive set of features from the input, improving performance on tasks such as image classification.

## Inception Module

Inception modules are a core component of the InceptionNet convolutional neural network. These groups of layers learn a combination of local and global features from their input. Each module combines smaller convolution and pooling layers, enabling the network to learn spatial and temporal features from the input.

The module learns several feature maps at different scales and concatenates them into a more comprehensive representation of the input. This lets the network capture a range of low-level and high-level features useful for tasks such as image classification.

![An Inception module uses multiple branches to extract features](images/ch2_p25_img1.png)

Inception modules can be inserted at different points in the network depending on the desired complexity and input size. The number and size of the convolution and pooling layers can also be adjusted, along with the choice of nonlinear activation function.

## How the Inception Module Works

- The Inception module is a building block of the Inception CNN architecture.
- It improves performance by applying multiple convolutional filters to the input in parallel.
- The basic module combines parallel convolutional filters of different sizes (e.g., 1×1, 3×3, 5×5) and strides (e.g., 1, 2).
- The filter outputs are concatenated into a single feature map.
- The module also includes a max pooling layer that selects the maximum from each of a set of non-overlapping regions of the input.
- Parallel filters and max pooling let the module extract features at different scales and resolutions, improving its ability to recognize patterns in the input.

A 1×1 convolution is computationally cheaper than a larger convolution because it requires fewer parameters. The 1×1 kernel has only one set of weights across its spatial extent, far fewer than larger kernels. A 1×1 convolution also requires less memory to store the weights and less computation to apply them. These small kernels are more efficient on low-dimensional feature maps, where they require fewer operations and less memory. A 1×1 convolution can also reduce dimensionality, lowering the network's parameter count and improving performance.
