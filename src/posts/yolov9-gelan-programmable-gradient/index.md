---
title: "YOLOv9 — GELAN và Programmable Gradient Information"
date: "2025-05-16"
category: "Object Detection"
tags: ["YOLOv9", "GELAN", "PGI", "RepConvN", "Information Bottleneck", "Object Detection"]
readTime: "11 phút đọc"
excerpt: "YOLOv9 (2024) — giải quyết vấn đề mất thông tin qua các lớp deep network bằng PGI (Programmable Gradient Information) và GELAN (Generalized ELAN), đạt AP vượt trội với ít tham số hơn."
coverImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&q=80"
featured: false
---

## Tổng quan về YOLOv9

YOLOv9 được công bố chính thức tại hội thảo ECCV 2024 bởi cùng nhóm tác giả của YOLOv4, YOLOR và YOLOv7. Vào thời điểm ra mắt, nó vượt trội tất cả các bộ phát hiện đối tượng hiện có về cả tốc độ lẫn độ chính xác trong dải từ 5 FPS đến 160 FPS, duy trì khả năng phát hiện đối tượng thời gian thực — đặc trưng nổi bật của dòng YOLO.

Kế thừa phương pháp từ YOLOv4 và YOLOv7, YOLOv9 chỉ được huấn luyện trên tập dữ liệu MS COCO mà không sử dụng backbone được pre-train từ trước.

YOLOv9 đề xuất ba cải tiến chính:

1. **Backbone mới GELAN (Generalized-ELAN)** được thiết kế để tối ưu hóa đồng thời tham số mô hình, độ phức tạp tính toán, độ chính xác và tốc độ suy luận.
2. **Chiến lược PGI (Programmable Gradient Information)** sử dụng các nhánh phụ đảo ngược để tạo gradient đáng tin cậy trong quá trình huấn luyện.
3. **Bộ kỹ thuật tối ưu hóa nâng cao (advanced bag-of-freebies)** giúp cải thiện độ chính xác mà không ảnh hưởng đến hiệu suất triển khai.

![Kiến trúc mạng YOLOv9](images/yolo_p107_img1.png)

## Một số định nghĩa nền tảng

### Information Bottleneck (IB)

Trước khi đi sâu vào YOLOv9, ta cần làm rõ một số định nghĩa nền tảng của nó.

Hẳn mọi người có nhớ phần bottleneck 1×1 trong CSPBlock, nó giúp dùng để giảm chiều channel hay chiều sâu của một layers mà không làm mất nhiều thông tin. Có một vài câu hỏi đặt ra ở đây:

- Tại sao tích chập 1×1 lại không làm mất thông tin?
- Tại sao không sử dụng tích chập 3×3 để giảm thay cho tích chập 1×1?

Quan sát vào công thức mô tả sự suy giảm thông tin qua các lớp trong mạng nơ-ron:

$$I(X, X) \geq I(X, f_\theta(X)) \geq I(X, g_\phi(f_\theta(X)))$$

Trong đó:

- $I$: Hàm đo lường độ tương đồng giữa hai nguồn thông tin.
- $f, g$: Các hàm biến đổi (biểu diễn các tầng của mạng nơ-ron).
- $\theta$: Tham số của hàm $f$.
- $\phi$: Tham số của hàm $g$.

![Thông tin qua các tầng tích chập 3×3 sẽ mất nhiều thông tin hơn so với 1×1](images/yolo_p108_img1.png)

Dấu "$\geq$" trong công thức phản ánh rằng khi thông tin đi qua một lớp, nó sẽ bị suy hao ít nhiều. Khi số lượng lớp tăng lên, mức độ suy hao thông tin cũng tăng theo. Mạng càng sâu, thông tin ban đầu càng có nguy cơ mất đi nhiều hơn.

Về mặt toán học, trong mạng nơ-ron tích chập, kích thước đầu ra của một tầng tích chập được tính theo công thức:

$$\text{Output\_size} = \frac{\text{Input\_size} - \text{Kernel\_size} + 2 \times \text{Padding}}{\text{Stride}} + 1$$

Giả sử đầu vào có kích thước 16×16×100. Khi áp dụng bottleneck 3×3×100 với padding bằng 0 và stride bằng 1:

$$\frac{16 - 3 + 2 \times 0}{1} + 1 = 14$$

tức là đầu ra có kích thước 14×14×100. Trong khi đó, nếu sử dụng bottleneck 1×1×100:

