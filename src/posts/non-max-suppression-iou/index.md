---
title: "Non-Maximum Suppression và IoU — Lọc kết quả Object Detection"
date: "2023-11-13"
category: "Algorithms"
tags: ["NMS", "IoU", "Object Detection", "Post-processing"]
readTime: "6 phút đọc"
excerpt: "NMS và IoU là hai thuật toán nền tảng trong object detection — IoU đo độ chồng lấp hai bounding box, NMS lọc các dự đoán trùng lặp để giữ lại kết quả tốt nhất."
coverImage: "https://images.unsplash.com/photo-1597733336794-12d05021d510?w=1200&q=80"
featured: false
---

## Giải thuật Non-max Suppression

Thông thường output của các mô hình Object detection sẽ có rất nhiều các bounding boxes. Với output như vậy thì sẽ có hiện tượng có rất nhiều các bounding box cho cùng một object duy nhất, điều đó gây nên sự dư thừa thông tin khi mục đích của ta chỉ cần duy nhất một bounding box cho một đối tượng.

Chính vì vấn đề đó nên thuật toán **Non-Maximum Suppression** sinh ra để loại bỏ đi các bounding box dư thừa của cùng một đối tượng trong ảnh.

Dưới đây là một ví dụ output của một mô hình face detection khi chưa được xử lý bằng NMS:

![Hiện tượng bounding box bị chồng đè lên nhau khi chưa dùng Non-max Suppression](images/algo_p123_img1.png)

Như các bạn có thể thấy khi chưa áp dụng thuật toán NMS thì có rất nhiều bounding box cho cùng 1 khuôn mặt trong ảnh. Và khi áp dụng NMS thì ta sẽ thu được kết quả như hình dưới đây:

![Kết quả sau khi dùng Non-max Suppression](images/algo_p123_img2.png)

## Intersection Over Union

Để tìm hiểu được NMS, ta cần hiểu một số khái niệm về IoU. **IoU (Intersection over Union)** là một thông số được sử dụng để đánh giá độ che lấp lên nhau giữa 2 bounding boxes.

Giả sử ta có 2 boxes với thông tin như sau:

- **Box 1**: có tọa độ top-left là $(x_1, y_1)$, tọa độ bottom-right là $(x_2, y_2)$.
- **Box 2**: có tọa độ top-left là $(x_3, y_3)$, tọa độ bottom-right là $(x_4, y_4)$.

![Toạ độ của 2 hộp](images/algo_p124_img1.png)

Khi đó, IoU được tính theo công thức:

$$\text{IoU} = \frac{|A \cap B|}{|A \cup B|} = \frac{\text{area}_\text{intersection}}{\text{area}_\text{Box1} + \text{area}_\text{Box2} - \text{area}_\text{intersection}}$$

Trong đó:

$$\text{area}_\text{Box1} = (x_2 - x_1) \times (y_2 - y_1)$$

$$\text{area}_\text{Box2} = (x_4 - x_3) \times (y_4 - y_3)$$

$$\text{area}_\text{intersection} = \max\!\left(0,\, \min(x_2, x_4) - \max(x_1, x_3)\right) \times \max\!\left(0,\, \min(y_2, y_4) - \max(y_1, y_3)\right)$$

![Cách tính của IoU: Giao/hợp](images/algo_p124_img2.png)

## Nguyên lý hoạt động và ứng dụng của NMS

### Nguyên lý hoạt động của NMS

Thuật toán NMS hoạt động theo các bước sau:

1. **Sắp xếp**: Đầu tiên, tất cả các khung dự đoán được sắp xếp theo độ tin cậy (tức là điểm số dự đoán) từ cao đến thấp.

2. **Chọn khung dự đoán có điểm số cao nhất**: Khung dự đoán có điểm số cao nhất được chọn làm kết quả dự đoán tốt nhất hiện tại.

3. **Tính toán vùng chồng lấn**: Đối với các khung dự đoán còn lại, tính toán mức độ chồng lấn của chúng với khung dự đoán tốt nhất hiện tại (thông thường sử dụng tỉ lệ giao nhau trên hợp nhất, IoU, tức là Intersection over Union).

4. **Loại bỏ các khung dự đoán chồng lấn**: Các khung dự đoán có mức độ chồng lấn vượt qua ngưỡng với khung dự đoán tốt nhất sẽ bị loại bỏ, vì chúng có khả năng là những dự đoán trùng lặp của cùng một đối tượng.

5. **Lặp lại bước 2**: Trong số các khung dự đoán còn lại, lặp lại các bước trên cho đến khi không còn khung dự đoán nào.

### Hạn chế của NMS

Mặc dù NMS rất hiệu quả trong thực tế, nhưng nó cũng tồn tại một số hạn chế:

- **Độ nhạy ngưỡng**: NMS cần phải thiết lập ngưỡng, và giá trị của tham số này ảnh hưởng rất lớn đến kết quả cuối cùng; giá trị quá cao hoặc quá thấp đều có thể ảnh hưởng đến hiệu quả phát hiện.

- **Ảnh hưởng về tốc độ**: Trong các tác vụ quy mô lớn, độ phức tạp tính toán của NMS có thể ảnh hưởng đến hiệu suất tốc độ tổng thể. Đây cũng là lý do chính khiến YOLOv10 loại bỏ NMS để tăng tốc độ suy diễn, từ đó đạt được kết nối đầu cuối (end-to-end).

- **Không xử lý được các cảnh phức tạp**: Đối với một số cảnh phức tạp, chẳng hạn như đám đông hoặc các đối tượng chồng chéo mật độ cao, NMS có thể không phân biệt được các đối tượng liền kề một cách hiệu quả.
