---
title: "Giải thuật Di truyền và K-means — Tối ưu Anchor trong YOLO"
date: "2023-10-29"
category: "Algorithms"
tags: ["Genetic Algorithm", "K-means", "AutoAnchor", "Optimization", "YOLO"]
readTime: "10 phút đọc"
excerpt: "Giải thuật di truyền và K-means clustering được áp dụng trong AutoAnchor của YOLO để tự động tìm kích thước anchor tối ưu cho từng tập dữ liệu cụ thể."
coverImage: "https://images.unsplash.com/photo-1647356191320-d7a1f80ca777?w=1200&q=80"
featured: false
---

## Giải thuật di truyền và ứng dụng

Giải thuật này chủ yếu dựa trên thuyết tiến hoá của Darwin, mục tiêu của giải thuật này là chọn ra bộ siêu tham số tối ưu cho mô hình, từ đó có thể tăng đáng kể độ chính xác của mô hình. Một mô hình training nhanh hay chậm, kết quả tốt hay không tốt phụ thuộc phần lớn vào siêu tham số đặt cho nó.

## Chọn lọc tự nhiên

Quá trình chọn lọc tự nhiên là một quá trình quan trọng trong giải thuật, ta hãy xem qua nó một chút.

![Quá trình chọn lọc tự nhiên ở hươu cao cổ](images/algo_p126_img1.png)

Hình trên minh họa quá trình chọn lọc tự nhiên đối với loài hươu cao cổ. Không phải tất cả các loài hươu cao cổ đều có chiều dài cổ như nhau, chiều dài cổ của chúng chủ yếu phụ thuộc vào gen. Thức ăn ở chỗ thấp dễ dàng bị các sinh vật khác ăn và cũng dễ dàng bị hết. Nếu thức ăn ở chỗ thấp hết, những con hươu cao cổ có cổ dài hơn sẽ có khả năng sống sót cao hơn do chúng có thể với tới thức ăn. Qua thời gian thì có nhiều hơn những con hươu cao cổ có cổ dài do những con cổ không đủ dài không thể sống sót để sinh sản. Đó là quá trình chọn lọc tự nhiên và thích ứng tiến hóa.

## Giải thuật di truyền

Giải thuật di truyền là một phương pháp tìm kiếm dựa trên kinh nghiệm được lấy cảm hứng từ thuyết tiến hóa tự nhiên của Charles Darwin. Giải thuật này phản ánh quá trình chọn lọc trong tự nhiên, nơi mà những cá thể phù hợp nhất được chọn để sinh sản để tạo ra thế hệ con cháu tiếp theo.

![Sơ đồ mô tả giải thuật di truyền](images/algo_p126_img2.png)

Giải thuật di truyền gồm **5 giai đoạn** chính:

1. Khởi tạo quần thể ban đầu (initial population)
2. Tính điểm phù hợp (fitness score)
3. Chọn lọc (selection)
4. Trao đổi chéo (cross-over)
5. Đột biến (mutation)

Giải thuật kết thúc khi tìm thấy solution đủ tốt hoặc đến một thế hệ nhất định.

### Khởi tạo quần thể ban đầu

![Quá trình khởi tạo quần thể](images/algo_p127_img1.png)

Trước tiên, chúng ta hãy làm quen với 3 khái niệm là: **gen (gene)**, **nhiễm sắc thể (chromosome)**, **quần thể (population)**. Nhiễm sắc thể đóng vai trò như cá thể hươu trong ví dụ ở phần trước. Nhiễm sắc thể là một solution cho bài toán, mỗi nhiễm sắc thể được biểu diễn bởi các gen. Có thể coi giá trị '1' là thể hiện có, '0' là không có một đặc trưng tương ứng với vị trí của ô gen. Ví dụ, ô gen ngoài cùng bên trái là đặc trưng chân dài, ô ngoài cùng bên phải là đặc trưng cổ dài.

