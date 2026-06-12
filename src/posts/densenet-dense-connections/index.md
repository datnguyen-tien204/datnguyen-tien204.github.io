---
title: "DenseNet - Kết nối dày đặc giữa tất cả các lớp"
date: "2023-09-02"
category: "Deep Learning"
tags: ["DenseNet", "Dense Connection", "CNN", "Growth Rate", "Concatenation"]
readTime: "9 phút đọc"
excerpt: "DenseNet mở rộng ý tưởng của ResNet lên một bước mới: thay vì cộng feature maps, DenseNet concatenate (ghép kênh) output của TẤT CẢ các lớp trước vào lớp hiện tại, giúp tái sử dụng đặc trưng tối đa."
coverImage: "https://images.unsplash.com/photo-1664447972779-316251bd8bd7?w=1200&q=80"
featured: false
---


DenseNet tận dụng ý tưởng của ResNet nhưng đưa nó lên một tầm cao mới. DenseNet cho rằng việc sử dụng toán tử cộng để kết hợp layer trước với layer sau sẽ làm giảm dòng chảy thông tin trong mạng. Khi kết hợp theo toán tử cộng, feature từ phía đằng trước có thể bị mất đi. Vì vậy, DenseNet thay toán tử cộng thành toán tử **concatenate** cho việc kết hợp, vừa giữ lại được thông tin cần thiết x(l-1) từ layer trước, mà còn vừa học thêm được F(x(l-1)), kết hợp lại với nhau làm tăng số lượng thông tin học được. Phép concatenate trong DenseNet được thực hiện trên chiều channel.

Trong ResNet, thông tin ở layer hiện tại sẽ được kết hợp với thông tin ở 1 layer trước đó. Còn trong DenseNet, thông tin ở layer hiện tại sẽ được kết hợp với thông tin ở toàn bộ layer phía trước. Về biểu diễn toán học:

**Residual Block trong ResNet:**

$$x_l = x_{l-1} + F_l(x_{l-1})$$

**DenseBlock trong DenseNet:**

$$x_l = F_l([x_{l-1},\ x_{l-2},\ \ldots,\ x_0])$$

![Sự khác biệt của kiến trúc DenseNet so với các kiến trúc trước đó](images/ch2_p26_img1.png)

## Growth Rate và Dense Block

Mỗi khi thực hiện concatenate, số lượng channels trong feature maps sẽ tăng lên. Để kiểm soát số lượng tăng trưởng channels, DenseNet sử dụng một hyper-parameter gọi là **growth rate** (k). Số lượng channel sau mỗi layer sẽ tăng lên k channels.

![Cách tăng trưởng channel trong DenseNet. "cat" là phép concatenate](images/ch2_p27_img1.png)

Tuy nhiên, nếu cứ liên tục concatenate như vậy thì số lượng channels sẽ tăng lên cực kì khủng khiếp, khiến việc tính toán trở nên nặng vô cùng. Vì vậy, sau một số lần concatenate, DenseNet sẽ sử dụng một 1×1 Conv để giảm số channels lại xuống một con số nhất định, giữ cho số channels trong Dense Block không trở nên quá lớn. Một lượt các concatenate được thực hiện trước khi đi qua Transition Layer gọi là một **Dense Block**.

![Tổng quan kiến trúc của DenseNet, được tạo nên từ 3 Dense Block và 3 Transition Layer](images/ch2_p27_img2.png)
