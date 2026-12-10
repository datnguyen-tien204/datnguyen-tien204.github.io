---
title: "VGG - Visual Geometry Group and the 3×3 Kernel"
date: "2024-02-20"
category: "Deep Learning"
tags: ["VGG", "VGG16", "CNN", "ImageNet", "Deep Learning"]
readTime: "7 min read"
excerpt: "VGG16 (2014), a CNN architecture from the University of Oxford, achieves 92.7% top-5 accuracy on ImageNet by stacking small 3×3 kernels in place of the large kernels used in AlexNet."
coverImage: "https://images.unsplash.com/photo-1674027444485-cec3da58eef4?w=1200&q=80"
featured: false
---


VGG16 is a convolutional neural network proposed by K. Simonyan and A. Zisserman at the University of Oxford in their paper *"Very Deep Convolutional Networks for Large-Scale Image Recognition"*. It achieved 92,7% top-5 test accuracy on ImageNet, a dataset of more than 14 million images across 1000 classes. It was one of the best-known submissions to ILSVRC-2014. The model improves on AlexNet by replacing its large filters, whose kernels in the first and second convolutional layers have sizes 11 and 5, respectively, with stacks of 3×3 filters. VGG16 was trained over several weeks using NVIDIA Titan Black GPUs. It substantially outperformed AlexNet.

## Input

VGG is similar to AlexNet (Section 2.4.1), with an input size of 224×224×3 compared with AlexNet's 227×227×3. VGG's choice of 224×224 over 227×227 reflects its architecture and computational goals.

First, VGG uses 3×3 kernels with padding of 1 to preserve spatial dimensions after each convolution. An input size of 224×224 keeps feature map dimensions consistent across layers and makes them easy to calculate throughout the network.

Second, the slightly smaller input reduces computational cost, which matters in a deep network with many convolutional layers (16 or 19 layers).

Finally, this choice fits VGG's design of stacking many layers with small kernels. AlexNet uses a larger kernel (11×11) without padding. The 224×224 input suits VGG's design and makes efficient use of compute resources.

## Network Architecture

VGG variants such as VGG16 and VGG19 differ in the number of layers. The architecture described here is VGG16.

![VGG16 network architecture](images/ch2_p20_img1.png)

The input to conv1 is an RGB image of fixed size 224×224. The image passes through a stack of convolutional layers (conv.) with filters that have a very small receptive field of 3×3, the smallest size that captures left and right, above and below, and the center. One configuration also uses 1×1 convolutional filters, which can be viewed as a linear transformation of the input channels followed by a nonlinearity. The convolution stride is fixed at 1 pixel. The inputs are padded to preserve spatial resolution after convolution, with padding of 1 pixel for the 3×3 layers.

Five max-pooling layers perform spatial pooling at selected points in the convolutional stack. Max-pooling uses 2×2 pixel windows with a stride of 2.

Three fully connected (FC) layers follow the convolutional stack, whose depth varies by architecture. The first two layers each have 4096 channels, while the third performs 1000-way ILSVRC classification and therefore has 1000 channels, one per class. A soft-max layer comes last. The fully connected layers have the same configuration across all variants.

All hidden layers use the rectified linear activation (ReLU). Only one variant uses local response normalization (LRN), which increases memory usage and computation time without improving performance on the ILSVRC dataset.
