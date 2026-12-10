---
title: "Genetic Algorithms and K-means — Optimizing Anchors in YOLO"
date: "2023-10-29"
category: "Algorithms"
tags: ["Genetic Algorithm", "K-means", "AutoAnchor", "Optimization", "YOLO"]
readTime: "10 min read"
excerpt: "YOLO's AutoAnchor uses a genetic algorithm and K-means clustering to find optimal anchor sizes for each dataset automatically."
coverImage: "https://images.unsplash.com/photo-1647356191320-d7a1f80ca777?w=1200&q=80"
featured: false
---

## Genetic Algorithms and Their Applications

A genetic algorithm draws on Darwin's theory of evolution. Here, its goal is to find an optimal set of model hyperparameters, which can substantially improve accuracy. The choice of hyperparameters largely determines both how quickly a model trains and how well it performs.

## Natural Selection

Natural selection is a central idea behind the algorithm.

![Natural selection in giraffes](images/algo_p126_img1.png)

The figure illustrates natural selection in giraffes. Neck length varies among giraffes and is largely determined by their genes. Other animals can readily eat food that is low to the ground, so that food can run out quickly. When it runs out, giraffes with longer necks are more likely to survive because they can still reach food higher up. Over time, long-necked giraffes become more common because giraffes with shorter necks are less likely to survive long enough to reproduce. This illustrates natural selection and evolutionary adaptation.

## Genetic Algorithms

A genetic algorithm is a heuristic search method inspired by Charles Darwin's theory of evolution. It models natural selection, in which individuals that are better adapted are selected to reproduce and produce offspring for the next generation.

![Diagram of a genetic algorithm](images/algo_p126_img2.png)

A genetic algorithm has **5 main stages**.

1. Initialize the population
2. Calculate fitness scores
3. Select individuals
4. Perform crossover
5. Apply mutation

The algorithm stops when it finds a sufficiently good solution or reaches a specified generation.

### Initializing the Population

![Population initialization](images/algo_p127_img1.png)

The algorithm uses 3 concepts, **genes**, **chromosomes**, and **populations**. A chromosome corresponds to an individual giraffe in the earlier example. Each chromosome represents a candidate solution and consists of genes. A value of '1' can indicate the presence of the trait represented by a gene position, while '0' indicates its absence. For example, the leftmost gene might represent long legs and the rightmost gene a long neck.

A population is the set of chromosomes in a given generation. The initial population is generation 0. Selection, crossover, and mutation produce generation 1. Generation 1 then produces generation 2, and so on. The initial population can be generated randomly or by another method.

### Calculating Fitness Scores

In a genetic algorithm, a **fitness score** measures the quality of a candidate solution. Solutions with higher fitness scores are more likely to be selected to produce the next generation. Computing and evaluating fitness is therefore central to the search for an optimal solution.

### Selection

Selection mimics natural selection by favoring individuals with higher fitness scores for reproduction while allowing others to be selected as well. Individuals are paired as parents based on their fitness scores and produce offspring for the next generation.

### Crossover

Crossover is the main source of population diversity in a genetic algorithm. For each pair of parents, exchanging a segment of genes between their chromosomes produces a pair of offspring.

![Parents exchange 1 chromosome segment during crossover](images/algo_p128_img1.png)

When parents A1 and A2 exchange a chromosome segment, they produce offspring A5 and A6, which inherit traits from both parents.

![Result of crossover](images/algo_p128_img2.png)

## Applications in YOLO

Starting with YOLOv5, YOLO models have incorporated genetic algorithms.

### Hyperparameter Evolution

According to the author, conventional methods such as grid search face three main limitations.

- **The search space is very large**, making it difficult to explore.
- **The relationships between parameters are unclear**, making their correlations difficult to determine.
- **Evaluating fitness for each parameter set is computationally expensive**, increasing processing time.

These difficulties make a genetic algorithm a good candidate for hyperparameter optimization.

### Initial Population

The initial population uses the following hyperparameters.

