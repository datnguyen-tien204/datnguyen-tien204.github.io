---
title: "AlexNet - A Pioneer of Modern Deep Learning"
date: "2023-08-26"
category: "Deep Learning"
tags: ["AlexNet", "CNN", "ImageNet", "ReLU", "Dropout"]
readTime: "10 min read"
excerpt: "AlexNet (2012) transformed computer vision with a CNN architecture that used 5 convolutional layers, ReLU, overlapping max pooling, and dropout to reduce overfitting."
coverImage: "https://images.unsplash.com/photo-1655890006065-edefcd764af6?w=1200&q=80"
featured: false
---


In 2013, Alex Krizhevsky, Ilya Sutskever, and Geoffrey E. Hinton proposed AlexNet in *"ImageNet Classification with Deep Convolutional Neural Networks"*. The authors trained a CNN that achieved a top-5 error rate of 15.3%, taking first place by a wide margin over the runner-up, which had an error rate of 26.2%. In the years that followed, many groups refined CNN architectures to achieve better results, eventually surpassing human recognition performance.

## Input

AlexNet took first place in ILSVRC in 2012. Its task was to classify an image into 1 of 1000 classes, such as chicken, dog, or cat. The model outputs a vector with 1000 elements. The ith element represents the probability that the image belongs to the ith class. The elements therefore sum to 1.

AlexNet takes a 256 × 256 pixel RGB image as input. All images in the training and test sets have the same dimensions, 256×256. Images with dimensions other than 256×256 are brought to exactly 256×256. Images smaller than 256 are enlarged to 256, and images larger than 256 are cropped to 256×256.

![Resizing images to 256×256](images/ch2_p15_img1.png)

A grayscale input is converted to RGB by replicating the grayscale image across 3 identical color channels.

Once all images have been standardized to 256×256×3, the authors use only a 227×227×3 crop of each image as the neural network input. The paper gives 224×224, a minor error on the authors' part. The actual input size is 227.

## Network Architecture

AlexNet is much larger than the CNN architectures used in computer vision before 2010, such as Yann LeCun's 1998 LeNet. It has 60 million parameters and took about five to six days to train on two GTX 580 3GB GPUs. Advances in GPUs have since made it possible to build more complex CNNs that perform well on challenging datasets. In 2012, however, training a model with that many parameters and neurons was extremely difficult.

![Diagram of the AlexNet architecture](images/ch2_p16_img1.png)

AlexNet consists of 5 convolutional layers and 3 fully connected layers. Convolutional layers, also described in terms of their filters, extract useful information from images. A convolutional layer typically contains multiple kernels of the same size. For example, the first convolutional layer of AlexNet contains 96 kernels of size 11×11×3. A kernel typically has equal width and height, and its depth usually matches the number of color channels.

An overlapping max pooling layer connects convolutional layers 1 and 2, and another connects layers 2 and 3. Convolutional layers 3, 4, and 5 connect directly. The output of convolutional layer 5 passes through overlapping max pooling to fully connected layer 1, followed by another fully connected layer. A softmax classifier produces predictions for 1000 classes.

The ReLU nonlinearity is applied after all convolutional and fully connected layers.

## Overlapping MaxPooling

Max pooling typically reduces the width and height of a tensor while preserving its depth. In overlapping max pooling, each pooling window overlaps the next. The authors use a 3×3 pooling window with a stride of 2, so adjacent windows overlap by 1 pixel. Experiments showed that overlapping pooling reduced top-1 error by 0.4% and top-5 error by 0.3% compared with 2×2 pooling at a stride of 2.

## The ReLU Nonlinearity

The authors also use the ReLU nonlinearity between layers. Earlier work commonly used tanh or sigmoid activations to train neural networks. AlexNet showed that deep CNNs train faster with ReLU than with tanh or sigmoid.

![Comparison of ReLU and tanh. ReLU substantially outperforms tanh on CIFAR-10.](images/ch2_p17_img1.png)

The figure from the paper shows that with ReLU (solid line), AlexNet reaches 25% training error 6 times faster than an otherwise equivalent model using tanh (dashed line). The experiment used CIFAR-10 for training.

## Reducing Overfitting

**What Is Overfitting?** If you teach a child aged 2-5 to add two numbers, they learn quickly and answer most of the questions they have practiced correctly. They may still get slightly trickier questions wrong, even when those questions resemble the examples and require only a little extra reasoning. They may also struggle with questions they have never seen. The child has memorized the answers to the practice questions without understanding the underlying problem. In Vietnam, this is called rote learning.

A neural network can similarly learn from its training examples, but a poorly designed training process can lead it to memorize them without capturing the underlying patterns. The network then performs well on the training set and poorly on the test set. This is called overfitting.

### Data Augmentation by Mirroring

Mirroring creates a reflected copy of an image. The figure below shows the original cat image from the training set on the left and its mirror image on the right, obtained by flipping it across the y-axis.

![Data augmentation by mirroring](images/ch2_p18_img1.png)

### Data Augmentation with Random Crops

Selecting a random crop location in the original image produces a different training image.

The AlexNet authors randomly extract a 227×227 crop from the original 256×256 image as input to the model. This method can increase the amount of data by a factor of 2048. Data augmentation teaches the model that a cat is still a cat when it appears in a mirror or is viewed from another angle.

![Data augmentation with random crops](images/ch2_p19_img1.png)

### Dropout

With nearly 60 million parameters, the model is susceptible to overfitting. The AlexNet authors experimented with additional ways to reduce it. They used dropout, a technique introduced in another paper by G.E. Hinton in 2012. The technique gives a neuron a probability of 0.5 of being dropped. A dropped neuron takes no part in the forward or backward pass. Each input therefore passes through a different network architecture.

The resulting weights are more robust to overfitting. At test time, the full network is used with dropout disabled, and its outputs are scaled by 0.5 to account for the neurons dropped during training. Dropout doubles the number of iterations needed to converge. Without it, AlexNet is highly prone to overfitting.

In the learning analogy, removing unnecessary material can help a learner who relies too heavily on memorization perform better on an exam.

![Panel (a) shows complex, rote learning without dropout. Panel (b) shows how dropout simplifies learning by randomly removing layers.](images/ch2_p19_img2.png)

Dropout has become an essential technique as models have grown more complex and their parameter counts have increased.
