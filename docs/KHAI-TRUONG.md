# Bảng kiểm trước khi khai trương

## 1. Quyết định mặt bằng

- [ ] Mở [Tính hòa vốn trong quán mẫu](http://127.0.0.1:4291/bao-cao?view=ke-hoach) để xem cách tính. Tại quán thật, lưu riêng một phương án cho từng mặt bằng. Số ở bản mẫu chỉ là giả định minh họa.
- [ ] Đo số đơn có thể phục vụ trong giờ cao điểm bằng chính quầy, máy pha và số người dự kiến. So sánh số đơn theo ngày với mục tiêu hòa vốn. Thử phương án giảm 20% lượng đơn, phí giao hàng cao hơn hoặc tiền thuê tăng.
- [ ] Quyết định cách bán tại bàn, mang đi, giao hàng, có nhận đặt trước hay không, và thu trước hay sau. Chọn người phụ trách xác minh tiền, duyệt hoàn và chốt ca.

## 2. Diễn tập ở quán mẫu

Dùng [quán mẫu](http://127.0.0.1:4291) để luyện thao tác, không nhập thông tin khách thật. Trên máy chủ, mở hai cửa sổ **Bán hàng** và **Pha chế**. Mở thực đơn của một bàn trong cửa sổ riêng tư để đóng vai khách. Máy chủ chỉ mở cục bộ theo cấu hình ban đầu.

| Thao tác | Dấu hiệu đạt |
|---|---|
| Chọn một bàn, mở mã QR, chọn cỡ, thêm món và ghi chú | Tổng tiền khớp số lượng, giá và món thêm. |
| Gửi đơn, duyệt ở quầy nếu đang bật duyệt | Quầy pha chế nhận đúng một đơn. Kho giảm một lần theo công thức. |
| Khách nhấn gọi nhân viên rồi nhờ tính tiền | Bàn & đặt chỗ hiện yêu cầu. Đóng yêu cầu hỗ trợ không làm thay đổi số tiền đã thu. |
| Chọn Bắt đầu pha, Pha xong, Đã phục vụ | Màn hình khách đổi theo. Bàn còn đơn chưa thu vẫn hiện có khách. |
| Thu tiền mặt, điền số khách đưa hoặc chọn nhiều phương thức | Tiền thừa, trạng thái đơn và số tiền mặt dự kiến đúng. Không tính tiền thẻ vào két. |
| Hủy một đơn khác trước khi bắt đầu pha, thử hủy một đơn đang pha | Đơn chưa pha hoàn về lô ban đầu. Đơn đã pha giữ nguyên mức tiêu hao. |
| Khách tự đặt bàn rồi hủy bằng liên kết riêng | Lịch ở quầy cập nhật trên đúng bàn, giờ vừa hủy mở lại nếu vẫn đủ điều kiện. |
| Kiểm tra đơn còn mở, hoàn tất việc trong ca, chốt ca thử | Có thể xem phiếu bàn giao và dự trù nguyên liệu cần mua trong Kho hàng. |

Quán mẫu có sẵn đơn đang xử lý. Muốn chốt ca mẫu cần xử lý các đơn đó. Các thay đổi ở quán mẫu vẫn được lưu sau khi khởi động lại.

## 3. Chuẩn bị dữ liệu quán thật

- [ ] Mở [quán thật](http://127.0.0.1:4290), mở [liên kết kích hoạt](TAI-KHOAN.md) trong `.local/truy-cap.txt`, xác minh email rồi tự đặt mật khẩu. Đặt thông tin quán, số liên hệ, lời cảm ơn trên phiếu.
- [ ] Tạo tài khoản riêng cho từng người. Chủ quán cấp quyền và gửi lời mời, nhân viên xác minh email và tự đặt mật khẩu, quản lý xếp ca và kiểm tra giờ vào ra. Dùng tài khoản đúng vai trò khi huấn luyện.
- [ ] Chọn bộ món gợi ý hoặc tạo từ đầu. Sửa giá theo từng cỡ. Cân thử một ly thực tế và so với công thức của từng món, cả nguyên liệu thêm. Xem lại cách quy đổi g, ml và cái.
- [ ] Khai báo nhà cung cấp. Nhập hàng thực nhận kèm giá, số lượng, hạn dùng và tình trạng trả tiền. Không nhập lại cùng một phiếu dưới dạng chi phí vận hành.
- [ ] Kiểm tra khu vực, tên bàn, số ghế, khoảng giờ giữ bàn và quy tắc nhận đơn QR. Thử đúng địa chỉ trên điện thoại của khách trước khi in hàng loạt. Cấu hình `PUBLIC_URL` và giới hạn truy cập theo [hướng dẫn](KET-NOI.md).
- [ ] Hoàn tất [nghiệm thu máy in, ngân hàng và hóa đơn](KET-NOI.md) theo dịch vụ thực tế. Khi chưa có xác nhận tự động, thu ngân kiểm tra khoản đã vào tài khoản của quán.
- [ ] Chạy `npm run doctor`, `npm run backup` và `npm run restore:check`. Giữ một bản sao độc lập ngoài máy chủ. Đọc [quy trình phục hồi](KHOI-PHUC.md).

## 4. Trong ngày bán

| Tình huống | Cách xử lý |
|---|---|
| Bắt đầu ca | Chấm công vào, đếm tiền lẻ thực tế và mở ca tại một quầy. Những máy khác dùng chung ca. |
| Đột ngột mất mạng | Kiểm tra Đơn hàng bằng bàn, mã đơn và thời gian trước khi tạo lại. Khi chỉ mất Internet, tiếp tục bán trong mạng quán nếu máy chủ còn hoạt động. Kiểm tra lại chuyển khoản và tác vụ gửi ngoài khi có mạng. |
| Redis mất kết nối | Xem Cài đặt → Kết nối. Đơn và tiền vẫn ghi vào PostgreSQL khi dịch vụ này còn hoạt động. Kiểm tra thông báo giữa các máy khi Redis kết nối lại. |
| Máy chủ hoặc PostgreSQL dừng | Tạm ngừng xác nhận đơn mới trên ứng dụng. Kiểm tra Docker, chạy `npm run local` và `npm run doctor`. Nếu cần phục hồi, giữ nguyên DB cũ. |
| Khách đã chuyển nhưng đơn chưa đổi trạng thái | Đối chiếu tài khoản, mã, số tiền và giao dịch tại Sổ quỹ. Quản lý xử lý trường hợp ngoại lệ. Không yêu cầu khách trả lần hai khi chưa xác minh. |
| Không rõ máy in hoặc bên phát hành đã nhận chưa | Kiểm tra bên nhận và mục Cài đặt → In & hóa đơn trước khi thử lại. |
| Kết thúc ca | Xử lý hết đơn, xem công nợ và cảnh báo kho, nhập tiền mặt đếm thực tế, ghi lý do lệch, in bàn giao nếu cần rồi chấm công ra. |

Đối chiếu tiền và chứng từ với người phụ trách trước khi đưa dữ liệu vào sổ sách của cơ sở. Cách ghi nhận và giới hạn được mô tả trong [Phân tích vận hành](VAN-HANH.md).