```yaml
lr0: 0.01          # initial learning rate (SGD=1E-2, Adam=1E-3)
lrf: 0.2           # final OneCycleLR learning rate (lr0 * lrf)
momentum: 0.937    # SGD momentum/Adam beta1
weight_decay: 0.0005  # optimizer weight decay 5e-4
warmup_epochs: 3.0 # warmup epochs (fractions ok)
warmup_momentum: 0.8  # warmup initial momentum
warmup_bias_lr: 0.1   # warmup initial bias lr
box: 0.05          # box loss gain
cls: 0.5           # cls loss gain
cls_pw: 1.0        # cls BCELoss positive_weight
obj: 1.0           # obj loss gain (scale with pixels)
obj_pw: 1.0        # obj BCELoss positive_weight
iou_t: 0.20        # IoU training threshold
anchor_t: 4.0      # anchor-multiple threshold
fl_gamma: 0.0      # focal loss gamma (efficientDet default gamma=1.5)
hsv_h: 0.015       # image HSV-Hue augmentation (fraction)
hsv_s: 0.7         # image HSV-Saturation augmentation (fraction)
hsv_v: 0.4         # image HSV-Value augmentation (fraction)
degrees: 0.0       # image rotation (+/- deg)
translate: 0.1     # image translation (+/- fraction)
scale: 0.5         # image scale (+/- gain)
shear: 0.0         # image shear (+/- deg)
perspective: 0.0   # image perspective (+/- fraction), range 0-0.001
flipud: 0.0        # image flip up-down (probability)
fliplr: 0.5        # image flip left-right (probability)
mosaic: 1.0        # image mosaic (probability)
mixup: 0.0         # image mixup (probability)
copy_paste: 0.0    # segment copy-paste (probability)
```

The population initially contains a single individual. Starting with an individual that already has a high fitness score increases the likelihood of producing stronger offspring. The genes of this individual therefore serve as the starting point for evolution in place of random initialization.

### Fitness Score

The objective is to maximize fitness. In YOLOv5, fitness is a weighted combination of metrics, with **10% from mAP@0.5 and 90% from mAP@0.5:0.95**.

```python
def fitness(x):
    # Compute the model's fitness from a weighted combination of metrics
    w = [0.0, 0.0, 0.1, 0.9]  # weights for [P, R, mAP@0.5, mAP@0.5:0.95]
    return (x[:, :4] * w).sum(1)
```

During evolution, YOLOv5 applies mutation with **90% probability and a variance of 0.04** to produce new individuals from the best individuals in preceding generations. The author recommends running evolution for at least **300 generations** for optimal results.

## Anchor Evolution

In YOLO, anchors are predefined boxes that serve as references for predicting object locations. They are typically initialized by applying a clustering algorithm such as k-means to the training dataset. The resulting anchors may be suboptimal for a particular dataset.

To improve the match between anchors and ground-truth boxes and reduce anchor drift, researchers use a genetic algorithm to evolve the anchors. This lets the anchors adapt automatically to the characteristics of the dataset and improves model performance.

## KMeans Clustering

K-means is a classic, effective clustering method. It measures distances between samples as a proxy for similarity and groups nearby samples into clusters. It is a form of **unsupervised learning**.

- **Supervised learning** learns from labeled data, such as class labels, so that it can label samples outside the training set.
- **Unsupervised learning** uses unlabeled data to discover underlying structure, for example by clustering. A cluster is a set of similar data points, and its center, or centroid, is typically the mean of all points in the cluster.
- **SSE (Sum of Squared Error)** measures clustering quality. A lower SSE means that points are closer to their cluster centers and indicates better clustering.

### Advantages and Disadvantages of KMeans

**Advantages**

- It works with unlabeled training data (unsupervised learning).
- It is straightforward and easy to implement.
- Its results are easy to interpret.

**Disadvantages**

- The number of clusters $k$ must be specified before running the algorithm. An unsuitable $k$ can make the results hard to interpret.
- It can converge to a local minimum.
- It is sensitive to outliers.
- It applies only to numerical data.

### Steps of the K-Means Algorithm

K-means requires two choices, (1) how to measure the distance between samples, for example with Euclidean distance, and (2) how many clusters to form, given by $k$.

The basic steps of k-means are as follows.

**Step 1**. Set the number of clusters $k$ manually (for example, assume $k = 2$).

**Step 2**. Randomly select $k$ samples as the initial cluster centroids.

![Initializing k clusters with randomly selected data points](images/algo_p131_img1.png)

**Step 3**. Compute each sample's distance to the cluster centroids using Euclidean distance and assign it to the nearest cluster.

