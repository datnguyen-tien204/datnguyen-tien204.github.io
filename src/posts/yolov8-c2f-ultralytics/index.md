---
title: "YOLOv8 — C2f Module và Anchor-free Ultralytics"
date: "2025-04-08"
category: "Object Detection"
tags: ["YOLOv8", "C2f", "SPPF", "Anchor-free", "Ultralytics", "Object Detection"]
readTime: "10 phút đọc"
excerpt: "YOLOv8 (2023, Ultralytics) — tiến hóa từ YOLOv5 với C2f block thay C3, anchor-free head, SPPF, hỗ trợ detection/segmentation/pose/classification — framework all-in-one cho computer vision."
coverImage: "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=1200&q=80"
featured: false
---

## Tổng quan về YOLOv8

YOLOv8 được ra mắt vào ngày 10 tháng 1 năm 2023. YOLOv8 không có bài báo nên khá khó trong việc khám phá sâu mô hình này. Nó được xây dựng dựa trên mô hình YOLOv5 tiền nhiệm và kế thừa các ưu điểm và cũng khắc phục các nhược điểm từ các mô hình YOLO trước đó.

## Kiến trúc mạng

Cũng như các mạng YOLO trước đó, YOLOv8 cũng gồm 3 phần là Backbone, Neck và Head.

![Cấu trúc YOLOv8](images/yolo_p96_img1.png)

## Một số block sử dụng trong YOLOv8

### Convolutional Block (Conv Block)

Đây là khối cơ bản nhất trong kiến trúc, bao gồm các thành phần chính: lớp Conv2d, lớp BatchNorm2d và hàm kích hoạt SiLU.

![Cấu tạo khối tích chập trong YOLOv8](images/yolo_p97_img1.png)

**Lớp Conv2d**

Tích chập (Convolution) là một phép toán toán học bao gồm việc trượt một ma trận nhỏ (gọi là kernel hoặc filter) trên dữ liệu đầu vào, thực hiện phép nhân từng phần tử và tính tổng để tạo ra một feature map. Ký hiệu "2D" trong Conv2D cho biết phép tích chập được áp dụng trên hai chiều không gian, thường là chiều cao và chiều rộng.

Các tham số chính:
- **k:** Số lượng bộ lọc (filters) hoặc kernel. Đây là độ sâu của đầu ra, mỗi bộ lọc chịu trách nhiệm phát hiện các đặc trưng khác nhau trong đầu vào.
- **s:** Bước trượt (stride). Đây là kích thước bước mà bộ lọc trượt trên đầu vào. Bước trượt lớn hơn sẽ giảm kích thước không gian của đầu ra.
- **p:** Đệm (padding). Đệm là việc thêm viền các giá trị 0 xung quanh đầu vào. Điều này giúp bảo toàn thông tin không gian.
- **c:** Số lượng kênh trong đầu vào. Ví dụ, với hình ảnh RGB, $c = 3$.

**Lớp BatchNorm2d**

Chuẩn hóa theo lô (Batch Normalization) là một kỹ thuật được sử dụng trong các mạng nơ-ron sâu nhằm cải thiện tính ổn định và tốc độ hội tụ khi huấn luyện. Nó đảm bảo rằng các giá trị qua mạng không quá lớn hoặc quá nhỏ, giúp tránh các vấn đề trong quá trình huấn luyện.

**Hàm kích hoạt SiLU**

SiLU (Sigmoid Linear Unit) là một hàm kích hoạt được sử dụng trong các mạng nơ-ron, còn được gọi là hàm kích hoạt Swish. Hàm kích hoạt SiLU được định nghĩa như sau:

$$\text{SiLU}(x) = x \cdot \sigma(x)$$

trong đó $\sigma(x)$ là hàm sigmoid:

$$\sigma(x) = \frac{1}{1 + e^{-x}}$$

Đặc điểm nổi bật của SiLU là nó cho phép gradient mượt mà, điều này có lợi trong quá trình huấn luyện mạng nơ-ron. Gradient mượt mà giúp tránh các vấn đề như gradient biến mất (vanishing gradients), vốn có thể cản trở quá trình học của các mạng nơ-ron sâu.

### BottleNeck Block

