---
title: "RepVGG - Re-parameterization: Multiple Branches for Training, One Branch for Inference"
date: "2023-11-23"
category: "Deep Learning"
tags: ["RepVGG", "Re-parameterization", "VGG", "Multi-branch", "Inference Optimization"]
readTime: "12 min read"
excerpt: "RepVGG uses a multi-branch, ResNet-style architecture to learn more effectively during training and a single-branch, VGG-style architecture with only 3×3 convolutions to run faster at inference. Re-parameterization converts the training architecture into the inference architecture."
coverImage: "https://images.unsplash.com/photo-1545987796-200677ee1011?w=1200&q=80"
featured: false
---


K. Simonyan and A. Zisserman proposed VGG in *Very Deep Convolutional Networks for Large-Scale Image Recognition*. When introduced, VGG quickly outperformed the previous state of the art, AlexNet, on ImageNet. As architectures became deeper and more complex, VGG's weaknesses became apparent, and models such as ResNet, Inception, and EfficientNet surpassed it by a wide margin.

RepVGG is a simple, effective architecture. Its VGG-like inference backbone consists only of 3×3 convolutions and ReLU activations, while its training architecture uses multiple branches like the ResNet family. The authors use **re-parameterization** to convert a set of parameters from one architecture to another. This lets the inference architecture reuse the learned weights despite its different structure and gives RepVGG (Re-parameterization VGG) its name.

## Single-Branch and Multi-Branch Architectures

### Multi-Branch Architectures

Previous work showed that very deep plain networks can fall short of more complex architectures in accuracy. A plain model with 10000 layers was trained to 99% accuracy on MNIST and 82% on CIFAR-10. That depth was inefficient given that a simple model like LeNet-5 can achieve 99.3% on MNIST and VGG-16 reaches 93% on CIFAR-10. Increasing depth alone does not guarantee better results.

Multiple branches and skip connections make the architecture more complex, improve feature learning, and mitigate vanishing gradients. Multi-branch architectures are common in modern models such as ResNet18/34/50 and EfficientNet B0-B7. Experiments show that these models converge more readily and perform better than their single-branch counterparts.

Another explanation is that a multi-branch architecture can be viewed as a collection of shallow subnetworks. A model with n blocks can contain 2^n subnetworks when each block has 2 branches. The resulting network generalizes better and depends less on any individual layer. It has multiple independent paths, while VGG has one. Removing a few arbitrary layers from ResNet has little effect on performance. Doing the same to VGG causes a substantial drop.

Each RepVGG block contains a 3×3 branch, a 1×1 branch, and an identity branch. A RepVGG model with n such blocks contains 3^n subnetworks. In theory, this greater complexity improves generalization and representational capacity.

![A RepVGG block with multiple branches](images/ch2_p32_img1.png)

### Single-Branch Architectures

Multiple branches make convergence easier and can improve accuracy. These benefits apply during training, while the extra branches introduce several costs at inference.

**First, speed.** Many multi-branch models have far fewer FLOPS than VGG and still run more slowly at inference. For example, VGG-16 has 8.4 times the FLOPS of EfficientNet B3, yet VGG-16 runs 1.8 times as fast on a 1080Ti. FLOPS alone cannot explain a model's runtime. Two factors that substantially affect speed are absent from this count.

- Memory access cost
- Degree of parallelism

In multi-branch architectures, adding or concatenating branch outputs takes little computation, but accessing memory can take a substantial amount of time. These architectures also offer less parallelism than single-branch architectures. Single-branch models can therefore run much faster even with higher FLOPS.

**Second, memory cost.** Multi-branch architectures must retain every branch output until the branches are added or concatenated, which makes them less memory-efficient. A single-branch architecture can free memory as soon as a computation finishes, reducing memory use. This matters when deploying machine learning models on small devices such as mobile phones and embedded systems.

**Third, flexibility.** Multi-branch structures generally offer less flexibility in architecture design. For example, ResNet organizes convolutional layers into residual blocks whose branches must produce tensors with matching dimensions for addition or concatenation at the end of each block.

## RepVGG in Detail

