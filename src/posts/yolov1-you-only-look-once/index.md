---
title: "YOLOv1 — Phát hiện đối tượng trong một lần nhìn"
date: "2024-03-16"
category: "Object Detection"
tags: ["YOLO", "YOLOv1", "Object Detection", "CNN", "Real-time"]
readTime: "8 phút đọc"
excerpt: "YOLOv1 (2015) — kiến trúc object detection đột phá của Joseph Redmon, thay thế phương pháp hai giai đoạn bằng một lần truyền qua mạng duy nhất trên lưới S×S."
coverImage: "https://images.unsplash.com/photo-1673732250907-b6a8ea5e6f0b?w=1200&q=80"
featured: false
---

## Overview

YOLOv1 (You Only Look Once version 1) là phiên bản đầu tiên của thuật toán YOLO, được giới thiệu bởi Joseph Redmon và các cộng sự vào năm 2015. YOLOv1 là một phương pháp phát hiện đối tượng (object detection) nổi bật nhờ vào khả năng thực hiện phát hiện đối tượng trong ảnh với tốc độ cực nhanh. Điều này khác biệt so với các phương pháp phát hiện đối tượng truyền thống, vốn sử dụng một quá trình hai giai đoạn, trong đó một giai đoạn được sử dụng để đề xuất các vùng có thể chứa đối tượng và giai đoạn còn lại để phân loại các vùng đó. Thay vì làm theo cách tiếp cận hai giai đoạn, YOLOv1 chia ảnh đầu vào thành một lưới (grid), và mỗi cell trong lưới này sẽ dự đoán các bounding box và xác suất lớp đối tượng, từ đó thực hiện việc phân loại trực tiếp.

## Ý tưởng chính

YOLO sẽ đưa ảnh đầu vào qua một CNN, tạo ra một feature map S×S, gọi là grid. YOLO thực hiện detect object tại mỗi cell (ô) trong S×S grid đó. Tức là, thay vì có một bước tìm ra các vùng có khả năng tồn tại object, thì YOLO sẽ thực hiện detect trên toàn bộ ảnh, khỏi tìm ra vùng gì cả.

Một cell sẽ predict ra B Bounding Box và xác suất cho C class. Một Bounding Box sẽ mang 5 thông tin: tâm của Bounding Box (x,y), chiều dài và rộng của Bounding Box (w,h) và độ tự tin. Độ tự tin dùng để xác định xem trong Bounding Box đó có tồn tại object hay không. Nếu trong Bounding Box đó không tồn tại object, ta bỏ qua luôn toàn bộ giá trị prediction khác của Bounding Box và Classification, nhằm bỏ qua những nơi không tồn tại object. Việc sử dụng thông tin độ tự tin này cũng phần nào giống pha thứ nhất trong phương pháp hai pha, lọc ra những nơi tồn tại object.

Vậy, trong một cell, ta sẽ predict ra một tensor có $B \times 5 + C$ phần tử, với B là số lượng Bounding Box, 5 là 5 thông tin trong Bounding Box gồm: trung tâm box, chiều dài rộng box và độ tự tin và C là số class. Và trong một feature map gồm $S \times S$ cell, tensor dự đoán từ mạng sẽ có độ dài $S \times S \times (B \times 5 + C)$.

## Kiến trúc mạng

So với các mô hình khác mới hơn, YOLOv1 không sử dụng Neck để tổng hợp thông tin, nên hiệu suất của mô hình YOLOv1 chưa cao.

![Kiến trúc mạng YOLOv1](images/yolo_p37_img1.png)

Về cơ bản, YOLOv1 sử dụng một cảnh có kích thước 448×448 làm đầu vào. Sau đó ảnh này được đưa qua một loạt các layers CNN để thực hiện việc trích xuất các đặc trưng và trích xuất các vị trí.

## Loss Function

Một hàm loss thì luôn luôn cần ít nhất 2 yếu tố để có thể tính được: prediction (sự dự đoán của mạng) và target (cái chúng ta cần đạt được). Loss Function của YOLOv1 (Công thức 3.1):

$$\mathcal{L} = \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(x_i - \hat{x}_i)^2 + (y_i - \hat{y}_i)^2\right]$$

$$+ \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(\sqrt{w_i} - \sqrt{\hat{w}_i})^2 + (\sqrt{h_i} - \sqrt{\hat{h}_i})^2\right]$$

