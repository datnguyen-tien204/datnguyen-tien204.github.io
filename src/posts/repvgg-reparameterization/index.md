---
title: "RepVGG - Re-parameterization: đa nhánh khi train, đơn nhánh khi inference"
date: "2023-11-23"
category: "Deep Learning"
tags: ["RepVGG", "Re-parameterization", "VGG", "Multi-branch", "Inference Optimization"]
readTime: "12 phút đọc"
excerpt: "RepVGG kết hợp ưu điểm của cả hai thế giới: kiến trúc đa nhánh (ResNet-style) trong quá trình training để học tốt hơn, và kiến trúc đơn nhánh (VGG-style) thuần 3×3 conv khi inference để chạy nhanh hơn. Cầu nối là kỹ thuật re-parameterization."
coverImage: "https://images.unsplash.com/photo-1545987796-200677ee1011?w=1200&q=80"
featured: false
---


VGG - mô hình học sâu được đề xuất bởi K. Simonyan và A. Zisserman trong bài báo *Very Deep Convolutional Networks for Large-Scale Image Recognition*. Khi xuất hiện, mô hình này đã nhanh chóng chứng tỏ sức mạnh của mình vượt qua mô hình SOTA trước đó là AlexNet trên tập ImageNet. Tuy nhiên về sau khi các mô hình ngày càng phát triển sâu hơn phức tạp hơn, VGG đã lộ ra rất nhiều điểm yếu của mình và bị bỏ xa so với những mô hình như ResNet, Inception, EfficientNet, ...

RepVGG là một kiến trúc đơn giản nhưng mạnh mẽ có phần inference time body giống như VGG chỉ bao gồm các convolution 3×3, ReLU trong khi phần mô hình lúc huấn luyện lại có kiến trúc đa nhánh giống các mô hình họ ResNet. Tác giả đã làm được như vậy bằng kỹ thuật **re-parameterization** - kỹ thuật biến đổi một tập tham số từ kiến trúc này sang kiến trúc khác, nên dù hai kiến trúc khác biệt hẳn nhưng nó vẫn share được weight cho nhau. Và đó cũng là lý do cho cái tên RepVGG này (Re-parameterization VGG).

## Đơn nhánh và đa nhánh

### Đa nhánh

Các nghiên cứu trước đó đã chỉ ra rằng các mô hình có rất nhiều lớp (deep model) tuy tốt không thể có độ chính xác vượt các mô hình phức tạp (complicated model). Đã có một mô hình 10000 lớp thuần được huấn luyện đạt độ chính xác 99% trên tập MNIST và 82% trên tập CIFAR-10. Tuy nhiên mô hình như vậy không hiệu quả bởi vì chỉ cần những mô hình đơn giản như LeNet-5 cũng có thể đạt 99.3% trên tập MNIST và VGG-16 đạt độ chính xác 93% trên CIFAR-10. Điều này đã cho thấy không phải mô hình cứ sâu cứ nhiều lớp là sẽ tốt.

Thiết kế đa nhánh ở đây cùng với skip connection sẽ làm mô hình trở nên phức tạp hơn, tăng cường việc học các đặc trưng và tránh được hiện tượng gradient bị biến mất (vanishing gradient). Chúng ta có thể nhìn thấy kiến trúc đa nhánh xuất hiện rất nhiều trong các mô hình hiện đại như ResNet18/34/50, EfficientNet B0-B7,... Và thực nghiệm đã chứng minh những mô hình đa nhánh như vậy dễ dàng hội tụ hơn cũng như đạt hiệu quả tốt hơn so với những mô hình đơn nhánh.

Có một lý do khác giải thích cho sự hiệu quả này là kiến trúc đa nhánh làm mô hình ban đầu là biểu diễn của rất nhiều các mô hình bé (shallow model). Với n block thì mô hình có thể gồm 2^n mô hình con vì mỗi block sẽ được chia làm 2 nhánh. Điều này khiến mô hình trở nên tổng quát hơn không phụ thuộc vào bất cứ lớp nào. Mô hình có nhiều đường độc lập thay vì một đường như VGG. Bạn có thể bỏ một vài lớp bất kỳ trong ResNet và có thể quan sát thấy performance sẽ không thay đổi đáng kể, nhưng bạn làm điều tương tự với kiến trúc VGG, performance sẽ trở nên rất tệ.