$$\frac{16 - 1 + 2 \times 0}{1} + 1 = 16$$

vậy đầu ra vẫn giữ nguyên kích thước 16×16×100. Từ đây, có thể thấy rằng bottleneck 3×3 làm giảm kích thước không gian, dẫn đến mất mát nhiều thông tin hơn so với bottleneck 1×1.

### Hàm đảo ngược

Hàm đảo ngược là một hàm có thể phục hồi lại dữ liệu gốc sau khi đã qua một phép biến đổi. Nếu một hàm $r$ có một hàm biến đổi ngược $v$, ta gọi hàm đó là hàm có thể đảo ngược:

$$X = v_\zeta(r_\psi(X))$$

Trong đó $r_\psi$ là hàm biến đổi với tham số $\psi$, $v_\zeta$ là hàm ngược của $r_\psi$ với tham số $\zeta$.

Về mặt mô hình, một số mô hình như **PreAct ResNet** được coi là hàm biến đổi ngược vì thiết kế của nó duy trì thông tin đầu vào gốc xuyên suốt quá trình truyền qua các lớp. Trong PreAct ResNet, các kết nối dư (residual connections) đảm bảo rằng đầu vào của một lớp được thêm trực tiếp vào kết quả của hàm biến đổi tại lớp đó trước khi kích hoạt.

## Kiến trúc mạng

### Một số Block sử dụng trong YOLOv9

**Lớp tích chập**

Trong khối tích chập, gồm một số khối như Conv2d dùng để trích xuất đặc trưng, BatchNorm2D dùng để chuẩn hoá các thông tin và một hàm phi tuyến SiLU để tăng khả năng biểu diễn của mô hình.

![Cấu tạo khối tích chập trong YOLOv9](images/yolo_p110_img1.png)

Hàm SiLU được định nghĩa bởi công thức:

$$\text{SiLU}(x) = x \cdot \sigma(x) = x \cdot \frac{1}{1 + e^{-x}}$$

Đạo hàm của SiLU có thể được tính bằng cách sử dụng quy tắc đạo hàm của tích:

$$\frac{d}{dx}\text{SiLU}(x) = \sigma(x) + x \cdot \sigma(x) \cdot (1 - \sigma(x))$$

Điều này cho thấy đạo hàm của SiLU luôn dương, giúp quá trình lan truyền ngược (backpropagation) không gặp vấn đề tiêu biến gradient như ReLU.

![Cấu tạo khối tích chập với hàm SiLU](images/yolo_p111_img1.png)

![Hàm SiLU và hàm ReLU so sánh](images/yolo_p111_img2.png)

**So sánh với ReLU**

ReLU được định nghĩa là:

$$\text{ReLU}(x) = \max(0, x)$$

với đạo hàm:

$$\frac{d}{dx}\text{ReLU}(x) = \begin{cases} 1, & x > 0 \\ 0, & x < 0 \end{cases}$$

Nhược điểm lớn của ReLU là gradient bằng 0 khi $x < 0$, dẫn đến vấn đề ReLU chết (dead ReLU), khi các nơ-ron không cập nhật được trọng số do gradient bằng 0. Ngược lại, SiLU có đặc tính mượt và không cắt đột ngột ở $x = 0$, giúp duy trì gradient trong toàn bộ miền giá trị.

**ADown**

Lớp ADown được sử dụng để giảm kích thước (downsample) các đầu vào hình ảnh thông qua các phép biến đổi. Lớp này nhận đầu vào với số kênh là $c_1$ và giảm số kênh đó xuống $c_2$. Cấu trúc của ADown bao gồm hai nhánh hoạt động trên các phần khác nhau của đầu vào.

![Cấu trúc lớp ADown](images/yolo_p112_img1.png)

Nhánh thứ nhất ($x_1$) áp dụng phép tích chập 2D với kernel kích thước 3×3 để giảm độ phân giải không gian của ảnh, thông qua hàm Conv với stride 2 và padding 1. Nhánh thứ hai ($x_2$) áp dụng phép pooling tối đa (max_pool2d) với kích thước kernel 3×3 và stride 2 để giảm kích thước, sau đó tiếp tục qua một phép tích chập với kernel 1×1 nhằm thay đổi số kênh đầu ra. Cuối cùng, hai nhánh này được gộp lại bằng hàm torch.cat.

**RepConvN (Re-param Convolution)**

