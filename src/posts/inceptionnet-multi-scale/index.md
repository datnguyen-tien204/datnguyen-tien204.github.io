---
title: "InceptionNet - Học đặc trưng đa tỉ lệ song song"
date: "2023-11-04"
category: "Deep Learning"
tags: ["InceptionNet", "GoogLeNet", "Inception Module", "CNN", "ImageNet"]
readTime: "8 phút đọc"
excerpt: "InceptionNet (GoogLeNet, 2014) - kiến trúc CNN của Google giành ILSVRC 2014, sử dụng các khối Inception để học song song đặc trưng ở nhiều tỉ lệ khác nhau qua các tích chập 1×1, 3×3, 5×5."
coverImage: "https://images.unsplash.com/photo-1644088379091-d574269d422f?w=1200&q=80"
featured: false
---


InceptionNet là một kiến trúc mạng nơ-ron tích chập (CNN) mà Google đã phát triển để cải thiện hiệu suất của các CNN trước đó trên điểm chuẩn ImageNet Large Scale Visual Recognition Challenge (ILSVRC). Nó sử dụng "mô-đun khởi đầu" áp dụng kết hợp các tích chập 1×1, 3×3 và 5×5 trên dữ liệu đầu vào và sử dụng các bộ phân loại phụ trợ để cải thiện hiệu suất. InceptionNet đã giành chiến thắng trong cuộc thi ILSVRC 2014 và đã được sử dụng trong nhiều ứng dụng khác nhau, bao gồm phân loại hình ảnh, phát hiện đối tượng và phân đoạn hình ảnh.

## Khối Inception

Các mạng nơ-ron tích chập thông thường sử dụng các lớp tích chập và gộp để trích xuất đặc trưng từ dữ liệu đầu vào. Tuy nhiên, các mạng này thường bị giới hạn trong việc nắm bắt các đặc trưng cục bộ hoặc toàn cục vì chúng thường tập trung vào một trong hai khía cạnh này. Khối Inception trong kiến trúc InceptionNet được thiết kế để giải quyết vấn đề này bằng cách học kết hợp các đặc trưng cục bộ và toàn cục từ dữ liệu đầu vào.

Khối Inception giải quyết vấn đề này thông qua thiết kế mô-đun, cho phép mạng học một loạt các bản đồ đặc trưng ở các quy mô khác nhau. Các bản đồ đặc trưng này sau đó được nối với nhau để tạo thành một biểu diễn toàn diện hơn về dữ liệu đầu vào. Điều này cho phép mạng nắm bắt một loạt các đặc trưng, bao gồm cả đặc trưng cấp thấp và cấp cao, hữu ích cho các nhiệm vụ như phân loại hình ảnh.

![Kiến trúc khối Inception](images/ch2_p24_img1.png)

Nhờ sử dụng các khối Inception, kiến trúc InceptionNet có thể học được một tập hợp đặc trưng toàn diện hơn từ dữ liệu đầu vào, cải thiện hiệu suất của mạng trong các nhiệm vụ như phân loại hình ảnh.

## Mô-đun Inception

Mô-đun Inception là một tính năng chính của kiến trúc mạng nơ-ron tích chập InceptionNet. Đây là các khối lớp được thiết kế để học sự kết hợp của các đặc trưng cục bộ và toàn cục từ dữ liệu đầu vào. Mô-đun Inception bao gồm một loạt các lớp tích chập và gộp nhỏ hơn, được kết hợp để cho phép mạng học các đặc trưng không gian và thời gian từ dữ liệu đầu vào.

Ý tưởng chính của mô-đun Inception là học nhiều bản đồ đặc trưng ở các tỷ lệ khác nhau và sau đó nối chúng lại với nhau để tạo thành một biểu diễn toàn diện hơn về dữ liệu đầu vào. Điều này cho phép mạng nắm bắt một loạt các đặc trưng cấp thấp và cấp cao, hữu ích cho các nhiệm vụ như phân loại hình ảnh.

![Mô-đun Inception sử dụng nhiều nhánh để trích xuất các đặc trưng](images/ch2_p25_img1.png)

Các mô-đun Inception có thể được thêm vào mạng ở nhiều điểm khác nhau, tùy thuộc vào mức độ phức tạp mong muốn và kích thước dữ liệu đầu vào. Chúng ta cũng có thể tùy chỉnh chúng bằng cách thay đổi số lượng và kích thước của các lớp tích chập và gộp, cũng như loại hàm kích hoạt phi tuyến được sử dụng.

## Cách thức hoạt động của Mô-đun Inception

- Mô-đun Inception là một khối xây dựng được sử dụng trong kiến trúc mạng Inception cho CNN.
- Nó cải thiện hiệu suất bằng cách cho phép áp dụng nhiều bộ lọc tích chập song song lên dữ liệu đầu vào.
- Cấu trúc cơ bản của mô-đun Inception là sự kết hợp của nhiều bộ lọc tích chập có kích thước khác nhau (ví dụ: 1×1, 3×3, 5×5) và các sải chân khác nhau (ví dụ: 1, 2) áp dụng song song.
- Đầu ra của mỗi bộ lọc được ghép lại để tạo thành một bản đồ đặc trưng duy nhất.
- Mô-đun Inception cũng bao gồm một lớp gộp tối đa, chọn giá trị lớn nhất từ một tập hợp các vùng không chồng chéo trong dữ liệu đầu vào.
- Việc sử dụng nhiều bộ lọc song song và các lớp gộp tối đa cho phép mô-đun Inception trích xuất các đặc trưng ở các quy mô và độ phân giải khác nhau, cải thiện khả năng nhận dạng các mẫu trong dữ liệu đầu vào.

Tích chập 1×1 ít tốn kém hơn về mặt tính toán so với các bộ lọc tích chập lớn hơn vì chúng yêu cầu ít tham số hơn. Vì kích thước kernel là 1×1, nó chỉ có một bộ trọng số, ít hơn nhiều so với các kernel lớn hơn. Tích chập 1×1 cũng yêu cầu ít bộ nhớ hơn để lưu trữ trọng số và ít tính toán hơn để thực hiện phép tích chập. Các kernel nhỏ này hiệu quả hơn khi áp dụng trên các bản đồ đặc trưng có chiều thấp, giúp giảm số lượng phép tính và bộ nhớ cần thiết. Việc sử dụng tích chập 1×1 cũng cho phép giảm chiều, giúp giảm số lượng tham số trong mạng và cải thiện hiệu suất.
