---
title: "ResNet - Convolutional Neural Networks with Skip Connections"
date: "2023-12-21"
category: "Deep Learning"
tags: ["ResNet", "Residual Network", "Vanishing Gradient", "Skip Connection", "CNN"]
readTime: "10 min read"
excerpt: "ResNet (2015) won ILSVRC 2015 with a top-5 error of just 3.57%. It addresses the vanishing gradient problem with shortcut connections that bypass multiple layers."
coverImage: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80"
featured: false
---


ResNet (Residual Network) was introduced in 2015 and took 1st place in ILSVRC 2015 with a top-5 error rate of just 3.57%. The architecture now has many variants with different depths, including ResNet-18, ResNet-34, ResNet-50, ResNet-101, and ResNet-152. ResNet remains widely used for feature extraction in object detection, and researchers have adopted residual connections in their own architectures.

## The Vanishing Gradient Problem

VGG16, shown in the discussion of VGG in Section 2.4.2, is a very deep network. Why did researchers design it with so many layers? At the time, researchers expected that increasing depth would improve a network's ability to learn features. In practice, the benefits of depth have limits.

![Training and test errors decrease as the number of iterations increases, indicating that the model improves. The small reduction in error hardly justifies doubling the depth when comparing the 20-layer and 56-layer networks.](images/ch2_p21_img1.png)

Backpropagation is commonly used during training. It works backward from the output layer toward the input layer, computing the gradient of the loss with respect to each parameter (weight). Gradient descent then uses these gradients to update the parameters. The process repeats until the network parameters converge. A hyperparameter typically specifies how many epochs to run, with each epoch corresponding to one pass through the training set during which the weights are updated.

![The vanishing gradient problem](images/ch2_p22_img1.png)

In practice, gradients often shrink as they propagate back toward earlier layers. Gradient descent then barely updates the weights in those layers, preventing them from converging and leading to poor network performance. This phenomenon is known as vanishing gradients.

Imagine two people, A and B, traveling to the same destination. A takes a shorter route than B. They share a destination, but their routes require different amounts of time and effort. A arrives earlier and with more energy left. If B's route is too long, B may fail to arrive. Similarly, a gradient can weaken as it passes through many layers until it carries little useful information by the time it reaches the classification layers. Increasing depth therefore involves a trade-off.

## Network Architecture

ResNet uses an identity shortcut to bypass one or more layers. A block with this structure is called a **Residual Block**.

![Core architecture of a ResNet block](images/ch2_p23_img1.png)

Like other convolutional networks, ResNet uses convolution, pooling, activation, and fully connected layers. The curved arrow runs from the input to the end of the residual block. As the diagram shows, the network adds the input X to the block output. The direct contribution of X helps prevent the derivative from falling to 0.

Let H(x) be the prediction and F(x) the ground-truth value (label). The goal is for H(x) to equal or approximate F(x). The computation of F(x) from X follows this sequence.

```
X → weight1 → ReLU → weight2
```

The value of $H(x)$ is then computed as follows.

$$H(x) = \text{ReLU}(F(x) + x)$$

Adding layers can reduce accuracy. ResNet is designed to maintain performance as the network grows deeper.

![ResNet uses shortcut connections, shown as curved arrows, to connect the input of layer (n) directly to layer (n + x). The architecture shows that training performance can improve substantially even beyond 20 layers.](images/ch2_p23_img2.png)

Highway Network used shortcut connections before ResNet. In experiments, Highway Network did not outperform ResNet. ResNet's simpler design focuses on improving gradient flow through the network. Many variants followed its introduction.