Mỗi khối trong kiến trúc RepVGG gồm ba nhánh 3×3, 1×1 và identity. Nếu trong RepVGG có n block như thế thì trong mô hình có tổng cộng 3^n mô hình con nhờ đó mô hình trở nên phức tạp hơn, tổng quát hơn cũng có nghĩa sẽ biểu diễn tốt hơn theo lý thuyết.

![Khối RepVGG với kiến trúc đa nhánh](images/ch2_p32_img1.png)

### Đơn nhánh

Đa nhánh sẽ giúp mô hình chúng ta dễ hội tụ hơn và đạt độ chính xác cao hơn. Nhưng những ưu điểm đó chỉ phát huy tác dụng trong quá trình huấn luyện. Còn khi dùng để inference thì nó lại có một số nhược điểm.

**Thứ nhất: tốc độ.** Nhiều mô hình đa nhánh có FLOPS thấp hơn mô hình VGG rất nhiều nhưng thực tế khi inference lại không nhanh bằng. Ví dụ như VGG-16 có FLOPS gấp 8.4 lần so với mô hình EfficientNet B3 nhưng VGG-16 lại chạy nhanh gấp 1.8 lần trên 1080Ti. Điều đó chứng tỏ FLOPS không phản ánh tất cả yếu tố đóng góp vào tốc độ của một mô hình. Có hai yếu tố ảnh hưởng rất nhiều đến tốc độ tuy nhiên không thể hiện trong FLOPS đó là:

- Chi phí truy cập bộ nhớ (memory access cost)
- Mức độ tính toán song song hóa (degree of parallelism)

Trong trường hợp kiến trúc đa nhánh, thời gian tính toán cho các lớp như cộng hay ghép nối giữa các nhánh không đáng kể, tuy nhiên thời gian truy cập bộ nhớ lại khá đáng kể, đồng thời khả năng song song hóa của kiến trúc đa nhánh cũng kém hơn kiến trúc đơn nhánh. Do đó, kể cả có FLOPS lớn hơn, nhưng các mô hình đơn nhánh lại nhanh hơn rất nhiều.

**Thứ hai: chi phí bộ nhớ.** Kiến trúc đa nhánh không hiệu quả trong sử dụng bộ nhớ vì kết quả của tất cả các nhánh phải được giữ lại cho đến khi thực hiện cộng hoặc ghép các nhánh đó vào làm một. Trong khi đối với kiến trúc đơn nhánh, bộ nhớ lập tức được giải phóng khi tính toán xong, do đó tối ưu được chi phí sử dụng bộ nhớ. Vấn đề liên quan đến chi phí bộ nhớ khá quan trọng trong việc triển khai các mô hình machine learning xuống các thiết bị nhỏ như mobile hay các hệ thống nhúng.

**Thứ ba: linh hoạt.** Cấu trúc đa nhánh thường kém linh hoạt hơn trong việc thiết kế kiến trúc mô hình. Ví dụ như ResNet yêu cầu các khối tích chập phải tổ chức như các khối residual để lớp cuối cùng trong một khối luôn có các tensor cùng kích thước để có thể cộng hoặc ghép nối các nhánh vào với nhau.

## Đi sâu vào RepVGG

Sau khi phân tích các lý do bên trên ta có thể chốt lại là: kiến trúc đa nhánh thì có những điểm tốt cho huấn luyện còn kiến trúc đơn nhánh lại có những điểm tốt cho inference. Từng kiểu lại có cái hay riêng của nó.

Do hai kiến trúc này khác nhau nên để có thể sử dụng tất cả ưu điểm của cả kiến trúc này thì cần đến một kỹ thuật để chuyển đổi các tham số của mô hình này sang mô hình khác. Đây cũng là kỹ thuật chính tạo nên sự khác biệt cho mô hình Re-parameterization.

Khi huấn luyện, một block của RepVGG sẽ có ba nhánh gồm các convolution có kernel 3×3, 1×1 và nhánh identity. Khi inference, một block RepVGG chỉ có 1 convolution 3×3. Tất cả sau lớp conv 3×3, 1×1 hay identity tác giả đều dùng thêm lớp batch normalization. Và đây là cách tác giả chuyển tham số của mô hình khi huấn luyện sang inference.

