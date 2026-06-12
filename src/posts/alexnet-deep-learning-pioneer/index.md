---
title: "AlexNet - Tiên phong của Deep Learning hiện đại"
date: "2023-08-26"
category: "Deep Learning"
tags: ["AlexNet", "CNN", "ImageNet", "ReLU", "Dropout"]
readTime: "10 phút đọc"
excerpt: "AlexNet (2012) - mạng CNN đã thay đổi hoàn toàn lĩnh vực Computer Vision, với kiến trúc 5 conv layers, ReLU, Overlapping MaxPool và Dropout để giảm overfitting."
coverImage: "https://images.unsplash.com/photo-1655890006065-edefcd764af6?w=1200&q=80"
featured: false
---


Năm 2013, trong bài báo *"ImageNet Classification with Deep Convolutional Neural Networks"* của nhóm tác giả Alex Krizhevsky, Ilya Sutskever, and Geoffrey E. Hinton, Geoffrey và các cộng sự của mình đã đề xuất ra mạng AlexNet. Ở bài báo này, nhóm tác giả đã huấn luyện mạng CNN và đạt độ lỗi top-5 error rate là 15.3% (nhóm tác giả đã giành hạng nhất), cách biệt khá xa so với kết quả của nhóm đứng thứ hai (độ lỗi 26.2%). Trong các năm tiếp theo, rất nhiều nhóm đã nghiên cứu, cải tiến kiến trúc của mô hình CNN để đạt được kết quả tốt hơn, thậm chí hơn luôn khả năng nhận biết của con người.

## Đầu vào

Như đã đề cập ở phần trên, mạng AlexNet đã thắng hạng nhất trong cuộc thi ILSVRC năm 2012. Mô hình giải quyết bài toán phân lớp một bức ảnh vào 1 lớp trong 1000 lớp khác nhau (ví dụ: gà, chó, mèo...). Đầu ra của mô hình là một vector có 1000 phần tử. Phần tử thứ i của vector đại diện cho xác suất bức ảnh thuộc về lớp thứ i. Do đó, tổng của các phần tử trong vector là 1.

Đầu vào của mạng AlexNet là một bức ảnh RGB có kích thước 256 × 256 pixel. Toàn bộ các bức ảnh của tập train và tập test đều có cùng kích thước là 256×256. Nếu một bức ảnh nào đó không có kích thước 256×256, bức ảnh đó sẽ được chuyển về kích thước đúng 256×256. Những bức hình có kích thước nhỏ hơn 256 thì sẽ được phóng to lên đến kích thước 256, những bức hình nào có kích thước lớn hơn 256 thì sẽ được cắt loại phần thừa để nhận được bức hình có kích thước 256×256.

![Resize ảnh về kích thước 256×256](images/ch2_p15_img1.png)

Nếu ảnh đầu vào là ảnh xám (grayscale), bức ảnh trên sẽ được chuyển đổi thành định dạng RGB bằng cách tạo ra 3 layer kênh màu giống nhau từ ảnh xám.

Sau khi chuẩn hoá hết tất cả các ảnh về dạng 256×256×3, nhóm tác giả chỉ sử dụng một phần của bức ảnh có kích thước 227×227×3 làm đầu vào cho mạng neural network. Trong bài báo nhóm tác giả ghi là 224×224, nhưng đây là một lỗi nhỏ của nhóm tác giả, và kích thước thực tế đầu vào của bức ảnh là 227.

## Kiến trúc mạng

Kiến trúc AlexNet lớn hơn nhiều so với các kiến trúc CNNs được sử dụng trong thị giác máy tính trước kia (trước năm 2010), ví dụ kiến trúc LeNet của Yann LeCun năm 1998. Nó có 60 triệu tham số và tốn khoảng từ năm đến sáu ngày huấn luyện trên hai GPU GTX 580 3GB. Ngày nay, với sự tiến bộ vượt bậc của GPU, chúng ta có nhiều kiến trúc CNN có cấu trúc phức tạp hơn và hoạt động rất hiệu quả trên những tập dữ liệu phức tạp. Nhưng tại thời điểm năm 2012 thì việc huấn luyện mô hình với lượng tham số và neural lớn như vậy là một vấn đề cực kỳ khó khăn.

