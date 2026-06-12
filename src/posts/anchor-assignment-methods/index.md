---
title: "Anchor Assignment — Từ Anchor-based đến OTA"
date: "2023-08-28"
category: "Algorithms"
tags: ["Anchor Assignment", "Anchor-free", "ATSS", "TAL", "OTA", "Label Assignment"]
readTime: "10 phút đọc"
excerpt: "Lịch sử phát triển phương pháp gán nhãn trong object detection: từ anchor-based (Faster R-CNN) đến anchor-free (FCOS), ATSS, TOOD/TAL và Optimal Transport Assignment (OTA)."
coverImage: "https://images.unsplash.com/photo-1655993810480-c15dccf9b3a0?w=1200&q=80"
featured: false
---

## Label Assignment

Trong khoảng 10 năm trở lại đây, **Label Assignment (LA)** là một trong những kĩ thuật cực kì quan trọng giúp tối ưu hiệu suất của mô hình nhận diện vật thể (object detection) trong cả nhiệm vụ phân loại nhãn và hồi quy bounding box.

Về khái niệm, hãy hiểu đơn giản rằng, mô hình object detection có 2 nhiệm vụ: **phân loại nhãn đối tượng (classification)** và **xác định vị trí của vật thể (localization)**. Để có thể vẽ được bounding box bao quanh đối tượng thì trong quá trình huấn luyện, nó sẽ cố gắng điều chỉnh vị trí và kích thước của những "base of bounding box" (được mô hình khởi tạo ban đầu: anchor boxes/points, các special points,...) về vị trí của ground truth. Tuy nhiên, việc điều chỉnh số lượng nhiều "bounding box" như vậy có thể khiến mô hình bị chậm lại và giảm độ chính xác của bounding box cuối cùng. Do đó, label assignment ra đời nhằm giải quyết vấn đề này bằng cách phân loại xem "bounding box" nào nên được điều chỉnh (positive) và phần còn lại thì bỏ qua (negative).

Label Assignment có thể được chia làm 2 loại: **anchor-based** với anchor boxes và **anchor-free** với anchor points.

## Quá trình phát triển

Ý tưởng của Label Assignment (LA) đã xuất hiện từ khá sớm. Theo quan điểm của nhiều người, LA bắt đầu được hình thành từ khoảng năm 2013–2014, với sự ra mắt của R-CNN. Việc phân chia giữa các mẫu positive và negative thông qua vùng quan tâm (region proposals) là một ví dụ điển hình của LA.

## Anchor-based

![Phương pháp đặt Anchor-based](images/algo_p136_img1.png)

Năm 2015, sự ra đời của **Faster R-CNN** đã đóng vai trò quan trọng trong việc tiêu chuẩn hóa và phổ biến quy trình LA trong phát hiện đối tượng, đặc biệt thông qua việc sử dụng anchor boxes. Trong các mô hình anchor-based (như Faster R-CNN, SSD, RetinaNet,...), các anchor boxes là những hình chữ nhật có kích thước khác nhau được định nghĩa sẵn ngay từ đầu.

Mục tiêu huấn luyện của mô hình là "kéo" những anchors này về vị trí của ground truth từ đó tạo ra các bounding boxes cuối cùng. Các anchor boxes được đặc trưng bởi hai yếu tố: **vị trí** và **kích thước**. Vị trí thường được chọn ở trung tâm của các ô grid, trong khi kích thước được xác định qua hai tham số: tỉ lệ (ratio) và độ phóng đại (scale).

Ví dụ, nếu dataset chứa nhiều đối tượng người, anchor box có thể được định nghĩa với tỉ lệ 1:2. Một thông tin ngoài lề là phiên bản đầu tiên của YOLO (YOLOv1) cũng áp dụng LA theo cách chia ảnh thành các grid cell để dự đoán vị trí tâm của đối tượng; tuy nhiên, nếu có nhiều hơn một đối tượng trong một cell, mô hình sẽ gặp hạn chế về recall. Điều này đã được khắc phục đáng kể trong YOLOv2 với việc sử dụng anchor boxes.

## Anchor-free

![Phương pháp đặt Anchor-free](images/algo_p136_img2.png)

