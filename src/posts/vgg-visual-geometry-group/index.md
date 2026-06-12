---
title: "VGG - Visual Geometry Group và ý tưởng kernel 3×3"
date: "2024-02-20"
category: "Deep Learning"
tags: ["VGG", "VGG16", "CNN", "ImageNet", "Deep Learning"]
readTime: "7 phút đọc"
excerpt: "VGG16 (2014) - kiến trúc CNN từ Đại học Oxford, đạt 92.7% top-5 accuracy trên ImageNet bằng cách xếp chồng các kernel 3×3 nhỏ thay vì dùng kernel lớn như AlexNet."
coverImage: "https://images.unsplash.com/photo-1674027444485-cec3da58eef4?w=1200&q=80"
featured: false
---


VGG16 là một mô hình mạng nơ-ron tích chập được đề xuất bởi K. Simonyan và A. Zisserman từ Đại học Oxford trong bài báo *"Mạng tích chập rất sâu để nhận dạng hình ảnh quy mô lớn"*. Mô hình đạt được 92,7% độ chính xác kiểm tra top 5 trong ImageNet, là bộ dữ liệu gồm hơn 14 triệu hình ảnh thuộc 1000 lớp. Đây là một trong những mô hình nổi tiếng được gửi đến ILSVRC-2014. Nó tạo ra sự cải tiến so với AlexNet bằng cách thay thế các bộ lọc lớn có kích thước hạt nhân (11 và 5 trong lớp tích chập thứ nhất và thứ hai) bằng nhiều bộ lọc có kích thước hạt nhân 3×3 lần lượt. VGG16 đã được đào tạo trong nhiều tuần và đang sử dụng GPU NVIDIA Titan Black. Thuật toán này vượt trội hơn hẳn so với thuật toán trước đó là AlexNet.

## Đầu vào

Tương tự như mạng AlexNet (mục 2.4.1), nhưng ở đây VGG thay đổi đầu vào thành kích thước 224×224×3 thay vì kích thước 227×227×3 như mạng AlexNet. VGG chọn kích thước đầu vào 224×224 thay vì 227×227 như AlexNet do các lý do liên quan đến thiết kế kiến trúc và mục tiêu tối ưu hóa mạng.

Thứ nhất, VGG sử dụng kernel 3×3 với padding 1 để giữ nguyên kích thước không gian sau mỗi tầng tích chập. Kích thước 224×224 giúp đảm bảo tính đồng nhất qua các tầng và dễ dàng tính toán kích thước của feature map trong toàn mạng.

Thứ hai, việc sử dụng kích thước nhỏ hơn một chút giúp tiết kiệm tài nguyên tính toán, đặc biệt khi VGG có số tầng tích chập lớn (16 hoặc 19 tầng), đòi hỏi lượng tính toán cao.

Cuối cùng, lựa chọn này phản ánh triết lý thiết kế của VGG, tập trung vào các kernel nhỏ và nhiều tầng, khác biệt với cách tiếp cận của AlexNet, vốn sử dụng kernel lớn hơn (11×11) và không dùng padding. Như vậy, kích thước 224×224 không chỉ phù hợp với chiến lược của VGG mà còn tối ưu hóa hiệu suất và tài nguyên.

## Kiến trúc mạng

VGG có một số phiên bản như VGG16, VGG19,... Các phiên bản này chỉ khác nhau ở số lượng lớp, do đó bài này mình chỉ nói tới VGG16.

![Kiến trúc mạng VGG16](images/ch2_p20_img1.png)

Đầu vào cho lớp conv1 có kích thước cố định 224×224 hình ảnh RGB. Hình ảnh được truyền qua một chồng các lớp tích chập (conv.), trong đó các bộ lọc được sử dụng với một trường tiếp nhận rất nhỏ: 3×3 (là kích thước nhỏ nhất để nắm bắt khái niệm trái/phải, lên/xuống, giữa). Trong một trong các cấu hình, nó cũng sử dụng bộ lọc tích chập 1×1, có thể được coi là sự biến đổi tuyến tính của các kênh đầu vào (tiếp theo là phi tuyến tính). Sải chân tích chập được cố định ở 1 pixel; khoảng đệm không gian của đầu vào lớp chuyển đổi sao cho độ phân giải không gian được giữ nguyên sau khi tích chập, tức là khoảng đệm là 1 pixel cho các lớp 3×3.

Gộp không gian được thực hiện bởi năm lớp gộp tối đa, theo sau một số lớp tích chập (không phải tất cả các lớp tích chập đều được theo sau bởi gộp tối đa). Max-pooling được thực hiện trên cửa sổ 2×2 pixel, với sải chân 2.

Ba lớp được kết nối hoàn toàn (FC) tuân theo một ngăn xếp các lớp tích chập (có độ sâu khác nhau trong các kiến trúc khác nhau): hai lớp đầu tiên có 4096 kênh mỗi lớp, lớp thứ ba thực hiện phân loại ILSVRC 1000 chiều và do đó chứa 1000 kênh (một kênh cho mỗi lớp). Lớp cuối cùng là lớp soft-max. Cấu hình của các lớp được kết nối hoàn toàn giống nhau trong tất cả các mạng.

Tất cả các lớp ẩn đều được trang bị tính phi tuyến tính chỉnh lưu (ReLU). Cũng cần lưu ý rằng không có mạng nào (ngoại trừ một) chứa chuẩn hóa phản hồi cục bộ (LRN), chuẩn hóa như vậy không cải thiện hiệu suất trên bộ dữ liệu ILSVRC, nhưng dẫn đến tăng mức tiêu thụ bộ nhớ và thời gian tính toán.
