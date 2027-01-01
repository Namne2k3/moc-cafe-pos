# ERD Mộc Café theo nhóm nghiệp vụ

Sơ đồ vật lý của schema `public` trên PostgreSQL sau [migration 012](../../../db/migrations/012_managed_domain.sql). **36 bảng, 314 cột và 49 khóa ngoại** nằm trên một trang, chia thành **9 vùng nền**. Mỗi bảng xuất hiện một lần. Đường nối đi từ cột khóa ngoại đến đúng cột được tham chiếu, kể cả khi hai bảng thuộc hai nghiệp vụ khác nhau.

[**Xem PDF một trang**](Moc-Cafe.pdf) · [**Mở ảnh gốc**](Moc-Cafe.png) · [**Chỉnh sửa trong draw.io**](Moc-Cafe.drawio) · [**Bản tương tác ngoại tuyến**](index.html) · [SVG](Moc-Cafe.svg) · [DBML](Moc-Cafe.dbml)

[![Sơ đồ thực thể và quan hệ của Mộc Café với 9 vùng nghiệp vụ, đầy đủ các cột và khóa ngoại](Moc-Cafe.png)](Moc-Cafe.png)

## Tìm bảng và lần theo quan hệ

Trên GitHub, tải [index.html](index.html) bằng **Download raw file** rồi mở bằng trình duyệt. Tệp chứa sẵn toàn bộ sơ đồ và dùng được khi ngắt mạng.

- Chọn vùng màu hoặc tên nghiệp vụ để phóng to nhóm. Kéo để di chuyển. Dùng nút **+**, **−**, con lăn chuột hoặc hai ngón tay để đổi tỷ lệ.
- Chọn một bảng để làm nổi các quan hệ đi và đến. Chọn cột FK, đường nối hay một mục trong danh sách quan hệ bên dưới để thấy cả hai đầu. Nếu bấm vào đoạn nối chung, chọn tiếp một trong các khóa ngoại cùng đích. Bấm **Toàn cảnh** hoặc phím **Esc** để trở về.
- Thử chọn `orders` rồi chọn `orders.table_id → cafe_tables.id`. Một bàn có thể gắn với nhiều đơn. Đơn mang đi có thể để trống bàn. Với `orders.shift_id → shifts.id`, mỗi đơn phải thuộc đúng một ca.
- Trong [draw.io](Moc-Cafe.drawio), kéo phần nền để di chuyển cả nhóm. Mỗi bảng, từng dòng cột và 49 đường quan hệ đều là đối tượng chỉnh sửa được. Lưu một bản sao trước khi chỉnh tay để lần xuất kế tiếp giữ nguyên thay đổi của bạn.

## Chín vùng nền

| Vùng | Nghiệp vụ | Bảng |
| --- | --- | --- |
| 01 | Khách hàng & ưu đãi | `promotions`, `customers`, `point_entries` |
| 02 | Bán hàng & phục vụ | `cafe_tables`, `reservations`, `service_requests`, `orders` |
| 03 | Thanh toán & chứng từ | `jobs`, `payments`, `bank_events` |
| 04 | Vận hành ca | `shifts`, `routines`, `routine_checks` |
| 05 | Nhân sự & phân quyền | `staff`, `sessions`, `schedules`, `audit`, `attendance`, `payouts` |
| 06 | Mua hàng & kho | `stock_moves`, `lots`, `suppliers`, `purchases`, `ingredients` |
| 07 | Cấu hình & hệ thống | `commands`, `maintenance`, `schema_migrations`, `shop` |
| 08 | Sổ quỹ & kế hoạch | `business_plans`, `entries`, `expense_rules`, `bills` |
| 09 | Thực đơn & công thức | `recipes`, `toppings`, `products`, `photos` |

## Ký hiệu

**PK** là khóa chính. Nếu nhiều dòng cùng bảng có PK, chúng hợp thành một khóa ghép. **FK** là khóa ngoại. **UQ** đánh dấu ràng buộc duy nhất trên một cột. Dấu **?** sau kiểu dữ liệu cho biết cột cho phép `NULL`.

Ký hiệu chân quạ ở mỗi đầu biểu thị số bản ghi có thể liên kết ở phía đó. **1** là đúng một, **0..1** là tối đa một và **0..N** là từ không đến nhiều. Có ba FK duy nhất trên một cột là `entries.bill_id`, `entries.purchase_id` và `payouts.entry_id`. Chỉ mục duy nhất có điều kiện như `clocked_in` trên `attendance` vẫn cho phép nhiều bản ghi lịch sử của cùng nhân viên.

Màu đường nối theo bảng đích. Các đường cùng đến một khóa với cùng điều kiện bắt buộc có thể đi chung một đoạn. Trong ảnh, SVG, PDF và HTML, dấu chấm đánh dấu nơi chia nhánh. Hai đường cắt nhau qua khoảng trắng đi tới các đích riêng.

Các vùng nền là cách phân loại theo công việc tại quán. Tất cả bảng vẫn thuộc cùng schema. Các tham chiếu do ứng dụng xử lý trong JSONB, chẳng hạn món trong `orders.items`, và 8 view được trình bày riêng ở trang 6–7 của [tài liệu cơ sở dữ liệu](../Moc-Cafe-DB.pdf). Xem [trình tra cứu từng bảng](../Moc-Cafe-ERD.html) để đọc chi tiết ràng buộc và chỉ mục.

## Cập nhật sơ đồ

Chạy tại thư mục gốc repo sau `npm ci`. Lệnh xuất dùng Chromium của Playwright. Cài Chromium một lần bằng `npx playwright install chromium` nếu máy chưa có.

| Lệnh | Tác dụng |
| --- | --- |
| `npm run erd -- --check` | Kiểm tra checksum các migration, vị trí bảng, đường nối, nội dung HTML, SVG, draw.io, DBML, kích thước PNG và số trang PDF. Dùng được ngoại tuyến. |
| `npm run erd -- --check-db` | Kiểm tra thêm cấu trúc PostgreSQL từ `DATABASE_URL` với [bản chụp lược đồ](../../../scripts/erd/schema.json). |
| `npm run erd` | Xuất lại sáu tệp từ bản chụp, giữ nguyên dữ liệu và cấu trúc PostgreSQL. |
| `npm run erd -- --refresh` | Đọc lại siêu dữ liệu từ PostgreSQL sau khi áp dụng migration, cập nhật bản chụp và xuất sáu tệp. |

Khi đọc PostgreSQL, chương trình dùng giao dịch chỉ đọc, truy vấn danh mục hệ thống và lịch sử migration. Bản xuất không chứa bản ghi bán hàng, nhân sự hoặc khách hàng. Nếu thêm bảng hoặc FK mới, khai báo vị trí tại [layout.mjs](../../../scripts/erd/layout.mjs) và đường nối tại [routes.mjs](../../../scripts/erd/routes.mjs). Trình kiểm tra dừng nếu thiếu bảng, thiếu đường nối hoặc có đường đi xuyên qua bảng.

[Quay lại tài liệu cơ sở dữ liệu](../README.md)