Block RepConvN là một lớp tích chập được thiết kế với khả năng tái tham số hóa (re-parameterization) vừa học được đặc trưng, cho phép sử dụng cấu trúc mạng phức tạp trong giai đoạn huấn luyện nhưng sau đó chuyển đổi thành một cấu trúc đơn giản hơn cho giai đoạn suy luận.

![Cấu trúc khối RepConvN](images/yolo_p113_img1.png)

Trong quá trình huấn luyện, block này sử dụng hai nhánh tích chập song song: một nhánh có kernel 3×3 và một nhánh có kernel 1×1, cùng với một kết nối tắt thông qua batch normalization. Sau khi hoàn tất quá trình huấn luyện, lớp này hợp nhất các nhánh và batch normalization thành một lớp tích chập duy nhất thông qua phương pháp fuse_convs.

**RepNBottleneck**

Về cơ bản lớp RepNBottleneck giúp cải thiện khả năng học và suy luận trong mạng nơ-ron bằng cách sử dụng kiến trúc bottleneck kết hợp với tái tham số hóa. Nó cho phép duy trì thông tin qua các lớp nhờ kết nối tắt, từ đó giảm thiểu hiện tượng mất mát thông tin trong mạng sâu.

![Cấu trúc khối RepNBottleneck](images/yolo_p113_img2.png)

**RepNCSP (Re-param Cross Stage Partial)**

Trong lớp RepNCSP, đầu vào $c_1$ được chia thành hai nhánh thông qua hai lớp tích chập ($cv_1$ và $cv_2$) với kích thước kernel 1×1, mỗi nhánh chuyển đổi đầu vào thành số kênh ẩn $c\_$. Sau đó, một chuỗi các bottleneck được áp dụng lên đầu ra của $cv_1$. Cuối cùng, các đầu ra từ nhánh của $cv_1$ và $cv_2$ được kết hợp lại và đưa vào một lớp tích chập cuối cùng ($cv_3$) để chuyển đổi về số kênh đầu ra $c_2$.

### Backbone — GELAN

Tương tự như các mô hình tiền nhiệm của nó, YOLOv9 sử dụng Backbone dùng để trích xuất thông tin từ bức ảnh đầu vào. Thay vì sử dụng ELAN như YOLOv7, YOLOv9 cải tiến mạng ELAN và E-ELAN thành một backbone mới có tên là **Generalized-ELAN (GELAN)**.

Về cơ bản, GELAN là sự CSP hoá mạnh mẽ hơn nữa module trước đó là ELAN.

![Cấu trúc tổng quan của GELAN](images/yolo_p114_img1.png)

![So sánh GELAN với các backbone](images/yolo_p114_img2.png)

GELAN thừa hưởng ý tưởng từ CSPNet và ELAN:

- **CSPNet (Cross Stage Partial Network)** có cấu trúc khá tối ưu khi chia quá trình huấn luyện mạng thành các giai đoạn riêng biệt với việc sử dụng kết nối dư một phần giữa các giai đoạn. Cấu trúc này giúp CSPNet tăng cường khả năng truyền gradient hiệu quả, giảm hiện tượng mất gradient khi mạng trở nên sâu hơn, đồng thời giảm chi phí tính toán.
- **ELAN (Efficient Layer Aggregation Network)** có cấu trúc tập trung vào việc tích hợp và tổng hợp thông tin từ nhiều lớp khác nhau, tối ưu hóa việc truyền gradient qua toàn bộ các lớp của mạng. ELAN đảm bảo rằng các đặc trưng quan trọng từ các lớp nông không bị mất khi mạng trở nên sâu hơn.

Do đó GELAN được thừa hưởng mọi ưu điểm từ cả CSPNet và ELAN — vừa tối ưu hóa việc truyền gradient qua các giai đoạn nhờ CSPNet, vừa tối ưu hóa việc tích hợp thông tin từ các lớp khác nhau nhờ ELAN.

Chi tiết hơn, về mặt cấu trúc, module GELAN bao gồm nhiều lớp RepNCSP, thường là 4:

![Cấu trúc khối RepNCSPELAN4 - GELAN](images/yolo_p115_img1.png)

![So sánh GELAN với các backbone khác](images/yolo_p116_img1.png)

### Neck

Sau khi đi qua backbone, các đặc trưng trích xuất từ nhiều mức độ khác nhau được gửi đến Neck để hợp nhất và xử lý thêm, hoặc chuyển sang Auxiliary (nhánh phụ) để hỗ trợ trong quá trình dự đoán.