$$+ \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} (C_i - \hat{C}_i)^2 + \lambda_{\text{noobj}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{noobj}} (C_i - \hat{C}_i)^2$$

$$+ \sum_{i=0}^{S^2} \mathbb{1}_i^{\text{obj}} \sum_{c \in \text{classes}} (p_i(c) - \hat{p}_i(c))^2 \tag{3.1}$$

Về cơ bản có thể chia Loss Function ra thành 3 cụm Loss là Confidence Loss, Classification Loss, Localization (Regression) Loss.

### Confidence Loss

Đây là loss của độ tự tin trên toàn bộ tấm ảnh, gồm S×S cell và mỗi cell gồm B Bounding Box (Công thức 3.2):

$$\sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} (C_i - \hat{C}_i)^2 + \lambda_{\text{noobj}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{noobj}} (C_i - \hat{C}_i)^2 \tag{3.2}$$

Xét một Bounding Box trong một cell, ta sẽ thu được hàm loss: $(C_i - \hat{C}_i)^2$. Target cho hàm loss này, $\hat{C}_i$, sẽ là giá trị IoU của Bounding Box được dự đoán so với ground truth Bounding Box.

Lặp qua toàn bộ B Bounding Box được dự đoán trong cell thứ i, nếu Bounding Box thứ j cho kết quả IoU với ground truth Bounding Box là lớn nhất thì $\mathbb{1}_{ij}^{\text{obj}} = 1$, còn lại thì $= 0$.

Ta có thể dễ dàng thấy là số cell không tồn tại object sẽ nhiều hơn rất nhiều so với số cell tồn tại object. Vì vậy, phần loss cho cell không tồn tại object sẽ lớn hơn nhiều và lúc này, $\lambda_{\text{noobj}} = 0.5$ đóng vai trò là một hệ số làm nhỏ đi phần loss cho cell không tồn tại object xuống.

### Classification Loss

$$\sum_{i=0}^{S^2} \mathbb{1}_i^{\text{obj}} \sum_{c \in \text{classes}} (p_i(c) - \hat{p}_i(c))^2 \tag{3.3}$$

Classification target $c$ của hàm loss sẽ là một vector one-hot, giống như các bài toán Classification thông thường khác. Tuy nhiên, Classification Loss chỉ được tính khi cell đó tồn tại object, còn nếu cell không tồn tại object thì Classification Loss sẽ bằng 0.

### Localization (Regression) Loss

$$\lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(x_i - \hat{x}_i)^2 + (y_i - \hat{y}_i)^2\right] + \lambda_{\text{coord}} \sum_{i=0}^{S^2} \sum_{j=0}^{B} \mathbb{1}_{ij}^{\text{obj}} \left[(\sqrt{w_i} - \sqrt{\hat{w}_i})^2 + (\sqrt{h_i} - \sqrt{\hat{h}_i})^2\right] \tag{3.4}$$

Phần này thì tương tự Confidence Loss, lặp qua từng cell và từng Bounding Box trong cell. Nếu cell đó tồn tại object thì thực hiện tính Loss, còn không thì Loss = 0.

Điều khác biệt ở đây là căn bậc hai trong phần Loss dành cho chiều dài và chiều rộng của Bounding Box. Ý tưởng của việc này nằm ở việc Bounding Box có độ lớn khác nhau thì nên được đối xử khác nhau. Tức là, việc sai một vài pixel ở Bounding Box to sẽ không nghiêm trọng bằng việc sai một vài pixel ở Bounding Box nhỏ.

## Ưu, nhược điểm

### Ưu điểm

- YOLOv1 có tốc độ xử lý nhanh nhờ thực hiện việc phát hiện object trong một lần truyền qua mạng, phù hợp cho các ứng dụng thời gian thực.
- Mô hình đơn giản và dễ dàng triển khai so với các kiến trúc hai pha phức tạp như Faster R-CNN.

### Nhược điểm

- YOLOv1 chỉ có thể dự đoán được một object trong một cell. Nếu có hai object tồn tại trong cùng một cell hoặc cần dự đoán từng object trong một nhóm object, YOLOv1 sẽ gặp rất nhiều khó khăn.
- Với việc chỉ sử dụng 2 Bounding Box, YOLOv1 gặp khó khăn trong việc xử lý các object có tỷ lệ khác biệt so với dữ liệu huấn luyện.
- Regression Loss của YOLOv1 chưa được tối ưu, dẫn đến việc dự đoán Bounding Box không chính xác.