Khối bottleneck bao gồm một Conv Block kèm theo một kết nối tắt (shortcut connection). Nếu shortcut=true, kết nối tắt sẽ được triển khai trong khối bottleneck. Ngược lại, đầu vào sẽ được truyền qua hai Conv Blocks liên tiếp.

**Kết nối tắt (Shortcut Connection)**

Kết nối tắt, còn được gọi là kết nối bỏ qua (skip connection) hoặc kết nối dư (residual connection), là một kết nối trực tiếp bỏ qua một hoặc nhiều tầng trong mạng. Nó cho phép gradient truyền qua mạng dễ dàng hơn trong quá trình huấn luyện, từ đó giải quyết vấn đề gradient biến mất (vanishing gradient problem).

![Bên trái: Dùng kết nối tắt giúp kết hợp thông tin tốt hơn. Bên phải: Bỏ kết nối tắt giúp tăng tốc quá trình suy luận](images/yolo_p98_img1.png)

![Cấu tạo khối BottleNeck](images/yolo_p98_img2.png)

**Vấn đề gradient biến mất (Vanishing Gradient Problem)**

Vấn đề gradient biến mất là một thách thức nảy sinh trong quá trình huấn luyện các mạng nơ-ron sâu. Vấn đề này xảy ra khi gradient của hàm mất mát đối với các tham số (trọng số) của mạng trở nên cực kỳ nhỏ khi được lan truyền ngược từ tầng đầu ra về tầng đầu vào trong quá trình huấn luyện. Kết nối tắt là một giải pháp quan trọng giúp giảm thiểu vấn đề này.

### C2f Block

Khối C2f bao gồm một khối tích chập, sau đó feature map kết quả sẽ được chia tách. Một feature map đi vào khối Bottleneck trong khi bản đồ còn lại đi trực tiếp vào khối Concat (kết hợp). Trong khối C2f, số lượng khối Bottleneck được sử dụng được xác định bởi tham số `depth_multiple` của mô hình. Cuối cùng, feature map từ khối bottleneck và feature map đã được chia tách được ghép lại và đưa vào một khối tích chập cuối cùng.

![Cấu tạo khối C2f trong YOLOv8](images/yolo_p99_img1.png)

### Spatial Pyramid Pooling Fast (SPPF) Block

Khối SPPF bao gồm một khối tích chập theo sau ba lớp MaxPool2d. Mỗi feature map kết quả từ lớp MaxPool2d sau đó được nối lại ở cuối và truyền qua một khối tích chập.

**Ý tưởng cơ bản của Spatial Pyramid Pooling**

Ý tưởng cơ bản đằng sau Spatial Pyramid Pooling là chia ảnh đầu vào thành một lưới và thực hiện pooling trên các đặc trưng của mỗi ô lưới một cách độc lập, cho phép mạng xử lý các ảnh có kích thước khác nhau một cách hiệu quả. Về cơ bản, Spatial Pyramid Pooling giúp các mạng nơ-ron làm việc với các ảnh có độ phân giải khác nhau bằng cách thu thập thông tin đa tỷ lệ thông qua các phép toán pooling ở các mức độ chi tiết khác nhau.

![Cấu tạo khối SPPF](images/yolo_p100_img1.png)

**SPP-Fast**

Mặc dù SPP mang lại nhiều lợi thế, nhưng nó có thể tốn kém về mặt tính toán. SPP-Fast giải quyết vấn đề này bằng cách sử dụng một sơ đồ pooling đơn giản hơn. Thay vì sử dụng nhiều mức độ pooling với các kích thước kernel khác nhau, SPP-Fast có thể sử dụng một kernel kích thước cố định duy nhất cho việc pooling, giúp giảm số phép toán cần thiết.

**Lớp MaxPool2d**

Các lớp pooling được sử dụng để giảm kích thước không gian của khối lượng đầu vào. Max pooling là một loại phép toán pooling đặc biệt, trong đó, đối với mỗi vùng trong tensor đầu vào, chỉ giá trị lớn nhất được giữ lại và các giá trị còn lại bị loại bỏ.

### Detect Block

Khối Detect chịu trách nhiệm phát hiện các đối tượng. Khác với các phiên bản trước của YOLO, YOLOv8 là một mô hình không sử dụng anchor (anchor-free model), có nghĩa là nó dự đoán trực tiếp trung tâm của một đối tượng thay vì dự đoán độ lệch từ một hộp anchor đã biết. Phát hiện không sử dụng anchor giảm số lượng dự đoán hộp, giúp tăng tốc các bước hậu xử lý phức tạp.