Quần thể là tập hợp các nhiễm sắc thể cùng thế hệ. Quần thể ban đầu khởi tạo là thế hệ 0. Thế hệ này sau khi trải qua chọn lọc, trao đổi, đột biến sẽ tạo ra thế hệ 1, thế hệ 1 tạo ra thế hệ 2 và tiếp diễn như vậy. Quần thể ban đầu có thể là ngẫu nhiên hoặc được tạo ra từ một phương pháp khác.

### Tính điểm phù hợp

Trong giải thuật di truyền, **điểm phù hợp (fitness score)** là thước đo dùng để đánh giá chất lượng của một giải pháp (solution). Các giải pháp có điểm phù hợp cao hơn có khả năng được chọn để tạo ra thế hệ tiếp theo cao hơn. Do đó, việc tính toán và đánh giá điểm phù hợp là yếu tố then chốt trong quá trình tìm kiếm giải pháp tối ưu.

### Chọn lọc

Quá trình chọn lọc mô phỏng quá trình chọn lọc tự nhiên, trong đó các cá thể có điểm phù hợp cao có xu hướng được ưu tiên chọn để sinh sản, mặc dù không phải lúc nào chỉ những cá thể tốt nhất cũng được chọn. Các cặp cá thể sẽ được xác định làm bố mẹ dựa trên điểm phù hợp của chúng, từ đó tạo ra các cá thể con cho thế hệ kế tiếp.

### Trao đổi chéo

Trao đổi chéo (crossover) là quá trình mang lại sự đa dạng lớn nhất cho quần thể trong giải thuật di truyền. Cụ thể, với mỗi cặp bố mẹ, một cặp cá thể con được tạo ra thông qua việc trao đổi một đoạn gen giữa nhiễm sắc thể của chúng.

![Quá trình trao đổi chéo giữa cha và mẹ trong 1 đoạn nhiễm sắc thể](images/algo_p128_img1.png)

Khi hai cá thể cha mẹ A1 và A2 tiến hành trao đổi chéo một đoạn nhiễm sắc thể, từ đó có hai cá thể con A5 và A6 được sinh ra, kế thừa các đặc trưng từ cả hai bố mẹ.

![Kết quả của quá trình trao đổi chéo](images/algo_p128_img2.png)

## Ứng dụng trong YOLO

Trong các mô hình từ YOLOv5 trở đi, các mô hình phía sau đã ứng dụng giải thuật di truyền vào mô hình.

### Tiến hoá siêu tham số (Hyperparameter Evolution)

Theo tác giả, các phương pháp truyền thống như grid search gặp nhiều hạn chế do ba nguyên nhân chính:

- **Không gian tìm kiếm rất rộng**, làm cho việc dò tìm trở nên phức tạp.
- **Mối quan hệ giữa các tham số không rõ ràng**, dẫn đến khó xác định được sự tương quan giữa chúng.
- **Chi phí tính toán điểm phù hợp cho từng bộ tham số cao**, làm tăng thời gian xử lý.

Những khó khăn này khiến giải thuật di truyền trở thành một ứng cử viên lý tưởng để tối ưu hóa hyperparameter.

### Quần thể ban đầu

Ta có quần thể ban đầu với các siêu tham số:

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

Ban đầu, quần thể chỉ có duy nhất một cá thể. Nếu ngay từ đầu cá thể khởi tạo đã có điểm phù hợp cao, khả năng sinh ra các thế hệ con có chất lượng vượt trội sẽ tăng lên. Vì vậy, thay vì khởi tạo ngẫu nhiên, các gen của cá thể này được lựa chọn làm nền tảng.

### Điểm phù hợp

Mục tiêu tối ưu hóa là đạt được điểm phù hợp cao. Trong YOLOv5, hàm tính điểm phù hợp được xác định dựa trên sự kết hợp trọng số của các chỉ số: **10% từ mAP@0.5 và 90% từ mAP@0.5:0.95**:

