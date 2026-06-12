---
title: "YOLOv7 — ELAN, Auxiliary Head và E-ELAN"
date: "2025-03-27"
category: "Object Detection"
tags: ["YOLOv7", "ELAN", "E-ELAN", "Auxiliary Head", "Implicit Knowledge", "Object Detection"]
readTime: "12 phút đọc"
excerpt: "YOLOv7 (2022) — kiến trúc ELAN hiệu quả với Auxiliary Head cho deep supervision, E-ELAN mở rộng gradient path, tích hợp Implicit Knowledge từ YOLOR — đạt AP cao nhất trong class tốc độ."
coverImage: "https://images.unsplash.com/photo-1746632732438-5deb36cc9d3a?w=1200&q=80"
featured: false
---

## Tổng quan

YOLOv7 được công bố chính thức tại hội thảo CVPR 2023 bởi cùng nhóm tác giả của YOLOv4 và YOLOR. Vào thời điểm đó, nó vượt qua tất cả các detector đối tượng hiện có về tốc độ và độ chính xác trong phạm vi từ 5 FPS đến 160 FPS.

Giống như YOLOv4, YOLOv7 chỉ được huấn luyện với bộ dữ liệu MS COCO mà không sử dụng backbone đã được huấn luyện trước. YOLOv7 đề xuất một vài thay đổi về kiến trúc và một loạt các bag-of-freebies, giúp tăng độ chính xác mà không ảnh hưởng đến tốc độ suy luận, chỉ làm tăng thời gian huấn luyện.

Về cơ bản, YOLOv7 sử dụng:

1. **Backbone:** ELAN (YOLOv7-p5, YOLOv7-p6), E-ELAN (YOLOv7-E6E)
2. **Neck:** SPPCSPC + (CSP-OSA)PANet (YOLOv7-p5, YOLOv7-p6) + RepConv
3. **Head:** YOLOR + Auxiliary Head (YOLOv7-p6)

## Kiến trúc mạng

### Backbone — ELAN Block

YOLOv7 sử dụng backbone là **ELAN (Efficient Layer Aggregation Network)**.

Về cơ bản, một ELAN block gồm 3 phần: Cross Stage Partial, Computation Block và phép PointWiseConv. Thiết kế của ELAN Block chịu ảnh hưởng từ 2 nghiên cứu trước đó là CSPNet và VoVNet. Computation Block là block chứa các lớp Conv được tính toán để sinh ra các feature mới thông qua các 3×3 Conv. Cuối cùng, các feature maps được tổng hợp lại ở cuối sử dụng toán tử concatenate trên chiều channel như VoVNet, và đưa qua PointWiseConv (1×1 Conv).

![Backbone ELAN Block](images/yolo_p75_img1.png)

### Transition Block

Để nối 2 ELAN Block với nhau, ta dùng 1 block là Transition Block. Về cơ bản khối Transition Block bao gồm các lớp Conv 1×1 và khối Max Pooling giúp tổng hợp các thông tin chung, rõ nét nhất.

![Transition Block nối 2 ELAN Block](images/yolo_p76_img1.png)

## Neck

### SPPCSPC

SPP lần đầu được sử dụng trong YOLOv4, qua tới YOLOv5, SPP được cải tiến thành SPPF. Trong YOLOv7, SPP được CSP hoá do đó nó có cái tên là **SPPCSPC**. Về cơ bản nó thêm 1 nhánh 1×1 vào block. Điều này làm tăng tốc quá trình inference và giữ được các thông tin quan trọng hơn.

![SPPCSP Block](images/yolo_p76_img2.png)

### PAN (Path Aggregation Network)

PAN đã được áp dụng trong YOLOv4, PAN là sự cải tiến từ FPN bằng cách thêm 1 nhánh nữa đưa thông tin từ các Layer nông ngược lại Layer sâu, để kết hợp 2 feature map này. Trong YOLOv7, PAN sử dụng toán tử concatenate. Hơn nữa, sau khi kết hợp với feature maps từ scale trên, sinh ra một feature maps trung gian, feature maps trung gian này tiếp tục được xử lý bằng **CSP-OSA module** thay vì được tiếp tục kết hợp thẳng với feature maps từ scale dưới như FPN hay PANet thông thường.