![Cấu trúc Neck của YOLOv9](images/yolo_p116_img2.png)

Sau đó, các khối RepNCSP và CBL được sử dụng để xử lý và giữ lại các đặc trưng tốt hơn và đồng thời cũng sử dụng mô-đun SPPF (Spatial Pyramid Pooling Fast) để tạo thêm thông tin đa tỷ lệ.

**Spatial Pyramid Pooling**

Trong object detection, Spatial Pyramid Pooling (SPP) là một kỹ thuật cho phép chuyển đổi bản đồ đặc trưng có kích thước biến đổi thành vector đặc trưng có độ dài cố định thông qua việc chia bản đồ thành các vùng con với tỷ lệ khác nhau (ví dụ: 1×1, 2×2, 4×4, ...) và áp dụng phép pooling trên từng vùng. Kỹ thuật này giúp mô hình xử lý ảnh với kích thước ban đầu khác nhau mà không cần phải resize.

![Cấu trúc Spatial Pyramid Pooling của YOLOv9](images/yolo_p117_img1.png)

**SPPELAN**

Để cải thiện khả năng tổng hợp đặc trưng đa tỷ lệ, YOLOv9 đề xuất ra một mạng mới là sự kết hợp giữa SPP và ELAN của YOLOv7.

![Cấu trúc SPPELAN của YOLOv9](images/yolo_p117_img2.png)

Lớp SPPELAN nhận ba tham số đầu vào: $c_1$ (số kênh đầu vào), $c_2$ (số kênh đầu ra) và $c_3$ (số kênh trung gian). Cấu trúc mạng bao gồm một lớp tích chập với kernel 1×1 ($cv_1$) để giảm số kênh đầu vào xuống $c_3$, sau đó lớp áp dụng ba lớp pooling (SP) với kernel 5×5, trong đó mỗi lớp thực hiện phép max pooling. Cuối cùng, một lớp tích chập 1×1 ($cv_5$) kết hợp tất cả các đặc trưng.

**Path Aggregation Network**

Tương tự như các phiên bản YOLO trước, YOLOv9 cũng sử dụng mạng PAN để trích xuất ra các kích thước khác nhau.

![Cấu trúc PAN của YOLOv9](images/yolo_p118_img1.png)

## Auxiliary — Programmable Gradient Information (PGI)

Từ YOLOv7, ta có một khái niệm mới là Auxiliary Head. Về cơ bản, Auxiliary Head được sử dụng trong quá trình training giúp tăng cường khả năng trích xuất thông tin quan trọng nhưng trong quá trình Inference thì không cần Auxiliary Head để tăng tốc quá trình dự đoán.

Còn trong YOLOv9, một **nhánh đảo ngược thứ cấp** được đề xuất để tạo ra các gradient đáng tin cậy và cập nhật các tham số mạng. Mục tiêu của tác giả là sử dụng kiến trúc có thể đảo ngược để có được gradient đáng tin cậy.

![Auxiliary Head trong YOLOv9 với nhánh đảo ngược thứ cấp](images/yolo_p119_img1.png)

Các tính năng sâu của nhánh chính đã mất thông tin quan trọng do tắc nghẽn thông tin sẽ có thể nhận được thông tin gradient đáng tin cậy từ nhánh đảo ngược thứ cấp. Thông tin gradient này sẽ thúc đẩy học tham số để giúp trích xuất thông tin chính xác và quan trọng.

Cách tiếp cận được đề xuất trong bài báo này không buộc nhánh chính phải giữ lại thông tin gốc hoàn chỉnh, mà thay vào đó cập nhật thông tin gốc bằng cách tạo ra các gradient hữu ích thông qua cơ chế giám sát phụ trợ. Ưu điểm của thiết kế này là phương pháp được đề xuất cũng có thể được áp dụng cho các mạng nông. Vì nhánh đảo ngược thứ cấp có thể bị loại bỏ trong giai đoạn suy luận, công suất suy luận của mạng gốc có thể được bảo toàn.

## Composite Backbone

Composite Backbone là một kiến trúc kết hợp nhiều mạng nền tảng (backbone) khác nhau để tận dụng các ưu điểm của từng mạng trong việc trích xuất đặc trưng. Thay vì chỉ sử dụng một mô hình backbone duy nhất như ResNet hay CSPNet, Composite Backbone kết hợp các tầng hoặc nhánh từ nhiều mạng khác nhau.

