---
title: "YOLOR — Học một biểu diễn duy nhất cho mọi tác vụ"
date: "2024-03-13"
category: "Object Detection"
tags: ["YOLOR", "Implicit Knowledge", "Multi-task Learning", "Object Detection"]
readTime: "7 phút đọc"
excerpt: "YOLOR (You Only Learn One Representation) — mô hình đa nhiệm của nhóm YOLOv4, kết hợp kiến thức tường minh và tiềm ẩn để cải thiện độ chính xác mà gần như không tăng chi phí tính toán."
coverImage: "https://images.unsplash.com/photo-1674027444485-cec3da58eef4?w=1200&q=80"
featured: false
---

## Overview

YOLOR được công bố trên ArXiv vào tháng 5 năm 2021 bởi cùng một nhóm nghiên cứu của YOLOv4. YOLOR là viết tắt của "You Only Learn One Representation". Trong bài báo này, các tác giả đã áp dụng một phương pháp học đa nhiệm (multi-task learning) khác biệt, nhằm tạo ra một mô hình duy nhất cho nhiều nhiệm vụ (ví dụ: phân loại, phát hiện, ước lượng tư thế) bằng cách học một đại diện tổng quát và sử dụng các sub-network để tạo ra các đại diện cụ thể cho từng nhiệm vụ.

Với nhận thức rằng phương pháp học chung truyền thống thường dẫn đến việc tạo ra các đặc trưng không tối ưu, YOLOR hướng đến việc khắc phục điều này bằng cách mã hóa kiến thức ngầm trong mạng nơ-ron, áp dụng cho nhiều nhiệm vụ khác nhau, tương tự như cách con người sử dụng kinh nghiệm quá khứ để giải quyết các vấn đề mới.

## Kiến trúc mạng

Về mặt tổng quan kiến trúc mạng trong YOLOR tương tự với kiến trúc mạng của YOLOv4.

![Kiến trúc tổng quát mô hình YOLOR được đề xuất](images/yolo_p57_img1.png)

### Điểm mới trong mô hình YOLOR

Ý tưởng chính của bài báo là sử dụng những Implicit Knowledge để cải thiện độ chính xác của mô hình. Đây là một ý tưởng rất đột phá. Phương pháp này tăng rất ít các tính toán cần thiết nhưng hiệu quả mang lại rất đáng kể.

Định nghĩa về Implicit Knowledge ở trong bài báo này khác với định nghĩa chung của mạng nơ ron. Trong mạng nơ ron, những đặc trưng thu được từ những lớp nông (shallow layer) được gọi là kiến thức tường minh, những đặc trưng thu được từ những lớp sâu (deep layer) được gọi là Implicit Knowledge. Trong bài báo này:

- **Kiến thức tường minh** (Explicit Knowledge): những hiểu biết được trích xuất từ ảnh đầu vào.
- **Implicit Knowledge**: những hiểu biết không được trích xuất từ ảnh đầu vào.

Để dễ hình dung: kiến thức tường minh được tính toán từ ảnh đầu vào trong quá trình forward. Trong khi đó, Implicit Knowledge không phụ thuộc vào ảnh đầu vào trong quá trình forward — chúng là những đặc trưng cố định đóng vai trò giống như các tham số trong mô hình.

## Cách mô hình hoá Implicit Knowledge

Implicit Knowledge có thể được mô hình hoá dưới dạng:

1. Một mạng nơ rơn (neural network)
2. Một véc tơ
3. Tích của hai ma trận

![Các cách mô hình hoá Implicit Knowledge](images/yolo_p58_img1.png)

Cần phân biệt giữa kiến thức tiềm ẩn nguyên thuỷ và biểu diễn tiềm ẩn:

- Implicit Knowledge nguyên thuỷ được sử dụng để tính biểu diễn tiềm ẩn.
- Biểu diễn tiềm ẩn này sau đó được sử dụng để kết hợp với biểu diễn tường minh (được trích xuất từ ảnh đầu vào) để đưa ra kết quả của mô hình.
- Trong trường hợp mô hình hoá dưới dạng véc tơ, Implicit Knowledge nguyên thuỷ cũng chính là biểu diễn tiềm ẩn.
- Trong trường hợp sử dụng mạng nơ rơn và tích của hai ma trận, biểu diễn tiềm ẩn được tính theo tham số tương ứng là **W** và **c**.

Do biểu diễn tiềm ẩn không phụ thuộc vào ảnh đầu vào, nên bất kể Implicit Knowledge được mô hình hoá phức tạp như nào thì biểu diễn tiềm ẩn vẫn có thể được đơn giản thành các véc tơ khi inference.

## Kết hợp Explicit Knowledge và Implicit Knowledge