```python
def fitness(x):
    # Tính điểm phù hợp của mô hình dựa trên sự kết hợp của các chỉ số
    w = [0.0, 0.0, 0.1, 0.9]  # trọng số cho [P, R, mAP@0.5, mAP@0.5:0.95]
    return (x[:, :4] * w).sum(1)
```

Trong quá trình tiến hóa, YOLOv5 sử dụng phép đột biến với **xác suất 90% và phương sai 0.04** để tạo ra các cá thể mới từ những cá thể tốt nhất của các thế hệ trước đó. Tác giả khuyến nghị thực hiện tiến hóa trong ít nhất **300 thế hệ** để đạt được kết quả tối ưu.

## Tiến hoá Anchors (Anchors Evolution)

Trong các mô hình YOLO, anchors là các khung dự đoán được định nghĩa sẵn và đóng vai trò làm nền tảng để dự đoán vị trí của đối tượng. Ban đầu, các anchors thường được xác định bằng cách sử dụng thuật toán phân cụm (ví dụ: k-means clustering) trên tập dữ liệu huấn luyện. Tuy nhiên, các giá trị này có thể không tối ưu cho từng bộ dữ liệu cụ thể.

Để cải thiện độ trùng khớp giữa các anchors và các ground-truth boxes, cũng như giảm hiện tượng anchor drift, các nhà nghiên cứu đã áp dụng kỹ thuật tiến hoá anchors bằng giải thuật di truyền. Quá trình này cho phép các anchors tự động "tiến hóa" theo đặc trưng của dữ liệu, từ đó cải thiện hiệu suất của mô hình.

## Thuật toán phân cụm KMeans

k-means là một phương pháp phân cụm rất cổ điển và hiệu quả. Phương pháp này tính toán khoảng cách giữa các mẫu (mức độ tương đồng) để gom những mẫu gần nhau vào cùng một nhóm (cụm). Nó thuộc về lĩnh vực **học không giám sát (unsupervised learning)**.

- **Học có giám sát (supervised learning)**: là quá trình học từ dữ liệu đã có nhãn (phân loại), nhằm mục đích sau này có thể gán nhãn cho dữ liệu ngoài tập huấn luyện.
- **Học không giám sát (unsupervised learning)**: là quá trình học từ dữ liệu không có nhãn để khám phá ra cấu trúc ẩn trong dữ liệu (như phân cụm). Trong phân cụm, một cụm là tập hợp các dữ liệu mà các đối tượng bên trong có tính tương đồng cao, và trung tâm của một cụm (centroid) thường được tính bằng trung bình của tất cả các điểm trong cụm.
- **SSE (Sum of Squared Error)**: được sử dụng để đánh giá chất lượng của mô hình; giá trị SSE càng nhỏ cho thấy các điểm càng gần với trung tâm của cụm, từ đó hiệu quả phân cụm càng tốt.

### Ưu, nhược điểm của KMeans

**Ưu điểm:**

- Không cần dữ liệu huấn luyện có nhãn (học không giám sát).
- Nguyên lý đơn giản và dễ thực hiện.
- Kết quả có khả năng giải thích tốt.

**Nhược điểm:**

- Cần phải thiết lập thủ công giá trị $k$ (số lượng cụm): Trước khi chạy thuật toán, ta phải xác định số lượng cụm dự kiến; nếu $k$ không phù hợp, kết quả sẽ thiếu tính giải thích.
- Có thể hội tụ vào cực tiểu cục bộ.
- Nhạy cảm với các điểm ngoại lai.
- Chỉ áp dụng được với dữ liệu số.

### Các bước thuật toán K-Means

Phương pháp k-means chủ yếu tập trung vào hai vấn đề: (1) Cách biểu diễn khoảng cách giữa các mẫu (ví dụ như sử dụng khoảng cách Euclid); (2) Xác định số lượng cụm cần chia, tức là giá trị $k$.