Đến năm 2018, với **CornerNet**, sau đó là **CenterNet (2019)** và nổi bật là **FCOS (2019)**, các phương pháp anchor-free bắt đầu thu hút sự chú ý lớn của cộng đồng. Anchor-free không sử dụng các anchor boxes định sẵn mà là tập hợp các phương pháp LA không dựa trên anchor boxes. Ta có thể chia anchor-free thành hai nhóm chính:

- **Keypoint-based methods**: Các mô hình này phát hiện các điểm đặc trưng (keypoints) được xác định trước hoặc tự học, sau đó xây dựng bounding box từ các điểm đó. Ví dụ, CornerNet xác định bounding box từ hai điểm (top-left và bottom-right), ExtremeNet phát hiện bốn điểm cực trị, còn RepPoints xác định các điểm đại diện cho hình dạng và kích thước của đối tượng.

- **Center-based methods**: Ý tưởng chung của các mô hình này tương tự như anchor-based, khi đều xác định các mẫu positive và negative để điều chỉnh bounding box. Tuy nhiên, thay vì sử dụng anchor boxes (các hình chữ nhật được định sẵn vị trí và kích thước), anchor-free sử dụng **anchor point** để dự đoán khoảng cách từ điểm đó đến 4 cạnh của bounding box. Điều này giúp giảm bớt số lượng siêu tham số liên quan đến kích thước. (Lưu ý rằng, nếu để ý, YOLOv1 cũng có thể được coi là một mô hình thuộc loại anchor-free.)

## RetinaNet và FCOS

![So sánh hiệu suất của RetinaNet và FCOS với cấu trúc FPN](images/algo_p137_img1.png)

Trong giai đoạn từ 2017–2019, **RetinaNet** và **FCOS** là hai đại diện tiêu biểu cho xu hướng Label Assignment:

- **RetinaNet** khắc phục mất cân bằng giữa positive và negative anchor boxes bằng **Focal Loss**, sử dụng 9 loại anchor boxes và ngưỡng IoU là 0.5.
- **FCOS** sử dụng các quy chuẩn về khoảng hồi quy từ candidate positive points ở các stride khác nhau để chọn ra các positive samples tối ưu. Đồng thời, FCOS kết hợp Classification với **Centerness** nhằm cải thiện bounding box regression.

Tuy nhiên, cả hai mô hình này vẫn phụ thuộc vào các quy tắc cố định như kích thước anchor boxes hay khoảng hồi quy $(m_i)$, khiến việc tối ưu hóa cho các bài toán khác nhau gặp khó khăn.

## ATSS

![Một số cách tính Anchors](images/algo_p138_img1.png)

Giai đoạn từ 2019–2021 tập trung vào việc khắc phục khó khăn trong việc điều chỉnh hyperparameters của RetinaNet và FCOS. **ATSS (Adaptive Training Sample Selection)** kết hợp ưu điểm của cả hai mô hình trên. Với mỗi ground truth, ATSS chọn ra các candidate positive samples (tương tự như FCOS), sau đó chọn $k$ anchor boxes có center gần với ground truth nhất ở mỗi stride. Ngưỡng IoU được xác định bằng **trung bình cộng độ lệch chuẩn** của phân phối IoU này.

Bằng cách này, ATSS biến tham số khó điều chỉnh như IoU threshold thành một tham số dễ kiểm soát hơn ($k$), đồng thời tận dụng khoảng cách với tâm của ground truth. Một số phương pháp khác cùng hướng tiếp cận gồm PAA (Point-based Anchor Assignment) và OTA.

## Task-aligned One-stage Object Detection (TOOD)

Xu hướng mới đây trong Label Assignment là làm cho mô hình **tự học cách gán nhãn**, điển hình là TOOD (Task-aligned One-stage Object Detection). TOOD nhận thấy rằng việc tách riêng hai nhiệm vụ classification và localization có thể dẫn đến sự không nhất quán trong việc tối ưu hóa anchor (anchor points cho anchor-free và anchor boxes cho anchor-based), phụ thuộc vào đặc điểm của đối tượng.

![So sánh giữa IoU giữa ATSS và TOOD](images/algo_p138_img2.png)