![Sơ đồ mô hình AlexNet](images/ch2_p16_img1.png)

Về mặt tổng quan, AlexNet bao gồm 5 convolution Layer và 3 Fully connected Layers. Những convolution layer (hay còn gọi với tên khác là các filter) rút trích các thông tin hữu ích trong các bức ảnh. Trong một convolution layer bất kỳ thường bao gồm nhiều kernel có cùng kích thước. Ví dụ như convolution layer đầu tiên của AlexNet chứa 96 kernel có kích thước 11×11×3. Thông thường thì width và height của một kernel bằng nhau, và độ sâu (depth) thường bằng số lượng kênh màu.

Convolutional 1 và convolution 2 kết nối với nhau qua một Overlapping Max Pooling ở giữa. Tương tự như vậy giữa convolution 2 và convolution 3. Convolutional 3, convolution 4, convolution 5 kết nối trực tiếp với nhau, không thông qua trung gian. Convolutional 5 kết nối fully connected layer 1 thông qua một Overlapping Max pooling, tiếp theo là một fully connected layer nữa. Và cuối cùng là một bộ phân lớp softmax với 1000 lớp nhãn.

Hàm phi tuyến ReLU được sử dụng sau tất cả các convolution và fully connected layer.

## Overlapping MaxPooling

Max Pooling layer thường được sử dụng để giảm chiều rộng và chiều dài của một tensor nhưng vẫn giữ nguyên chiều sâu. Overlapping Max Pool layer cũng tương tự như Max Pool layer, ngoại trừ việc là một window của bước này sẽ có một phần chồng lên window của bước tiếp theo. Tác giả sử dụng pooling có kích thước 3×3 và bước nhảy (stride) là 2 giữa các pooling. Nghĩa là giữa pooling này và pooling khác sẽ overlapping với nhau 1 pixel. Các thí nghiệm thực tế đã chứng minh rằng việc sử dụng overlapping giữa các pooling giúp giảm độ lỗi top-1 error 0.4% và top-5 error là 0.3% khi so với việc sử dụng pooling có kích thước 2×2 và bước nhảy 2.

## Hàm phi tuyến ReLU

Bên cạnh đó, nhóm tác giả cũng sử dụng hàm phi tuyến ReLU để chèn vào giữa các lớp. Trước đây, các nhóm nghiên cứu khác thường sử dụng hàm kích hoạt là hàm Tanh hoặc hàm Sigmoid để huấn luyện mô hình neural network. AlexNet chỉ ra rằng, khi sử dụng ReLU, mô hình deep CNN sẽ huấn luyện nhanh hơn so với việc sử dụng tanh hoặc sigmoid.

![So sánh hàm ReLU và hàm Tanh. Kết quả cho thấy trên tập CIFAR-10, hàm ReLU vượt trội hơn hẳn hàm Tanh.](images/ch2_p17_img1.png)

Hình bên trên được rút ra từ bài báo chỉ ra rằng với việc sử dụng ReLU (đường nét liền trong hình), AlexNet đạt độ lỗi 25% trên tập huấn luyện và nhanh hơn gấp 6 lần so với mô hình tương tự nhưng sử dụng Tanh (đường nét đứt trong hình). Thí nghiệm trên sử dụng tập dữ liệu CIFAR-10 để huấn luyện.

## Giảm Overfitting

**Khái niệm Overfitting**: Khi bạn dạy một đứa trẻ từ 2-5 tuổi về việc cộng hai số, chúng sẽ học rất nhanh và trả lời đúng hầu hết các câu hỏi mà chúng ta đã dạy chúng. Tuy nhiên, chúng sẽ trả lời sai đối với những câu hỏi hơi lắc léo một chút (câu hỏi tương tự câu chúng ta đã dạy, nhưng thêm một xíu thông tin đòi hỏi trẻ phải suy nghĩ), hoặc các câu hỏi chưa được dạy. Lý do chúng trả lời sai những câu hỏi đó là khi trả lời những câu hỏi được dạy, chúng thường nhớ lại câu trả lời, chứ không thực sự hiểu câu hỏi. Cái này ở Việt Nam ta gọi là học vẹt.