Thuật toán k-means có các bước cơ bản sau:

**Bước 1**: Thiết lập số cụm $k$ một cách thủ công (ví dụ, giả sử $k = 2$).

**Bước 2**: Trong tập mẫu, chọn ngẫu nhiên $k$ mẫu làm trung tâm ban đầu của các cụm.

![Khởi tạo cụm k ngẫu nhiên và chọn điểm ngẫu nhiên trong dữ liệu](images/algo_p131_img1.png)

**Bước 3**: Tính khoảng cách của mỗi mẫu từ tâm của cụm (ở đây sử dụng khoảng cách Euclid) và sau đó chia mẫu thành các cụm gần nó nhất.

![Các cụm khác nhau được phân biệt bằng các màu sắc khác nhau](images/algo_p132_img1.png)

**Bước 4**: Cập nhật trung tâm của cụm, tính trung bình của tất cả các mẫu trong mỗi cụm làm trung tâm cụm mới.

![Hai ngôi sao nhỏ màu vàng đã di chuyển đến trung tâm cụm tương ứng sau khi tính lại tâm cụm](images/algo_p132_img2.png)

**Bước 5**: Lặp lại các bước từ 3 đến 4 cho đến khi tâm của cụm không thay đổi hoặc thay đổi rất ít, đáp ứng với các tiêu chí đã cho.

![Kết quả cuối cùng sau khi tính hết các điểm và cập nhật lại tâm cụm](images/algo_p133_img1.png)

## BPR (Best Possible Recall)

BPR được định nghĩa là tỉ lệ số lượng hộp ground-truth mà bộ phát hiện có thể recall tối đa chia cho tổng số hộp ground-truth. Một hộp ground-truth được coi là đã được recall nếu hộp đó được gán cho ít nhất một mẫu trong quá trình huấn luyện.

$$\text{BPR} = \frac{\text{Số lượng ground-truth có thể được recall tối đa}}{\text{Tổng số ground-truth}}$$

Giá trị BPR tối ưu có giá trị cao nhất là 1, càng lớn càng tốt. Khi BPR recall đạt hoặc vượt qua **0.98**, không cần cập nhật thêm; nếu BPR recall nhỏ hơn 0.98, ta cần sử dụng thuật toán k-means kết hợp với giải thuật tiến hóa di truyền để lựa chọn các anchors phù hợp hơn với tập dữ liệu.

## Whitening và Chuẩn Hóa Dữ Liệu

Mục đích của quá trình **whitening** là loại bỏ những thông tin dư thừa trong dữ liệu đầu vào. Giả sử dữ liệu đầu vào là hình ảnh, do các pixel liền kề có sự tương quan mạnh, nên dữ liệu huấn luyện có thể chứa nhiều thông tin dư thừa. Quá trình whitening giúp giảm thiểu sự dư thừa này. Sau khi xử lý, dữ liệu mới $X'$ sẽ thỏa mãn hai đặc tính:

1. Mối tương quan giữa các đặc trưng được giảm thiểu.
2. Tất cả các đặc trưng có phương sai bằng 1.

Một cách phổ biến để thực hiện whitening là chuẩn hóa từng đặc trưng bằng cách chia cho độ lệch chuẩn của nó. Ví dụ, khi sử dụng hàm `scipy.cluster.vq.kmeans()`, dữ liệu đầu vào cần phải được whitening. Do đó, các anchors cũng cần được chuẩn hóa theo cùng phương pháp, và số lượng $k$ cho anchors cần được thiết lập dựa trên độ lệch chuẩn của dữ liệu.

## Chi tiết của Auto-Anchors

Quá trình tối ưu anchors trong YOLOv5 được triển khai qua các bước chính sau:

