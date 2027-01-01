# Kết nối dịch vụ và thiết bị tại quán

Mọi cài đặt dưới đây chỉ dùng ở máy chủ. Tệp `.env` nằm ngoài Git, đặt quyền đọc ghi riêng cho tài khoản chạy ứng dụng. Mỗi lần sửa, chạy `npm run local:restart -- --live-only` và kiểm tra **Cài đặt → Kết nối**. Trạng thái “đã cấu hình” cho biết máy chủ có thông số cần thiết. Cần giao dịch thử để xác nhận thiết bị và dịch vụ hoạt động đúng.

Nên dùng một bản cài riêng với cơ sở dữ liệu thử, tên quán và khách giả khi nghiệm thu. Chế độ quán mẫu tự vô hiệu hóa tất cả đích thật. Giữ máy chủ quán thật trong mạng tin cậy. Nếu mở ra Internet, dùng HTTPS với chứng chỉ hợp lệ, giới hạn cổng và dịch vụ được công bố. Tránh đưa chuỗi kết nối, mã QR bàn và dữ liệu khách vào log hay ảnh chia sẻ.

## Thu tiền VietQR và đối soát SePay

1. Chủ quán nhập ngân hàng, tài khoản và tên người thụ hưởng trong **Cài đặt → Quán**. Kiểm tra tên ngân hàng, người nhận, số tiền và nội dung trên ứng dụng ngân hàng trước khi dùng.
2. Ứng dụng sinh mã bằng thư viện [vietnam-qr-pay](https://github.com/xuannghia/vietnam-qr-pay) tại trình duyệt. Mỗi đơn có mã `MC` kèm 12 ký tự hexa. Không coi việc hiển thị QR là bằng chứng đã nhận tiền.
3. Để tự đối soát, kết nối ngân hàng tại SePay, chọn webhook tiền vào, JSON, xác thực HMAC-SHA256 và URL `https://ten-mien-cua-quan/api/webhooks/sepay`. Đặt khóa ký tương ứng vào `SEPAY_SECRET`. Cấu hình theo [hướng dẫn tạo webhook](https://developer.sepay.vn/vi/sepay-webhooks/tao-webhook) và [xác thực](https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc). Giữ đồng hồ máy chủ chính xác và chuyển tiếp nguyên vẹn nội dung yêu cầu.
4. Hệ thống kiểm tra chữ ký, thời điểm trong 5 phút, mã giao dịch, tài khoản, đúng một tham chiếu, số tiền, trạng thái đơn và ca. Giao dịch trùng mã không cộng lại. Khoản lệch chuyển tới **Sổ quỹ** cho quản lý đối chiếu. Không tự tách một khoản chuyển cho nhiều đơn. Khi tự đối soát bật, xác nhận chuyển khoản thủ công cần quyền quản lý và lý do.
5. Khi khách muốn xuất hóa đơn có thông tin người mua, lưu thông tin trước khi khách chuyển tiền. Không thu thập thông tin nhạy cảm qua ghi chú món.

Hoàn tiền trong ứng dụng ghi nhận hoàn theo phương thức đã thu. Đối với chuyển khoản và thẻ, kiểm tra và hoàn trên ngân hàng hoặc nhà cung cấp thanh toán. Ứng dụng không có quyền chuyển tiền đi.

## In phiếu 58 mm hoặc 80 mm

Trên máy thu ngân có thể mở chi tiết đơn để in từ trình duyệt hoặc tải PDF. Trên máy Linux chạy API có CUPS và `lp`, chạy `lpstat -p` để lấy đúng tên hàng đợi đã cài. Chọn khổ cuộn trong driver và kiểm tra hỗ trợ PDF. Ví dụ cấu hình máy in riêng tại quầy và bếp được minh họa dưới đây.

```dotenv
PAPER_MM=80
CUPS_KITCHEN_PRINTER=pha-che
CUPS_RECEIPT_PRINTER=thu-ngan
```

Bật **In phiếu pha chế** hoặc **In phiếu bán hàng** trong Cài đặt. Có thể dùng một máy cho cả hai. Với mỗi loại, khi để trống CUPS, hệ thống sẽ thử dùng cầu nối `PRINT_URL` nếu đã cấu hình. Biên nhận của CUPS chỉ cho biết máy tính đã nhận lệnh. Nếu kết quả gửi không chắc chắn, ứng dụng yêu cầu kiểm tra hàng đợi trước khi in lại. Phiếu đã gửi xuống thiết bị không thể thu hồi bằng thao tác hủy đơn.

## SePay eInvoice

Tích hợp trực tiếp cho **hóa đơn bán hàng mẫu 2**, VND, hoàn toàn bộ lập yêu cầu điều chỉnh giảm. Chỉ sử dụng sau khi đối chiếu cách xuất, xử lý khuyến mãi, đổi điểm, người mua, hoàn tiền và nghĩa vụ của cơ sở với kế toán và nhà cung cấp. Khi cần hóa đơn GTGT, thuế suất riêng hoặc quy trình khác, sử dụng cầu nối phù hợp bên dưới. Giao dịch được lưu nội bộ ngay cả khi dịch vụ bên ngoài gặp sự cố.

Cấu hình theo [đăng ký và xác thực](https://developer.sepay.vn/vi/einvoice-api/v1/bat-dau-nhanh), [tạo hóa đơn](https://developer.sepay.vn/vi/einvoice-api/v1/xuat-hoa-don-dien-tu), [điều chỉnh](https://developer.sepay.vn/vi/einvoice-api/v1/xuat-hoa-don-dieu-chinh) và [tra cứu](https://developer.sepay.vn/vi/einvoice-api/v1/chi-tiet-hoa-don). Dùng ký hiệu do tài khoản cung cấp đúng kỳ, mã nhà cung cấp dạng UUID và mã địa điểm nếu có.

```dotenv
EINVOICE_MODE=sandbox
EINVOICE_CLIENT_ID=
EINVOICE_CLIENT_SECRET=
EINVOICE_PROVIDER_ID=
EINVOICE_SERIES=
EINVOICE_STORE_XID=
```

1. Tại bản cài thử, nhập thông số môi trường thử nghiệm, để trống `INVOICE_URL`. Khởi động lại, xác nhận hiển thị “SePay · Thử nghiệm”, rồi chủ quán bật **Gửi yêu cầu hóa đơn điện tử khi thanh toán**.
2. Nghiệm thu đơn lẻ, nhiều dòng, giảm giá, hoàn, thông tin công ty và tình huống mất kết nối. Đối chiếu tổng đến đồng, mã tham chiếu, số chứng từ, trạng thái và bản PDF của nhà cung cấp. Gộp thu nhiều đơn vẫn lập từng hóa đơn theo từng đơn.
3. Chỉ bật `EINVOICE_MODE=production` với thông số thật sau khi nghiệm thu và đồng ý quy trình phát hành tự động. Khi bật, yêu cầu tạo trực tiếp dùng `is_draft=false`. Hoàn đơn đã gửi yêu cầu hóa đơn sẽ xếp cả yêu cầu điều chỉnh sau khi hóa đơn gốc được xác nhận. `off` tắt kết nối trực tiếp.
4. Xem **Cài đặt → In & hóa đơn**. Yêu cầu đã có mã theo dõi ở trạng thái chờ phát hành. Hệ thống chỉ xác nhận thành công sau khi kiểm tra trạng thái đã phát hành, số, tham chiếu và tổng tiền. Nếu phản hồi gửi không rõ, chỉ tra cứu mã tham chiếu. Giao dịch đã sang ngày, sai tổng, đổi đích hoặc bị nhà cung cấp từ chối cần kiểm tra riêng. Nút thử lại cho yêu cầu đã có mã theo dõi sẽ truy vấn lại trạng thái. Không tự phát hành lại trên cổng nhà cung cấp khi chưa đối chiếu.

## Cầu nối HTTP riêng

Hỗ trợ `PRINT_URL` và `PRINT_TOKEN` cho in, `INVOICE_URL` và `INVOICE_TOKEN` cho hóa đơn. Dùng HTTPS hoặc HTTP loopback. Chỉ kết nối tới dịch vụ tin cậy có triển khai hợp đồng dưới đây. Không điền URL của nhà cung cấp bất kỳ nếu chưa có bộ chuyển đổi tương ứng.

- Yêu cầu POST JSON mang `Authorization: Bearer <token>` và `Idempotency-Key: <event_id>`. Trường `kind` nhận `kitchen`, `receipt`, `invoice` hoặc `credit`.
- Dữ liệu gồm `version` bằng 1, `event_id` dạng UUID, `kind`, `original_invoice` khi điều chỉnh, `data.store` và `data.ticket`. Cấu trúc chi tiết trong [ticket.ts](../apps/api/src/infrastructure/receipts/ticket.ts). Cầu nối cần ghi nhớ mã sự kiện và luôn trả cùng kết quả khi nhận lại.
- Trả HTTP 2xx với JSON như `{"id":"ACK-1234","lookup_url":"https://example.org/1234"}`. Mã tiếp nhận phải là chuỗi có giá trị. Đường dẫn tra cứu HTTPS là tùy chọn. Đối chiếu việc phát hành thật tại nhà cung cấp.
- Khi mất kết nối, máy chủ thử lại với cùng mã sự kiện sau 10 giây, 1 phút, 5 phút, 30 phút và 2 giờ. Khi chưa cấu hình, tác vụ ở trạng thái chờ và cần quản lý kiểm tra trước khi bấm thử lại.