![Khối Detect dùng để phân loại và tính Loss trước khi trả ra đầu ra](images/yolo_p100_img2.png)

Khối Detect chứa hai nhánh. Nhánh đầu tiên dành cho dự đoán hộp giới hạn (bounding box predictions) và nhánh thứ hai dành cho dự đoán lớp (class predictions). Cả hai nhánh đều chứa hai khối tích chập theo sau một lớp Conv2d duy nhất.

## Backbone

Nhìn mặt tổng quan, mạng xương sống (backbone) của YOLOv8 được xây dựng dựa trên mạng EfficientNet, sử dụng chiến lược mở rộng cân bằng độ rộng, độ sâu và độ phân giải của mạng.

YOLOv8 sử dụng EfficientNet-B4 làm mạng xương sống. Đây là phiên bản mở rộng của EfficientNet-B0, với 71 tầng và khoảng 19 triệu tham số. EfficientNet-B4 được chọn vì cung cấp sự cân bằng tốt giữa tốc độ và độ chính xác.

Hình ảnh đầu vào được chuẩn hóa thành kích thước 512×512 pixel, sau đó đưa vào mạng xương sống. Mạng xương sống ở các tầng khác nhau sẽ tạo ra 5 đặc trưng với các độ phân giải và kích thước khác nhau, được ký hiệu là P3, P4, P5, P6 và P7.

YOLOv8 cũng sử dụng biến thể của mạng xương sống CSPDarknet — mạng CSP (Cross Stage Partial) được tích hợp vào kiến trúc Darknet. Về mặt cấu trúc, backbone gồm nhiều các khối C2f và khối Conv được xếp chồng lên nhau.

![Cấu trúc Backbone của YOLOv8](images/yolo_p101_img1.png)

## Neck

Neck sử dụng mạng hợp nhất đường đi (Path Aggregation Network, PANet), nhằm cải thiện khả năng kết hợp các đặc trưng từ các tầng khác nhau trong mạng. PANet, dựa trên thiết kế mạng kim tự tháp đặc trưng (Feature Pyramid Network, FPN), đã bổ sung thêm các đường đi từ dưới lên đến các đường đi từ trên xuống, bao gồm các đường đi tự dưới lên để trích xuất đặc trưng, các đường đi từ trên xuống để truyền các đặc trưng ngữ nghĩa.

Về mặt cấu trúc, Neck trong YOLOv8 bao gồm liên tiếp các khối C2f và các khối Upsample và gồm 1 khối SPPF dùng để tổng hợp đặc trưng.

![Cấu trúc Neck của YOLOv8](images/yolo_p102_img1.png)

## Head

Khác với mô hình YOLO truyền thống sử dụng anchor boxes, YOLOv8 sử dụng **Anchor-Free Detection Head**, giúp tối ưu hóa kiến trúc mô hình và giảm chi phí tính toán, từ đó tăng tốc độ suy luận. Phương pháp Anchor-Free còn giúp cải thiện độ chính xác trong việc phát hiện các đối tượng nhỏ và dày đặc.

Đầu phát hiện của YOLOv8 dựa trên NAS-FPN, một phương pháp tự động tạo mạng kim tự tháp đặc trưng (Feature Pyramid Network) để tối ưu hóa cấu trúc mạng. Về mặt cấu trúc, Head của YOLOv8 lấy thông tin 3 kích thước đầu ra của Neck là $80 \times 80$, $40 \times 40$ và $20 \times 20$.

## Một số cải tiến mới

### Cải Tiến Xử Lý Hậu Kỳ

- **Cải tiến NMS (Non-Maximum Suppression):** YOLOv8 sử dụng một phương pháp NMS mới, giúp giảm số lượng giả dương tính và nâng cao độ chính xác trong việc phát hiện đối tượng.
- **Huấn Luyện Với Độ Chính Xác Hỗn Hợp:** YOLOv8 sử dụng huấn luyện với độ chính xác hỗn hợp, kết hợp giữa phép toán 16-bit và 32-bit (mixed precision training). Công nghệ này giúp tăng tốc quá trình huấn luyện và giảm mức sử dụng bộ nhớ mà không làm giảm độ chính xác.
- **EMA (Exponential Moving Average):** Tối ưu hóa siêu tham số tự động, điều chỉnh các siêu tham số của mô hình để đạt được hiệu suất tối ưu.