![Khối Composite Backbone](images/yolo_p120_img1.png)

Dựa trên ý tưởng Composite Backbone đó, chúng ta có **CBLinear** và **CBFuse**:

- **CBLinear:** Lớp này hoạt động như một lớp phân tách (split) các kênh đầu ra của một tầng mạng thành nhiều nhánh khác nhau. Khi nhận một đầu vào, nó thực hiện phép tích chập trên dữ liệu đầu vào và chia đầu ra thành nhiều phần dựa trên tham số $c_{2s}$ (số lượng kênh của từng nhánh con).

![Khối Composite Backbone Linear](images/yolo_p120_img2.png)

- **CBFuse:** Lớp CBFuse chịu trách nhiệm hợp nhất (fuse) các đầu ra từ nhiều tầng khác nhau. Nó thực hiện việc nội suy (interpolate) các đầu ra từ các tầng trước về cùng kích thước không gian của tầng cuối cùng, sau đó cộng dồn tất cả các đầu ra lại với nhau.

![Khối Composite Backbone Fuse](images/yolo_p121_img1.png)

## Head

Tương tự với các phiên bản khác, YOLOv9 sử dụng YOLOR để làm head, tích hợp Implicit Knowledge (như đã mô tả trong phần YOLOR).

## Các phiên bản YOLOv9

| Model | Test Size | APval | AP50val | AP75val | Params. | FLOPs |
|-------|-----------|-------|---------|---------|---------|-------|
| YOLOv9-T | 640 | 38.3% | 53.1% | 41.3% | 2.0M | 7.7G |
| YOLOv9-S | 640 | 46.8% | 63.4% | 50.7% | 7.1M | 26.4G |
| YOLOv9-M | 640 | 51.4% | 68.1% | 56.1% | 20.0M | 76.3G |
| YOLOv9-C | 640 | 53.0% | 70.2% | 57.8% | 25.3M | 102.1G |
| YOLOv9-E | 640 | 55.6% | 72.8% | 60.6% | 57.3M | 189.0G |

**YOLOv9-T** là phiên bản nhẹ nhất, được thiết kế để hoạt động trên các thiết bị có tài nguyên hạn chế. **YOLOv9-S** cung cấp sự cân bằng giữa hiệu suất và độ chính xác. **YOLOv9-M** hướng đến các ứng dụng đòi hỏi độ chính xác cao hơn. **YOLOv9-C** cung cấp hiệu suất vượt trội với khả năng nhận diện đối tượng ở mức độ chính xác cao. **YOLOv9-E** là phiên bản mạnh mẽ nhất, được thiết kế cho các ứng dụng yêu cầu độ chính xác cực cao.

## Ưu, nhược điểm

### Ưu điểm

- **Giải quyết vấn đề Information Bottleneck:** PGI cung cấp gradient đáng tin cậy qua nhánh đảo ngược thứ cấp, giúp các lớp sâu học hiệu quả hơn mà không bị mất thông tin.
- **GELAN kế thừa ưu điểm kép từ CSPNet và ELAN:** Vừa tối ưu hóa truyền gradient (CSPNet) vừa tối ưu tích hợp thông tin đa tầng (ELAN).
- **RepConvN** cho phép sử dụng cấu trúc phức tạp trong training, sau đó fuse thành cấu trúc đơn giản cho inference — không tốn chi phí ở giai đoạn suy luận.
- **Hiệu suất state-of-the-art** tại thời điểm ra mắt với ít tham số hơn nhiều so với các detector cùng class.
- **Composite Backbone** linh hoạt trong việc kết hợp các đặc trưng từ nhiều nguồn.

### Nhược điểm

- **Complexity của PGI:** Việc thiết kế và điều chỉnh nhánh đảo ngược thứ cấp đòi hỏi hiểu biết sâu về lý thuyết thông tin và kiến trúc mạng đảo ngược.
- **Thời gian huấn luyện lâu hơn** do phải tính gradient cho cả nhánh chính và nhánh phụ đảo ngược.
- **Không có hỗ trợ chính thức từ framework lớn:** So với YOLOv8 của Ultralytics, YOLOv9 thiếu hệ sinh thái công cụ phong phú.
- Việc loại bỏ Auxiliary Head trong inference cần bước xử lý riêng, phức tạp hơn so với các mô hình one-head thông thường.
