---
title: "ResNet - Mạng nơ-ron tích chập với kết nối tắt"
date: "2023-12-21"
category: "Deep Learning"
tags: ["ResNet", "Residual Network", "Vanishing Gradient", "Skip Connection", "CNN"]
readTime: "10 phút đọc"
excerpt: "ResNet (2015) - kiến trúc giành giải ILSVRC 2015 với top-5 error chỉ 3.57%, giải quyết bài toán Vanishing Gradient bằng kết nối tắt (shortcut connection) xuyên qua nhiều lớp."
coverImage: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&q=80"
featured: false
---


ResNet (Residual Network) được giới thiệu đến công chúng vào năm 2015 và thậm chí đã giành được vị trí thứ 1 trong cuộc thi ILSVRC 2015 với tỉ lệ lỗi top 5 chỉ 3.57%. Hiện tại thì có rất nhiều biến thể của kiến trúc ResNet với số lớp khác nhau như ResNet-18, ResNet-34, ResNet-50, ResNet-101, ResNet-152,... Cho tới thời điểm hiện tại, ResNet vẫn được sử dụng cực kì nhiều trong các mô hình họ nhà Object Detection để trích xuất đặc trưng và các nhà nghiên cứu cũng tận dụng ý tưởng residual-connection vào các mô hình của họ.

## Vấn đề Vanishing Gradient

Các bạn có thể nhìn vào kiến trúc mạng VGG (phần 2.4.2), chúng ta có thể thấy mạng VGG16 là một mạng có cấu trúc rất sâu, tại sao nhà nghiên cứu lại đặt một kiến trúc rất sâu đó vào mạng. Điều này bởi vì, tại thời điểm đó các nhà nghiên cứu nghĩ rằng một mạng có kiến trúc càng sâu thì càng tốt, học đặc trưng càng nhiều. Điều này là đúng nhưng ở một góc độ nào đó, thực tế thì không phải như vậy.

![Khi số lượng iter tăng lên, lỗi huấn luyện và lỗi kiểm tra giảm đi đã chứng tỏ mô hình cải thiện. Nhưng lượng lỗi giảm ít mà số lượng lớp lại tăng gấp đôi (20-lớp so với 56-lớp) là một điều không xứng đáng để đánh đổi.](images/ch2_p21_img1.png)

Nguyên nhân là do đâu? Đi sâu hơn vào vấn đề, trước hết thì Backpropagation Algorithm là một kỹ thuật thường được sử dụng trong quá trình training. Ý tưởng chung của thuật toán là sẽ đi từ output layer đến input layer và tính toán gradient của cost function tương ứng cho từng parameter (weight) của mạng. Gradient Descent sau đó được sử dụng để cập nhật các parameter đó. Toàn bộ quá trình trên sẽ được lặp đi lặp lại cho tới khi mà các parameter của network được hội tụ. Thông thường chúng ta sẽ có một hyperparameter (số Epoch - số lần mà training set được duyệt qua một lần và weights được cập nhật) định nghĩa cho số lượng vòng lặp để thực hiện quá trình này.

![Hiện tượng Vanishing Gradient](images/ch2_p22_img1.png)

Tuy nhiên, trong thực tế Gradients thường sẽ có giá trị nhỏ dần khi đi xuống các layer thấp hơn. Dẫn đến kết quả là các cập nhật thực hiện bởi Gradients Descent không làm thay đổi nhiều weights của các layer đó và làm chúng không thể hội tụ và mạng sẽ không thu được kết quả tốt. Hiện tượng như vậy gọi là Vanishing Gradients.

Đơn giản hơn, có thể tưởng tượng rằng, hai người A và B cùng đi tới một điểm, người A đi quãng đường ngắn hơn người B. Khi hai người cùng di chuyển, có thể thấy hai người đều có mục tiêu là như nhau nhưng khoảng thời gian và công sức bỏ ra của hai người là khác nhau. Khi đến đích có thể thấy rõ là người A sớm hơn, còn thừa nhiều sức hơn người B và nếu quãng đường của người B dài quá, người B có thể không tới được đích. Tương tự như vậy, gradient khi đi qua nhiều lớp sẽ bị suy hao, khi đến đích là các lớp phân loại có thể không còn thông tin gì có ích nữa. Do đó không phải nhiều lớp mạng là tốt, lớp mạng nên là sự cân bằng.

## Kiến trúc mạng

Cho nên giải pháp mà ResNet đưa ra là sử dụng kết nối "tắt" đồng nhất để xuyên qua một hay nhiều lớp. Một khối như vậy được gọi là một **Residual Block**.

![Kiến trúc lõi mạng ResNet](images/ch2_p23_img1.png)

ResNet gần như tương tự với các mạng gồm các lớp convolution, pooling, activation và fully-connected. Xuất hiện một mũi tên cong xuất phát từ đầu và kết thúc tại cuối khối dư. Hay nói cách khác, mạng sẽ bổ sung đầu vào X vào đầu ra của khối, tức là thực hiện phép cộng như trong hình minh họa. Điều này giúp chống lại vấn đề đạo hàm bằng 0, do vẫn còn thành phần cộng thêm X.

Với H(x) là giá trị dự đoán và F(x) là giá trị thực (nhãn), chúng ta muốn H(x) bằng hoặc xấp xỉ F(x). Quá trình tính F(x) từ X được thực hiện như sau:

```
X → weight1 → ReLU → weight2
```

Giá trị $H(x)$ sau đó được tính bằng công thức:

$$H(x) = \text{ReLU}(F(x) + x)$$

Như đã biết, việc tăng số lượng lớp trong mạng thường làm giảm độ chính xác. Tuy nhiên, ResNet được thiết kế để xây dựng kiến trúc mạng sâu hơn nhưng vẫn hoạt động hiệu quả.

![ResNet sử dụng các kết nối tắt (shortcut connections) kết nối trực tiếp đầu vào của lớp (n) với lớp (n + x), được hiển thị dưới dạng mũi tên cong. Kiến trúc này chứng minh rằng hiệu suất training có thể cải thiện đáng kể ngay cả khi mô hình có hơn 20 lớp.](images/ch2_p23_img2.png)

Thực tế, ResNet không phải là kiến trúc đầu tiên sử dụng các kết nối tắt, Highway Network là một ví dụ. Trong thử nghiệm cho thấy Highway Network hoạt động không tốt hơn ResNet. Giải pháp ResNet đưa ra đơn giản hơn và tập trung vào cải thiện thông tin thông qua độ dốc của mạng. Sau ResNet hàng loạt biến thể của kiến trúc này được giới thiệu.