![Top-Down Pathway in PAN](images/yolo_p77_img1.png)

Đối với quá trình Bottom-up Pathway, feature maps từ scale dưới sẽ đi qua CSP-OSA để xử lý, và downsample thông qua Transition Block thay vì là 3×3 Conv như PAN.

![Bottom-Up Pathway in PAN](images/yolo_p77_img2.png)

CSP-OSA là một module OSA, lần đầu đề cập tại mạng VoVNet, và được CSP hoá. Module này tiết kiệm điện hơn so với Resnet và DenseNet.

![Module CSP-OSA](images/yolo_p77_img3.png)

Chi tiết hơn về 2 quá trình Top-down Pathway và Bottom-up Pathway:

![Chi tiết hai quá trình Top-down Pathway và Bottom-up Pathway](images/yolo_p78_img1.png)

### RepConv (Reparameter Convolution)

Sau khi xử lý với PAN, các feature map được xử lý thêm với một lớp tích chập Conv 3×3 ứng với từng scale nhằm tối đa trích xuất đặc trưng trước khi phân loại. Trong YOLOv7, lớp tích chập 3×3 được thay thế bằng **RepConv**. RepConv sử dụng kỹ thuật Re-parameterization, kỹ thuật này lần đầu xuất hiện tại mô hình RepVGG.

Về mặt khái niệm, kỹ thuật Re-parameterization có thể tóm tắt lại như sau:

- **Quá trình Training:** Kiến trúc mạng sử dụng nhiều nhánh hoặc khối (blocks) với các trọng số khác nhau để tăng khả năng học các đặc trưng phức tạp. Các lớp như Convolution, Batch Normalization, và Skip Connection có thể được tách riêng để hỗ trợ việc tối ưu hóa.
- **Quá trình Inference:** Khi mô hình chuyển sang giai đoạn suy luận, các nhánh hoặc khối được hợp nhất thành một cấu trúc đơn giản hơn. Các trọng số từ các nhánh khác nhau sẽ được "nén" lại (fuse) thành một tập hợp trọng số duy nhất, giúp giảm độ phức tạp tính toán và tăng tốc độ xử lý.

## Head — Implicit Knowledge

Head của YOLOv7 sử dụng YOLOR, tức là Implicit Knowledge. Về cơ bản Implicit Knowledge có thể tóm tắt như sau:

- **Đặc trưng rõ ràng (Explicit Features):** Là các đặc trưng có thể trực tiếp quan sát và định nghĩa, chẳng hạn như vị trí, kích thước, hoặc loại đối tượng. Các đặc trưng này được trích xuất thông qua các lớp thông thường như Convolution và Fully Connected.
- **Đặc trưng tiềm ẩn (Implicit Features):** Là các đặc trưng khó quan sát hoặc định nghĩa rõ ràng, ví dụ như ngữ cảnh hoặc mối quan hệ giữa các đối tượng. Được học thông qua các tham số bổ sung được gọi là Implicit Parameters.
- **Cách hoạt động:** Các tham số tiềm ẩn được thêm vào pipeline, hoạt động như một tầng không trực tiếp kết nối với các đặc trưng rõ ràng. Những tham số này không được gắn với bất kỳ lớp cụ thể nào mà được tối ưu hóa trong suốt quá trình học. Kết quả là, mô hình có thể học được cả các đặc trưng rõ ràng và tiềm ẩn, cải thiện độ chính xác và khả năng tổng quát hóa.

![Implicit Knowledge trong YOLOv7](images/yolo_p79_img1.png)

## Một số thay đổi đáng chú ý

### Label Assignment

Label Assignment (LA) là quá trình xác định cell nào chứa đối tượng (positive samples) và cell nào không chứa đối tượng (negative samples). Quy trình này ảnh hưởng trực tiếp đến hàm loss của mô hình.

Để hiểu rõ hơn về LA, có thể so sánh giữa hai loại mô hình:

1. **Anchor-based (Ví dụ: RetinaNet, YOLOv2+):** Các cell được gán Anchor Box và dựa vào Anchor để dự đoán bounding box. Dự đoán bao gồm tâm $(c_x, c_y)$, chiều dài $w$, và chiều rộng $h$.

