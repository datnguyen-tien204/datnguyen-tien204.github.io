---
title: "VoVNet - Improving on DenseNet's Efficiency with One-shot Aggregation"
date: "2024-03-11"
category: "Deep Learning"
tags: ["VoVNet", "OSA", "One-shot Aggregation", "MAC", "GPU Efficiency", "DenseNet"]
readTime: "15 min read"
excerpt: "VoVNet examines DenseNet's limitations in Memory Access Cost (MAC) and GPU efficiency and proposes the One-shot Aggregation (OSA) module, which aggregates features once at the final layer in place of dense connections between every layer."
coverImage: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=1200&q=80"
featured: false
---


The authors of VoVNet set out to design a fast, energy-efficient, and accurate neural network. On paper, DenseNet compares favorably with ResNet. It uses substantially fewer parameters and FLOPs and achieves much higher accuracy. In practice, however, object detectors with a ResNet backbone use less energy and have lower inference latency than detectors with a DenseNet backbone. Factors beyond parameter count and FLOPs therefore influence network speed and energy consumption.

First, **Memory Access Cost (MAC)** for intermediate feature maps is an important factor in energy consumption and speed. Because each later layer accesses earlier feature maps, MAC grows with network depth to the power of 2, increasing energy consumption.

Second, DenseNet's heavy use of 1×1 Conv limits how effectively it exploits GPU parallelism. GPUs make the best use of parallel computation with large operands. Because channel counts in DenseNet grow rapidly, the network uses many 1×1 layers to keep them in check. This increases the number of layers while keeping the operands small. The extra layers require the GPU to perform more computations sequentially.

## Design Factors for Efficient Neural Networks

Work on efficient neural networks such as MobileNet, ShuffleNet, and Pelee has focused on using depthwise convolution (DWConv) and 1×1 convolution (bottlenecks) to reduce FLOPs and model size.

Lower FLOPs and smaller models do not always yield faster GPU inference or lower energy consumption. ShuffleNet v2 has the same FLOPs as MobileNet v2 and runs much faster on a GPU. SqueezeNet is 50 times smaller than AlexNet and consumes more energy. These results show that FLOPs and model size are insufficient measures of practical efficiency. Metrics such as the energy required to process 1 image and frames per second (FPS) should also inform the design.

## Memory Access Cost (MAC)

The first factor VoVNet considers is Memory Access Cost (MAC). In CNNs, memory accesses account for more energy consumption than arithmetic. Fetching data from DRAM (Dynamic Random Access Memory) for an operation takes much more energy than performing the operation itself. Data access also accounts for much of the runtime, creating a bottleneck on the GPU.

The MAC of a convolutional layer is given by

$$MAC = hw(c_i + c_o) + k^2 \times c_i \times c_o$$

where $k$, $h$, $w$, $c_i$, $c_o$ denote the kernel size, feature map height and width, and input and output channel counts, respectively.

## GPU Computational Efficiency

Architectures that reduce FLOPs to improve speed rely on the assumption that all floating-point operations run at the same rate on the hardware. GPUs can execute many floating-point operations at once, so throughput depends on how well the model uses this parallelism.

GPUs make better use of parallelism when computations operate on large tensors. Splitting a convolution into smaller operations is inefficient on a GPU because fewer operations can run in parallel. For an equivalent amount of computation, a network with fewer layers is therefore preferable.

Techniques such as DWConv and 1×1 Conv can reduce FLOPs, but they underuse the GPU by breaking large parallel computations into many small sequential ones. VoVNet introduces FLOP/s as a metric for designing efficient models, calculated by dividing GPU inference time by FLOPs. Higher FLOP/s indicates more efficient use of the GPU.

## A Closer Look at Dense Connection

Dense Connection, the idea behind DenseNet, aggregates intermediate features, causing the number of feature map channels to grow and reducing efficiency. Each densely connected layer produces only a small number of new feature maps, determined by the growth rate. DenseNet thus trades the number of feature maps for the quality of the newly produced maps.

First, Dense Connection increases MAC. MAC is lowest when a convolution has the same number of input and output channels. In a Dense Block, the input channel count grows as `c_i + k×i`, where c_i is the initial input channel count, k is the growth rate, and i is the depth. The output channel count remains fixed at k.

Second, the 1×1 Conv layers in DenseNet reduce GPU computational efficiency. DenseNet uses 1×1 Conv to limit channel growth with depth. Although this design reduces FLOPs and parameter counts, it requires the GPU to execute many operations sequentially.

![Weights of connections from layer s to layer l within the same Dense Block. Red indicates greater importance, and blue indicates lower importance. Columns outlined in black correspond to a Transition Layer or a Classification Layer.](images/ch2_p29_img1.png)

In Dense Block 3, strong connections appear along the diagonal of the plot, indicating that intermediate layers are strongly connected to one another. Connections from those layers to the Classification Layer are weak, and the only strong connection to the Classification Layer comes from the immediately preceding layer. Dense Block 1 exhibits the opposite pattern. Connections among intermediate layers are weak, while connections from those layers to the Transition Layer are relatively strong.

The authors conclude that strong connections among intermediate layers tend to coincide with weak connections from those layers to the final layer (the Transition Layer or Classification Layer), and vice versa. Dense Connection may help intermediate layers produce better features that still closely resemble those from preceding layers. Learning from an aggregation of features across the entire Dense Block is therefore redundant for its final layer.

## One-shot Aggregation (Aggregating Features in One Step)

![Feature aggregation in DenseNet (top) and VoVNet (bottom)](images/ch2_p30_img1.png)

Based on this analysis, VoVNet introduces the **One-shot Aggregation (OSA) module**, which aggregates all features in 1 step. Each Conv layer has 2 connections, 1 from the immediately preceding Conv layer and 1 to the final feature map. Each Conv layer in the OSA module then has the same number of input and output channels, substantially reducing MAC.

To evaluate OSA against Dense Connection, the authors replaced all dense connections in DenseNet with OSA modules. The resulting Dense Block had 12 Conv layers, each producing feature maps with 12 channels, connected through OSA. DenseNet-40 + OSA module achieved 93.6% accuracy on CIFAR 10, a drop of just 1.2% relative to DenseNet-40. The authors then examined the contribution of each connection in DenseNet-40 + OSA module.

![Contribution of each connection in DenseNet-40 + OSA module](images/ch2_p31_img1.png)

Connections to the final layer in each Dense Block are more evenly weighted, resembling the pattern in Dense Block 1 of DenseNet. This result supports the authors' hypothesis.

The authors also observed a difference from Dense Block 3 of DenseNet. The connections from layers near the end of the block to the final layer appeared relatively weak. They therefore shortened the Dense Block to 5 layers with 43 channels each. Accuracy was then close to that of DenseNet, with a 5.44% error rate compared with 5.24% for DenseNet.

The gains in energy efficiency and speed were clear. Replacing Dense Connection with OSA and using a short Dense Block (5 layers) reduced MAC from 3.7M to 2.5M. MAC decreased because each Conv layer had the same number of input and output channels. For object detection and segmentation, which require much larger input images than classification, the reduction in MAC is even greater.

DenseNet + OSA module also removes the need for 1×1 Conv layers within each Dense Block and uses fewer layers. These changes make better use of GPU parallelism and improve computational efficiency.