Tương tự vậy, Neural network chính bản thân nó có khả năng học được những gì được dạy, tuy nhiên, nếu quá trình huấn luyện của bạn không tốt, mô hình có khả năng sẽ giống như những đứa trẻ trên kia, hồi tưởng lại những gì đã dạy cho chúng mà không hiểu bản chất. Và kết quả Neural Network sẽ hoạt động tốt trên tập huấn luyện nhưng kết quả trên tập test tệ. Người ta gọi trường hợp trên là overfitting.

### Tăng cường dữ liệu bằng phương pháp Mirroring

Ý tưởng của việc này là lấy ảnh trong gương của một bức hình (ảnh ảo). Nhìn vào ảnh bên dưới, bên trái là hình gốc của con mèo trong tập huấn luyện, bên phải là ảnh của con mèo khi thêm hiệu ứng hình qua gương (đơn giản là xoay qua trục y là được).

![Tăng cường dữ liệu bằng phương pháp Mirroring](images/ch2_p18_img1.png)

### Tăng cường dữ liệu bằng Random Crops

Việc lựa chọn vị trí ảnh gốc một cách ngẫu nhiên cũng giúp chúng ta có thêm một ảnh khác so với ảnh gốc ban đầu.

Nhóm tác giả của AlexNet rút trích ngẫu nhiên bức ảnh có kích thước 227×227 từ bức ảnh 256×256 ban đầu làm input đầu vào cho mô hình. Bằng cách này, chúng ta có thể tăng số lượng dữ liệu lên gấp 2048 lần bằng việc sử dụng cách này. Với việc sử dụng Data Augmentation, chúng ta đang cố gắng dạy cho mô hình rằng với việc nhìn hình con mèo qua gương, nó vẫn là con mèo, hoặc hình con mèo ở bất kỳ góc độ nào thì nó vẫn là nó.

![Tăng cường dữ liệu bằng Random Crops](images/ch2_p19_img1.png)

### DropOut

Với gần 60 triệu tham số trong tập huấn luyện, việc overfitting xảy ra là điều dễ hiểu. Các tác giả của AlexNet đã thực nghiệm nhiều cách nữa để giảm overfitting. Họ sử dụng một kỹ thuật gọi là dropout - kỹ thuật này được giới thiệu ở bài báo khác của G.E. Hinton vào năm 2012. Kỹ thuật này khá đơn giản, một neural sẽ có xác suất bị loại khỏi mô hình là 0.5. Khi một neural bị loại khỏi mô hình, nó sẽ không được tham gia vào quá trình lan truyền tiến hoặc lan truyền ngược. Cho nên, mỗi giá trị input sẽ đi qua một kiến trúc mạng khác nhau.

Kết quả là giá trị của tham số trọng số sẽ tốt hơn và khó bị overfitting hơn. Trong quá trình test, toàn bộ network được sử dụng, không có dropout, tuy nhiên, giá trị output sẽ scaled bởi tham số 0.5 tương ứng với những neural không sử dụng trong quá trình training. Với việc sử dụng dropout, chúng ta sẽ tăng gấp đôi lần lặp cần thiết để đạt được độ hội tụ, nhưng khi không sử dụng dropout, mạng AlexNet rất dễ bị overfitting.

Hiểu một cách đơn giản, khi một người học tập một cách máy móc quá, chúng ta giảm bớt lý thuyết không cần thiết cho người đó đi thì khi đi thi kết quả sẽ tốt hơn là học tập máy móc.

![Hình (a): Khi không sử dụng DropOut, việc học tập trở nên phức tạp và máy móc. Hình (b): Sử dụng DropOut loại bỏ ngẫu nhiên các layer giúp việc học trở nên đơn giản hơn.](images/ch2_p19_img2.png)

Ngày nay, việc sử dụng DropOut trong các mô hình đã trở nên không thể thiếu khi mà mô hình ngày càng phức tạp hơn, số lượng tham số trở nên lớn hơn.