2. **Anchor-free (Ví dụ: FCOS):** Không sử dụng Anchor Box. Positive samples được xác định dựa trên khoảng cách từ tâm cell đến các cạnh của Bounding Box $(l, t, r, b)$. Dự đoán trực tiếp các giới hạn của bounding box từ điểm trung tâm của cell.

![Sự khác nhau giữa Anchor-based (RetinaNet) và Anchor-free (FCOS)](images/yolo_p80_img1.png)

![Chi tiết cách tính Anchor cho hai phương pháp Anchor-based và Anchor-free](images/yolo_p81_img1.png)

Tóm lại, sự khác biệt chính giữa hai phương pháp nằm ở số lượng anchors trên mỗi cell, cách gán nhãn positive/negative cho anchors, và cách dự đoán bounding box.

YOLOv7 sử dụng **SimOTA** — một phương pháp gán nhãn tối ưu dựa trên sự tương đồng. SimOTA sử dụng IoU (Intersection over Union) hoặc GIoU để tính tương đồng, và tối ưu hóa Transport để gán nhãn cho anchors, giúp giải quyết vấn đề gán nhãn không cân bằng.

## Các phiên bản YOLOv7

### YOLOv7-p5

Đây là nhóm model được train với size ảnh 640×640. Nhóm YOLOv7-p5 bao gồm 3 model là: YOLOv7-tiny, YOLOv7 và YOLOv7x.

**Model Scaling:** Để tạo ra các phiên bản khác nhau một cách efficient (hiệu quả), tác giả của YOLOv7 đề xuất ra một phương pháp model scaling mới cho model dạng concatenate. Khi scale một model, ta sẽ scale theo 3 chiều:

- **Depth scaling:** scale theo độ sâu (tăng số lượng layer).
- **Width scaling:** scale theo chiều rộng (tăng số lượng channels).
- **Resolution scaling:** scale kích cỡ của ảnh đầu vào.

Tác giả của YOLOv7 sau một hồi tính toán, đã tìm ra con số scale chiều sâu lên 1.5 lần thì chiều rộng cũng sẽ được scale lên 1.25 lần. Áp dụng phương pháp scale tổng hợp theo chiều sâu và rộng vào ELAN Block, số lượng layers trong computation block của ELAN Block tăng từ 4 → 6 (1.5 lần), số lượng channels trong lúc concatenate sẽ tăng từ 64×4 → 64×5 (1.25 lần).

![Hiện tượng scale 1 chiều sẽ ngay lập tức ảnh hưởng tới chiều còn lại trong dạng model concatenate](images/yolo_p83_img1.png)

![ELAN Block đầu tiên trước (trái) và sau khi được scale (phải)](images/yolo_p83_img2.png)

### YOLOv7-p6

Đây là nhóm model được train với size ảnh 1280×1280. Nhóm YOLOv7-p6 bao gồm 3 model: **YOLOv7-w6**, **YOLOv7-e6**, **YOLOv7-d6**.

Luật scale của YOLOv7-p5 vẫn được áp dụng cho YOLOv7-p6. Lấy gốc là YOLOv7-w6, số channels và số layers của computation block trong ELAN Block của YOLOv7-w6 giống với YOLOv7. Tuy nhiên, điểm khác biệt của YOLOv7-w6 so với YOLOv7 là số stage trong backbone.

![YOLOv7 chỉ có 5 stage trong backbone, còn YOLOv7-w6 có tới 6 stage](images/yolo_p84_img1.png)

### Auxiliary Head (Deep Supervision)

Áp dụng Auxiliary Head vào bài toán Classification hay Semantic Segmentation thì khá là đơn giản, vì target (ground truth) của 2 bài toán này đã khá là rõ ràng. Nhưng trong bài toán Object Detection, việc xác định target của bài toán (Label Assignment) còn có hẳn một hướng nghiên cứu riêng.

![Các cách sử dụng Auxiliary Head. Assigner là quá trình Label Assignment, GT là ground truth, Aux Head là Auxiliary Head, Lead Head là head sẽ dùng để đưa ra kết quả prediction trong quá trình inference](images/yolo_p84_img2.png)

