# Sơ đồ cơ sở dữ liệu Mộc Café

Sơ đồ được đối chiếu với PostgreSQL 16 sau [migration 012](../../db/migrations/012_managed_domain.sql). Có **36 bảng**, **314 cột**, **49 khóa ngoại** và **8 view**. Số bảng bao gồm `schema_migrations`.

Các số liệu trên thuộc schema `public`. Khi Agent cấp quán, ứng dụng còn có bảng kỹ thuật `moc_ops.binding`. Migration 012 bổ sung `local_domain` cho bản cài được quản lý. Trường này có thể trống và chỉ dùng khi thử [tên miền riêng trên máy](../KIEN-TRUC.md#tên-miền-thử-trên-máy).

## ERD vật lý theo nghiệp vụ

[**Xem sơ đồ**](erd/) · [PDF một trang](erd/Moc-Cafe.pdf) · [Ảnh gốc](erd/Moc-Cafe.png) · [Chỉnh sửa với draw.io](erd/Moc-Cafe.drawio) · [HTML tương tác](erd/index.html) · [SVG](erd/Moc-Cafe.svg) · [DBML](erd/Moc-Cafe.dbml)

Chín màu nền phân tách các nhóm nghiệp vụ. Mỗi bảng có đủ cột, kiểu dữ liệu, khóa và điều kiện cho phép `NULL`. Các đường chân quạ nối trực tiếp từng cột FK với cột được tham chiếu. [Xem cách đọc và xuất lại sơ đồ](erd/#ký-hiệu).

[![ERD Mộc Café với 9 vùng nền theo nghiệp vụ](erd/Moc-Cafe.png)](erd/Moc-Cafe.png)

## Tài liệu bổ sung

| Bạn muốn | Tệp cần mở |
| --- | --- |
| Chọn từng bảng, xem cột, ràng buộc và các bảng liên quan | [HTML tương tác](Moc-Cafe-ERD.html) · Tải tệp bằng **Download raw file** trên GitHub rồi mở bằng trình duyệt. Dùng được ngoại tuyến. |
| Đọc theo từng nghiệp vụ hoặc in | [PDF 7 trang](Moc-Cafe-DB.pdf) |
| Xem bố cục dọc tạo từ Mermaid | [Sơ đồ SVG](Moc-Cafe-ERD.svg) |
| Chỉnh sửa bản Mermaid | [Mã nguồn Mermaid](Moc-Cafe-ERD.mmd) |

## Kiến trúc tổng thể

[![Sơ đồ kết nối React, NestJS, PostgreSQL và Redis cùng danh sách bảng theo nghiệp vụ](Kien-truc.png)](Kien-truc.png)

## Đọc sơ đồ từ một đơn hàng

Mỗi đơn thuộc đúng một ca qua `orders.shift_id`. Đơn mang đi có thể để trống `orders.table_id`. Một đơn có thể có nhiều dòng thu hoặc hoàn tiền trong `payments`, cùng trỏ về `orders.id`.

[![Năm khóa ngoại của orders và sáu bảng tham chiếu đến orders](Don-hang.png)](Don-hang.png)

Trong hình, mũi tên đi từ khóa ngoại (FK) đến khóa chính (PK). Dấu `?` cho biết cột có thể để trống. `0..1` nghĩa là tối đa một bản ghi, còn `0..N` nghĩa là không có hoặc có nhiều bản ghi.

Các món và định mức tại thời điểm đặt hàng được lưu trong `orders.items` và `orders.needs` dưới dạng JSONB. Trang 6 của [bản PDF](Moc-Cafe-DB.pdf) phân biệt các liên kết do ứng dụng xử lý với khóa ngoại do PostgreSQL kiểm tra. Trang 7 liệt kê nguồn dữ liệu cho từng view.

Sơ đồ phản ánh cấu trúc tại thời điểm xuất. Khi thay đổi cơ sở dữ liệu, hãy đối chiếu với [các migration](../../db/migrations/) và cập nhật các bản xuất tương ứng.