### Hàm Mất Mới

YOLOv8 sử dụng **Focal Loss**, một hàm mất hiện đại giúp giảm ảnh hưởng của các ví dụ dễ dàng trong quá trình huấn luyện. Focal Loss sử dụng một hệ số điều chỉnh để giảm đóng góp của các ví dụ dễ phân loại, đồng thời sử dụng một hệ số thu phóng để điều chỉnh sự nhạy bén của mô hình với các ví dụ khó phân loại. Focal Loss rất quan trọng trong việc cải thiện độ chính xác của mô hình đối với các bộ dữ liệu mất cân bằng.

### Phương Pháp Tăng Cường Dữ Liệu Mới

YOLOv8 sử dụng **Mixup**, một kỹ thuật mạnh mẽ cho phép kết hợp hai ảnh và nhãn của chúng lại với nhau để tạo ra một ảnh mới. Phương pháp này giúp mở rộng sự đa dạng của bộ dữ liệu và cải thiện khả năng tổng quát và độ bền của mô hình.

## Các phiên bản YOLOv8

| Model | Size (pixels) | mAP .5 | Speed CPU ONNX (ms) | Speed A100 GPU TensorRT (ms) | Params (M) | FLOPs (B) |
|-------|--------------|--------|---------------------|------------------------------|------------|-----------|
| YOLOv8-n | 640 | 37.3 | 80.4 | 0.99 | 3.2 | 8.7 |
| YOLOv8-s | 640 | 44.9 | 128.4 | 1.20 | 11.2 | 28.6 |
| YOLOv8-m | 640 | 50.2 | 234.7 | 1.83 | 25.9 | 78.9 |
| YOLOv8-l | 640 | 52.9 | 375.2 | 2.39 | 43.7 | 165.2 |
| YOLOv8-x | 640 | 53.9 | 479.1 | 3.53 | 68.2 | 257.8 |

**YOLOv8-n** là phiên bản nhỏ gọn nhất, được thiết kế để hoạt động trên các thiết bị có tài nguyên hạn chế, như IoT hoặc hệ thống nhúng. **YOLOv8-s** cung cấp sự cân bằng giữa hiệu suất và độ chính xác. **YOLOv8-m** nhắm đến các ứng dụng đòi hỏi độ chính xác cao hơn. **YOLOv8-l** là phiên bản nâng cao, hướng tới các bài toán phức tạp hơn trong thực tế. **YOLOv8-x** là phiên bản mạnh nhất trong dòng YOLOv8, phù hợp cho các ứng dụng cần độ chính xác rất cao.

## Ưu, nhược điểm

### Ưu điểm

- **Framework all-in-one:** YOLOv8 hỗ trợ nhiều tác vụ như detection, segmentation, pose estimation, và classification trong một framework duy nhất.
- **Anchor-free head** giảm độ phức tạp và tăng tính tổng quát so với các phiên bản trước.
- **C2f block** cải tiến so với C3 block của YOLOv5, cải thiện khả năng trích xuất đặc trưng với tham số tương đương.
- **Mixed precision training** và **EMA** giúp tăng tốc huấn luyện và cải thiện độ ổn định.
- Hệ sinh thái Ultralytics mạnh mẽ với API thân thiện và hỗ trợ xuất nhiều định dạng (ONNX, TensorRT, CoreML, v.v.).

### Nhược điểm

- **Không có bài báo chính thức:** Thiếu tài liệu kỹ thuật chi tiết, gây khó khăn cho việc hiểu sâu về thiết kế.
- **Phụ thuộc vào hệ sinh thái Ultralytics:** Việc tùy chỉnh sâu đòi hỏi hiểu biết về framework riêng của Ultralytics.
- Với các bài toán yêu cầu độ chính xác tuyệt đối, YOLOv8-x có thể chưa đủ mạnh so với các detector two-stage chuyên biệt.
- Thời gian huấn luyện dài hơn cho các phiên bản lớn (YOLOv8-l, YOLOv8-x) khi sử dụng các kỹ thuật augmentation phức tạp.