### Ký hiệu toán học

1. $C_1$: input channel, $C_2$: output channel
2. $M^{(1)} \in \mathbb{R}^{N \times C_1 \times H_1 \times W_1}$: input
3. $M^{(2)} \in \mathbb{R}^{N \times C_2 \times H_2 \times W_2}$: output
4. $W^{(3)} \in \mathbb{R}^{C_2 \times C_1 \times 3 \times 3}$: kernel của conv 3×3
5. $W^{(1)} \in \mathbb{R}^{C_2 \times C_1}$: kernel của conv 1×1
6. $\mu^{(3)}, \sigma^{(3)}, \gamma^{(3)}, \beta^{(3)}$: mean, standard deviation, scaling factor và bias của lớp Batch Norm sau lớp conv 3×3

### Công thức Re-parameterization

Khi inference, batch normalization được tính như sau:

$$\text{bn}(M, \mu, \sigma, \gamma, \beta)_{[:,i,:,:]} = \frac{M_{[:,i,:,:]} - \mu_i}{\sigma_i} \cdot \gamma_i + \beta_i$$

Đặt:

$$W'_{[i,:,:,:]} = \frac{\gamma_i}{\sigma_i} \cdot W_{[i,:,:,:]}$$

$$b'_i = -\frac{\mu_i \gamma_i}{\sigma_i} + \beta_i$$

Khi huấn luyện, output của RepVGG block được tính theo tổng của 3 nhánh:

$$M^{(2)} = \text{bn}(M^{(1)} \ast W^{(3)}, \mu^{(3)}, \sigma^{(3)}, \gamma^{(3)}, \beta^{(3)}) + \text{bn}(M^{(1)} \ast W^{(1)}, \mu^{(1)}, \sigma^{(1)}, \gamma^{(1)}, \beta^{(1)}) + \text{bn}(M^{(1)}, \mu^{(0)}, \sigma^{(0)}, \gamma^{(0)}, \beta^{(0)})$$

Cuối cùng, sau khi padding $W'^{(1)}$ và $W'^{(0)}$ lên kích thước 3×3 (padding bằng 0), ta có:

$$M^{(2)} = M^{(1)} \ast W'^{(1+3+0)} + b'^{(1+3+0)}$$

**Vậy ta hoàn toàn chuyển thành công tham số từ kiến trúc đa nhánh về đơn nhánh.**

## Winograd Convolution

RepVGG chỉ sử dụng kernel 3×3 bởi vì kernel kích thước 3×3 được tối ưu bởi rất nhiều thư viện tính toán hiện đại như NVIDIA cuDNN và Intel MKL trên GPU và CPU.

| Kernel size | Theoretical FLOPs (B) | Time usage (ms) | Theoretical TFLOPS |
|---|---|---|---|
| 1×1 | 420.9 | 84.5 | 9.96 |
| 3×3 | 3788.1 | 198.8 | 38.10 |
| 5×5 | 10522.6 | 2092.5 | 10.57 |
| 7×7 | 20624.4 | 4394.3 | 9.38 |

*Thử nghiệm trên NVIDIA 1080Ti với batch size = 32, số kênh đầu vào = số kênh đầu ra = 2048, độ phân giải = 56×56, stride = 1.*

Theo so sánh trên, có thể thấy về mặt lý thuyết FLOPS của kernel 3×3 gấp nhiều lần so với kernel khác. Tuy nhiên, cũng như phần trên đã chỉ ra, FLOPS không phản ánh hoàn toàn thời gian tính toán thực tế. Do thực hiện phép nhân tốn thời gian rất nhiều hơn phép cộng, nên ta đếm số phép nhân để ước tính chi phí tính toán convolution.

Winograd là một thuật toán có thể tối ưu tính toán của convolution 3×3 được hỗ trợ tại nhiều thư viện như cuDNN hay MKL. Nhờ Winograd, số phép nhân cần tính toán trên kernel 3×3 giảm còn 4/9 so với ban đầu, nhờ đó tốc độ tính toán nhanh hơn rất nhiều so với việc sử dụng kernel 5×5 hay 7×7. Đồng nghĩa, nhờ chỉ việc sử dụng kernel 3×3, RepVGG đã tăng tốc độ đáng kể cho mô hình.