1. **Kiểm tra thứ tự anchors**: Hàm kiểm tra thứ tự (`check_anchor_order`) đảm bảo rằng thứ tự của các anchors tương ứng với stride của các feature map là đồng nhất. Nếu thứ tự không đúng, anchors sẽ được đảo ngược để phù hợp, nhằm đảm bảo rằng diện tích trung bình của anchors trên mỗi layer được tính đúng.

2. **Đánh giá chất lượng anchors theo BPR**: Hàm (`check_anchors`) sử dụng chỉ số BPR để đo lường khả năng recall tối đa của bộ phát hiện đối với các hộp ground-truth. Nếu BPR đạt hoặc vượt ngưỡng (ví dụ, 0.98), thì anchors hiện tại được coi là đủ tốt; nếu không, cần tiến hành cập nhật.

3. **Tối ưu anchors bằng k-means và giải thuật tiến hóa di truyền**: Hàm cốt lõi (`kmean_anchors`) thực hiện việc:
   - Thu thập các kích thước (chiều rộng và chiều cao) của các bounding box trong tập dữ liệu sau khi đã điều chỉnh kích thước ảnh.
   - Áp dụng bước tiền xử lý (whitening) để giảm bớt sự tương quan giữa các đặc trưng và chuẩn hóa dữ liệu.
   - Sử dụng k-means clustering để tính toán ra các anchors ban đầu.
   - Áp dụng giải thuật tiến hóa di truyền (mutation) trên kết quả của k-means để tinh chỉnh anchors; nếu kết quả sau mutation cho hiệu suất (theo hàm đo fitness của anchors) cải thiện, thì cập nhật anchors, ngược lại bỏ qua.

Quá trình này được lặp lại qua nhiều thế hệ nhằm tìm ra tập anchors tối ưu, phù hợp nhất với đặc thù của tập dữ liệu.

## Giải thuật Re-parameterization

Để hiểu được phần Giải thuật Re-parameterization, hãy xem lại ý tưởng của RepVGG. Trong YOLO, kỹ thuật Re-param được áp dụng trong lúc inference để hợp nhất lớp Convolution (Conv) và Batch Normalization (BN) thành một lớp duy nhất, giúp tăng tốc quá trình suy diễn. Trong quá trình huấn luyện, hai lớp Conv và BN được giữ riêng biệt; tuy nhiên, khi inference, các tham số của BN sẽ được gộp vào trọng số và bias của lớp Conv.

![Re-parameterization trong YOLOv7](images/algo_p134_img1.png)

Cụ thể, với một mini-batch $B$ gồm $m$ mẫu, ta tính trung bình và phương sai của mỗi kênh theo:

$$\mu_B = \frac{1}{m}\sum_{i=1}^{m} x_i, \quad \sigma^2_B = \frac{1}{m}\sum_{i=1}^{m}(x_i - \mu_B)^2$$

Sau đó, mỗi phần tử được chuẩn hóa trên từng kênh:

$$\hat{x}_i^{(k)} = \frac{x_i^{(k)} - \mu_B^{(k)}}{\sqrt{\sigma_B^{(k)}}}$$

và được điều chỉnh bởi hai tham số học được $\gamma^{(k)}$ và $\beta^{(k)}$ để tạo ra đầu ra:

$$y_i^{(k)} = \gamma^{(k)} \cdot \hat{x}_i^{(k)} + \beta^{(k)}$$

Để hợp nhất lớp Conv và BN, ta tính trọng số và bias mới cho lớp Conv theo công thức:

$$W'_i = \frac{\gamma_i}{\sigma_i} W_i, \quad b'_i = -\frac{\gamma_i \mu_i}{\sigma_i} + \beta_i$$

Như vậy, trong lúc inference, thay vì thực hiện hai phép tính riêng biệt (Conv và BN), mô hình chỉ cần thực hiện phép nhân Conv với trọng số $W'$ và bias $b'$, từ đó giảm thiểu tính toán và tăng tốc độ suy diễn.