TOOD giới thiệu **Task-aligned head (T-head)** và **Task Alignment Learning (TAL)** để kết hợp hai nhiệm vụ classification và localization một cách đồng thời. Cụ thể, TOOD tính:

$$t = s^\alpha \times u^\beta$$

Với $s$ và $u$ lần lượt là ma trận dự đoán của classification và bounding box branches, còn $\alpha$ và $\beta$ là hyperparameters điều chỉnh ảnh hưởng của từng branch.

Mỗi ground truth sẽ chọn $m$ anchors có giá trị $t$ cao nhất làm positive samples, các anchors còn lại sẽ được coi là negative. Mục tiêu của chiến lược này là chọn được các anchors có khả năng dự đoán chính xác cả về score và localization.

## OTA — Optimal Transport Assignment

![Các chiến lược gán nhãn của RetinaNet và FCOS](images/algo_p139_img1.png)

**OTA (Optimal Transport Assignment)** — các bộ dò đối tượng dựa trên CNN như YOLO, RetinaNet, FCOS, CenterNet, v.v., phát hiện đối tượng bằng cách dự đoán nhãn phân loại và hồi quy các độ lệch cho một tập hợp các anchor được định nghĩa sẵn. Để huấn luyện các bộ dò này, việc xác định mục tiêu phân loại (cls) và hồi quy (reg) cho mỗi anchor là một quy trình cần thiết, được gọi là **gán nhãn trong phát hiện đối tượng**.

Các mô hình khác nhau có các chiến lược riêng để ghép nối mỗi anchor với một đối tượng ground-truth (gt) hoặc với nền:

- **RetinaNet** sử dụng chỉ số IoU để phân chia các anchor box từ các cấp độ của pyramid thành các anchor dương và âm. Đầu tiên, nó gán nhãn cho anchor box tốt nhất của mỗi đối tượng và đánh dấu các anchor box có IoU $> \theta_p$ là dương; các anchor box có IoU $< \theta_n$ được xác định là âm, trong khi các anchor còn lại bị bỏ qua trong quá trình huấn luyện.
- **FCOS** phân chia các anchor point dựa trên ràng buộc về không gian và tỉ lệ. Nó đầu tiên chọn các mẫu positive candidate từ tập các anchor point nằm trong hộp gt, sau đó chọn các mẫu dương cuối cùng dựa trên khoảng tỉ lệ được xác định cho mỗi cấp của pyramid.

### Vấn đề Anchor mơ hồ

![Minh họa các anchor point mơ hồ trong phát hiện đối tượng](images/algo_p140_img1.png)

Tuy nhiên, các phương pháp trên chỉ tập trung vào từng đối tượng gt riêng lẻ mà không xem xét thông tin ngữ cảnh toàn cục. Các cách tiếp cận này gặp khó khăn với các **anchor mơ hồ** — các anchor có thể đủ điều kiện trở thành mẫu dương cho nhiều gt cùng lúc. Việc gán một anchor mơ hồ cho bất kỳ gt (hoặc nền) nào một cách tùy tiện có thể gây ra các vấn đề trong quá trình huấn luyện và suy luận.

Do đó, một chiến lược gán nhãn tốt hơn cần từ bỏ việc tối ưu hoá riêng rẽ cho từng gt mà hướng tới **tối ưu hoá toàn cục**, tức là tìm ra sự gán nhãn với độ tin cậy cao cho tất cả các gt trong một ảnh.

### Vấn đề Vận chuyển Tối ưu (Optimal Transport Problem)

Để giải quyết vấn đề này, các tác giả đề xuất việc định hình gán nhãn như một bài toán **Vận chuyển Tối ưu (Optimal Transport - OT)** — một dạng đặc biệt của Lập trình Tuyến tính (Linear Programming - LP) trong Lý thuyết Tối ưu.

Vấn đề Vận chuyển Tối ưu (OT) được mô tả như sau: giả sử trong một khu vực nhất định có $m$ nhà cung cấp và $n$ người tiêu dùng. Nhà cung cấp thứ $i$ có $s_i$ đơn vị hàng hóa, trong khi người tiêu dùng thứ $j$ cần $d_j$ đơn vị hàng hóa. Chi phí vận chuyển cho mỗi đơn vị hàng hóa từ nhà cung cấp $i$ đến người tiêu dùng $j$ được ký hiệu là $c_{ij}$. Mục tiêu của bài toán OT là tìm ra một kế hoạch vận chuyển:

$$\pi^* = \{\pi_{i,j} \mid i = 1, 2, \ldots, m;\; j = 1, 2, \ldots, n\}$$

sao cho tất cả hàng hóa từ các nhà cung cấp có thể được vận chuyển đến người tiêu dùng với tổng chi phí vận chuyển tối thiểu:

$$\min_{\pi} \sum_{i=1}^{m} \sum_{j=1}^{n} c_{ij} \pi_{ij}$$

với các ràng buộc:

$$\sum_{j=1}^{n} \pi_{ij} = s_i, \quad \forall i = 1, \ldots, m$$

$$\sum_{i=1}^{m} \pi_{ij} = d_j, \quad \forall j = 1, \ldots, n$$

$$\pi_{ij} \geq 0$$

Đây là một bài toán lập trình tuyến tính có thể giải trong thời gian đa thức. OTA sử dụng một phương pháp lặp nhanh, được gọi là **Sinkhorn-Knopp**, để giải bài toán này.

### OT cho Gán Nhãn

Giả sử có $m$ mục tiêu ground-truth và $n$ anchor cho một ảnh đầu vào $I$. Chúng ta xem mỗi gt như một nhà cung cấp có $k$ đơn vị nhãn dương (tức, $s_i = k$) và mỗi anchor như một người tiêu dùng cần một đơn vị nhãn (tức, $d_j = 1$). Chi phí $c_{fg}$ để vận chuyển một đơn vị nhãn dương từ $\text{gt}_i$ đến anchor $a_j$ được định nghĩa là tổng có trọng số của các hàm mất mát về phân loại (cls) và hồi quy (reg):

$$c_{fg}(\text{gt}_i, a_j) = \lambda_\text{cls} \mathcal{L}_\text{cls}(\text{gt}_i, a_j) + \lambda_\text{reg} \mathcal{L}_\text{reg}(\text{gt}_i, a_j)$$

Bên cạnh đó, một tập hợp lớn các anchor được xem là mẫu âm trong quá trình huấn luyện. Các tác giả giới thiệu một nhà cung cấp khác — **background (nền)** — chỉ cung cấp các nhãn âm. Số lượng nhãn âm mà nền có thể cung cấp là $n - m \times k$. Chi phí để vận chuyển một đơn vị nhãn âm từ nền đến anchor $a_j$ được định nghĩa là:

$$c_{bg}(a_j) = \mathcal{L}_\text{cls}(\emptyset, a_j)$$

trong đó $\emptyset$ biểu thị lớp nền.

Vector cung ứng $s$ cần được cập nhật tương ứng như sau:

$$s = \left\{\underbrace{k, k, \ldots, k}_{m \text{ gt}},\; n - m \times k\right\}$$

Với ma trận chi phí, vector cung ứng $s$ và vector nhu cầu $d$ đã có, kế hoạch vận chuyển tối ưu $\pi^*$ có thể được tìm ra bằng cách giải bài toán OT này thông qua phương pháp lặp **Sinkhorn-Knopp**. Lưu ý rằng, OTA chỉ tăng thời gian huấn luyện tổng cộng chưa đến **20%** và hoàn toàn không tốn thêm chi phí trong giai đoạn kiểm tra.

## Tóm tắt lịch sử phát triển

| Năm | Phương pháp | Đặc điểm chính |
|---|---|---|
| 2015 | Faster R-CNN | Anchor-based, IoU threshold cố định |
| 2017 | RetinaNet | Focal Loss, 9 anchor types |
| 2019 | FCOS | Anchor-free, center-based |
| 2019 | CornerNet, CenterNet | Anchor-free, keypoint-based |
| 2019–2021 | ATSS | Adaptive threshold, kết hợp hai hướng |
| 2021 | TOOD/TAL | Task-aligned, học cách gán nhãn |
| 2021 | OTA | Optimal Transport, tối ưu toàn cục |