YOLOv7 sử dụng Label Assignment là SimOTA. Thay vì để Aux Head sử dụng prediction của nó để tạo ra target cho nó (Aux Head), trong YOLOv7, Aux Head sử dụng prediction của **Lead Head** để tạo ra target cho nó (Aux Head). Lý giải cho việc này là do Lead Head đã có khả năng học khá mạnh, vậy nên target được tạo ra từ Lead Head sẽ có sự biểu diễn tốt hơn và có tương quan tới ground truth cao hơn. Do vậy, Aux Head sẽ được học từ target tốt hơn.

Hơn nữa, ta cũng có thể coi đây là "residual learning". Bằng việc để cho Aux Head học những cái mà Lead Head đã học rồi, mà Aux Head lại nằm đằng trước Lead Head, Lead Head có thể tập trung học thêm những thông tin "residual", thông tin mà Lead Head trước đó chưa từng học được.

![Model thông thường (trái) và model có Aux Head (phải)](images/yolo_p85_img1.png)

Không chỉ dừng lại ở đó, để cải tiến thêm ý tưởng sử dụng Lead Head để hướng dẫn cho Aux Head (Guided Lead Head), thay vì sử dụng cùng một target được tạo ra từ Lead Head, YOLOv7 tạo ra 2 target khác nhau từ Lead Head:

- Một cho bản thân Lead Head (**fine label**)
- Một cho Aux Head (**coarse label**)

Tất cả các Aux Head của YOLOv7 đều được áp dụng ở trong Neck.

### YOLOv7-E6E và E-ELAN

YOLOv7-E6E cũng được train với size ảnh 1280 như nhóm YOLOv7-p6 nhưng không áp dụng đúng luật model scaling. Tác giả YOLOv7 nhận thấy rằng, nếu áp dụng luật model scaling thông thường lên ELAN và tăng số layer trong Computation Block lên thì sẽ phá vỡ trạng thái ổn định của ELAN.

Vì vậy, tác giả đã tạo ra **E-ELAN (Extended ELAN)**:

![Kiến trúc của E-ELAN](images/yolo_p86_img1.png)

Việc mở rộng kiến trúc này không chỉ áp dụng lên ELAN trong backbone mà còn áp dụng lên cả CSP-OSA trong Neck. YOLOv7-E6E cũng áp dụng cả Auxiliary Head như họ YOLOv7-p6.

## Ưu, nhược điểm

### Ưu điểm

- **Hiệu suất tốt trong phân loại và phát hiện đối tượng:** YOLOv7 đạt được hiệu suất cao nhờ vào việc sử dụng các kỹ thuật tiên tiến như SimOTA, Re-parameterization, và Implicit Knowledge.
- **Kết hợp các kỹ thuật mới:** Việc sử dụng các module như ELAN, E-ELAN, SPPCSPC, và các phương pháp tối ưu hóa đã giúp YOLOv7 đạt được sự tối ưu hóa cao trong việc sử dụng tài nguyên tính toán.
- **Khả năng tương thích với nhiều kích thước mô hình:** YOLOv7 cung cấp nhiều phiên bản mô hình với các kích thước khác nhau (YOLOv7-p5, YOLOv7-p6, v.v.), giúp dễ dàng lựa chọn mô hình phù hợp với các yêu cầu phần cứng.
- **Auxiliary Head với Guided Lead Head** cải thiện quá trình deep supervision, giúp mô hình học được cả thông tin residual.

### Nhược điểm

- **Yêu cầu phần cứng mạnh mẽ:** Để đạt được hiệu suất tối ưu, YOLOv7 yêu cầu phần cứng mạnh mẽ, đặc biệt là khi sử dụng các mô hình lớn hoặc khi xử lý dữ liệu video với độ phân giải cao.
- **Khó khăn trong việc điều chỉnh các tham số:** Với sự tích hợp của nhiều kỹ thuật và cấu trúc mới, việc điều chỉnh các tham số của YOLOv7 để đạt được kết quả tối ưu có thể là một thách thức đối với những người mới làm quen với mô hình.