Đẳng thức cho dự đoán của mô hình được đề xuất có thể được viết tổng quát như sau:

$$y = f_\theta(x) \star g_\phi(z)$$

Trong đó:

- $\theta$ là các tham số của mạng nơ ron, $f_\theta$ biểu thị phép biến đổi của mạng nơ ron.
- $\phi$ là tham số sử dụng để sinh biểu diễn tiềm ẩn, $g_\phi$ là phép biến đổi để phục vụ cho việc kết hợp kiến thức tường minh và Implicit Knowledge.
- Toán tử $\star \in \{+, \cdot, \oplus\}$ (cộng, nhân, nối) là toán tử được sử dụng để kết hợp $f_\theta$ và $g_\phi$.

![Minh hoạ các toán tử kết hợp: (a) Input, (b) "+" phép cộng, (c) "×" phép nhân và (d) "⊕" phép kết hợp](images/yolo_p58_img2.png)

## Áp dụng Implicit Knowledge vào mô hình

Trong YOLOR, Implicit Knowledge được áp dụng vào phần Head của mô hình để tăng khả năng dự đoán.

![Mô hình YOLOv4-CSP được áp dụng thêm Implicit Knowledge để tăng khả năng dự đoán và tăng FPS đầu ra](images/yolo_p59_img1.png)

Implicit Knowledge được đưa vào tại những chỗ mũi tên chỉ để cải thiện các task tương ứng: **feature alignment**, **multi-task**, **prediction refinement**.

Các toán tử kết hợp $\star$ được chứng minh bằng thực nghiệm là sẽ cho kết quả tốt hơn nếu nó phù hợp với ý nghĩa về mặt vật lý của task:

- Toán tử **cộng (+)** được sử dụng cho feature alignment.
- Toán tử **nhân (·)** được sử dụng cho prediction refinement.

## Ưu và nhược điểm của YOLOR

### Ưu điểm

**Góc độ mô hình:**

- **Khả năng tổng hợp kiến thức tường minh và tiềm ẩn:** YOLOR sử dụng kỹ thuật kết hợp giữa kiến thức tường minh và Implicit Knowledge, giúp mô hình học được cả thông tin biểu hiện rõ ràng và thông tin ẩn sâu trong dữ liệu, cải thiện khả năng khái quát hóa và hiệu suất trên nhiều loại tác vụ.
- **Hiệu suất cao trên nhiều tác vụ thị giác máy tính:** Mô hình được tối ưu hóa không chỉ cho việc phát hiện đối tượng mà còn cho các nhiệm vụ như căn chỉnh đặc trưng và cải thiện dự đoán.
- **Hỗ trợ xử lý đa tác vụ (multi-task):** Mô hình có khả năng xử lý đồng thời nhiều tác vụ mà không cần đào tạo lại từng phần riêng lẻ, nhờ khả năng chia sẻ thông tin giữa các phần khác nhau trong mạng.

**Góc độ kỹ thuật:**

- **Kết hợp toán tử linh hoạt:** Các toán tử như cộng, nhân hoặc nối được sử dụng để kết hợp kiến thức, phù hợp với ý nghĩa vật lý của từng tác vụ cụ thể.
- **Tối ưu hóa trong việc sử dụng Implicit Knowledge:** YOLOR tích hợp các kỹ thuật tiên tiến như học tiềm ẩn (implicit learning) và biểu diễn tiềm ẩn (implicit representation), giúp mô hình khai thác các thông tin ẩn mà các phương pháp truyền thống có thể bỏ qua.

### Nhược điểm

**Góc độ mô hình:**

- **Độ phức tạp cao:** Việc tích hợp cả kiến thức tường minh và tiềm ẩn làm cho mô hình trở nên phức tạp, dẫn đến khó khăn trong việc thiết kế và điều chỉnh các thành phần mạng.
- **Phụ thuộc vào dữ liệu đa dạng:** Mô hình yêu cầu dữ liệu đào tạo phong phú và đa dạng để khai thác hiệu quả cả kiến thức tường minh và tiềm ẩn, gây khó khăn nếu dữ liệu không đầy đủ hoặc không đồng nhất.

**Góc độ kỹ thuật:**

- **Khả năng giải thích hạn chế:** Các biểu diễn tiềm ẩn có thể khó hiểu và phân tích, làm giảm tính minh bạch của mô hình, gây khó khăn trong việc giải thích và kiểm tra lỗi.
- **Khó tích hợp vào các ứng dụng cụ thể:** Do tính linh hoạt và phức tạp của YOLOR, việc áp dụng mô hình vào các ứng dụng cụ thể yêu cầu điều chỉnh kỹ thuật và cấu hình phù hợp, đòi hỏi thời gian và kiến thức chuyên môn cao.