![Different colors identify the clusters](images/algo_p132_img1.png)

**Step 4**. Recompute each cluster centroid as the mean of all the samples assigned to that cluster.

![The two small yellow stars move to their respective cluster centers after the centroids are recomputed](images/algo_p132_img2.png)

**Step 5**. Repeat steps 3 through 4 until the centroids stop changing or change by an amount within the specified convergence tolerance.

![Final result after assigning all points and updating the cluster centroids](images/algo_p133_img1.png)

## BPR (Best Possible Recall)

BPR is the maximum number of ground-truth boxes a detector can recall divided by the total number of ground-truth boxes. A ground-truth box counts as recalled if it is assigned to at least one sample during training.

$$\text{BPR} = \frac{\text{Maximum number of recallable ground-truth boxes}}{\text{Total number of ground-truth boxes}}$$

The highest possible BPR is 1, and higher values are better. A BPR at or above **0.98** requires no further update. Below 0.98, k-means and genetic evolution are used together to find anchors better suited to the dataset.

## Whitening and Data Normalization

**Whitening** aims to remove redundant information from the input. For example, neighboring pixels in an image are strongly correlated, so image training data can contain a great deal of redundancy. Whitening reduces this redundancy. The processed data $X'$ has two properties.

1. Correlations between features are reduced.
2. All features have a variance of 1.

A common approach to whitening is to normalize each feature by dividing it by its standard deviation. For example, `scipy.cluster.vq.kmeans()` requires whitened input. The anchors therefore need to be normalized in the same way, and the number of anchors $k$ needs to be chosen based on the standard deviation of the data.

## Auto-Anchor Details

YOLOv5 optimizes anchors in the following steps.

1. **Check anchor order.** The `check_anchor_order` function checks that anchor order is consistent with the feature map strides. If the order is reversed, the function reverses the anchors so that the mean anchor area at each layer is correctly aligned with its stride.

2. **Evaluate anchor quality using BPR.** The `check_anchors` function uses BPR to measure the detector's maximum possible recall of ground-truth boxes. The existing anchors are adequate when BPR reaches or exceeds the threshold (e.g., 0.98). Below that threshold, the anchors need to be updated.

3. **Optimize anchors with k-means and genetic evolution.** The core `kmean_anchors` function performs the following operations.
   - Collect the widths and heights of the dataset's bounding boxes after resizing the images.
   - Preprocess the data with whitening to reduce correlations between features and normalize the data.
   - Use k-means clustering to compute the initial anchors.
   - Use genetic mutations to refine the anchors produced by k-means. Retain mutations that improve anchor fitness and discard the rest.

This process runs for multiple generations to find a set of anchors best suited to the characteristics of the dataset.

## Re-parameterization

RepVGG illustrates the idea behind re-parameterization. At inference time, YOLO uses re-parameterization to fuse a convolution (Conv) layer and a batch normalization (BN) layer into a single layer, speeding up inference. During training, Conv and BN remain separate. During inference, the BN parameters are folded into the weights and bias of the Conv layer.

![Re-parameterization in YOLOv7](images/algo_p134_img1.png)

For a mini-batch $B$ of $m$ samples, compute the mean and variance of each channel as follows.

$$\mu_B = \frac{1}{m}\sum_{i=1}^{m} x_i, \quad \sigma^2_B = \frac{1}{m}\sum_{i=1}^{m}(x_i - \mu_B)^2$$

Then normalize each element within its channel.

$$\hat{x}_i^{(k)} = \frac{x_i^{(k)} - \mu_B^{(k)}}{\sqrt{\sigma_B^{(k)}}}$$

Apply two learned parameters, $\gamma^{(k)}$ and $\beta^{(k)}$, to obtain the output.

$$y_i^{(k)} = \gamma^{(k)} \cdot \hat{x}_i^{(k)} + \beta^{(k)}$$

To fuse Conv and BN, compute the new Conv weights and bias as follows.

$$W'_i = \frac{\gamma_i}{\sigma_i} W_i, \quad b'_i = -\frac{\gamma_i \mu_i}{\sigma_i} + \beta_i$$

At inference time, the model therefore performs only a convolution with weights $W'$ and bias $b'$. Combining the two computations reduces the computational cost and speeds up inference.