The multi-branch architecture offers advantages during training, and the single-branch architecture offers advantages during inference.

Combining those advantages requires a way to convert the parameters between two different architectures. Re-parameterization performs this conversion.

During training, a RepVGG block has three branches, consisting of a 3×3 convolution, a 1×1 convolution, and an identity mapping. During inference, a RepVGG block contains just 1 convolution with a 3×3 kernel. In the training block, batch normalization follows the 3×3 convolution, 1×1 convolution, and identity mapping. The conversion below shows how to transfer the training parameters to the inference block.

### Mathematical Notation

1. $C_1$ and $C_2$ are the input and output channel counts, respectively.
2. $M^{(1)} \in \mathbb{R}^{N \times C_1 \times H_1 \times W_1}$ is the input.
3. $M^{(2)} \in \mathbb{R}^{N \times C_2 \times H_2 \times W_2}$ is the output.
4. $W^{(3)} \in \mathbb{R}^{C_2 \times C_1 \times 3 \times 3}$ is the 3×3 convolution kernel.
5. $W^{(1)} \in \mathbb{R}^{C_2 \times C_1}$ is the 1×1 convolution kernel.
6. $\mu^{(3)}, \sigma^{(3)}, \gamma^{(3)}, \beta^{(3)}$ are the mean, standard deviation, scaling factor, and bias of the batch normalization layer after the 3×3 convolution.

### Re-parameterization Equations

At inference, batch normalization is computed as follows.

$$\text{bn}(M, \mu, \sigma, \gamma, \beta)_{[:,i,:,:]} = \frac{M_{[:,i,:,:]} - \mu_i}{\sigma_i} \cdot \gamma_i + \beta_i$$

Define the fused kernel and bias as follows.

$$W'_{[i,:,:,:]} = \frac{\gamma_i}{\sigma_i} \cdot W_{[i,:,:,:]}$$

$$b'_i = -\frac{\mu_i \gamma_i}{\sigma_i} + \beta_i$$

During training, the RepVGG block outputs the sum of its 3 branches.

$$M^{(2)} = \text{bn}(M^{(1)} \ast W^{(3)}, \mu^{(3)}, \sigma^{(3)}, \gamma^{(3)}, \beta^{(3)}) + \text{bn}(M^{(1)} \ast W^{(1)}, \mu^{(1)}, \sigma^{(1)}, \gamma^{(1)}, \beta^{(1)}) + \text{bn}(M^{(1)}, \mu^{(0)}, \sigma^{(0)}, \gamma^{(0)}, \beta^{(0)})$$

After padding $W'^{(1)}$ and $W'^{(0)}$ to 3×3 with 0, the result is

$$M^{(2)} = M^{(1)} \ast W'^{(1+3+0)} + b'^{(1+3+0)}$$

**The multi-branch parameters thus combine into a single equivalent branch.**

## Winograd Convolution

RepVGG uses only 3×3 kernels because libraries such as NVIDIA cuDNN and Intel MKL provide optimized 3×3 convolution implementations for GPUs and CPUs.

| Kernel size | Theoretical FLOPs (B) | Time usage (ms) | Theoretical TFLOPS |
|---|---|---|---|
| 1×1 | 420.9 | 84.5 | 9.96 |
| 3×3 | 3788.1 | 198.8 | 38.10 |
| 5×5 | 10522.6 | 2092.5 | 10.57 |
| 7×7 | 20624.4 | 4394.3 | 9.38 |

*The experiment used an NVIDIA 1080Ti with batch size = 32, input channels = output channels = 2048, resolution = 56×56, and stride = 1.*

The comparison shows that the theoretical FLOPS for a 3×3 kernel differ severalfold from those of the other kernels. FLOPS alone do not determine actual runtime. Multiplications are much more expensive than additions, so counting multiplications gives an estimate of convolution cost.

Winograd is an algorithm for optimizing 3×3 convolution and is supported by libraries such as cuDNN and MKL. It reduces the number of multiplications required by a 3×3 kernel to 4/9 of the original count, making computation much faster than with 5×5 or 7×7 kernels. RepVGG therefore gains substantial speed by using only 3×3 kernels.
