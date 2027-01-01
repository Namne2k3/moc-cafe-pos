# Sao lưu và phục hồi tại quán

## Giữ bản sao an toàn

Hệ thống sao lưu quán thật mỗi ngày khi máy chủ đang bật. Nếu thất bại, hệ thống hiện cảnh báo và thử lại sau 30 phút. Cần có `pg_dump` phù hợp với phiên bản PostgreSQL máy chủ và `pg_restore` trong PATH của tài khoản chạy ứng dụng. Trên Linux, tệp mới chỉ cho phép chủ tệp đọc và ghi.

| Lệnh | Tác dụng |
|---|---|
| `npm run backup` | Sao lưu ngay và kiểm tra danh mục tệp. |
| `npm run restore:check` | Nạp bản mới nhất vào container PostgreSQL tạm, tắt mạng, so sánh lô với biến động kho và đơn với thanh toán. |
| `npm run restore:check -- /duong-dan/ban-sao.dump` | Thử một tệp cụ thể. |
| `npm run restore -- /duong-dan/ban-sao.dump` | Chỉ khôi phục quán thật vào cơ sở dữ liệu cục bộ trống chỉ định bằng `RECOVERY_DATABASE_URL`. |

Mặc định `BACKUP_DIR=.local/backups` và `BACKUP_KEEP=14` tính theo số tệp. Một ổ đĩa hỏng có thể làm mất cả dữ liệu lẫn bản sao trên cùng ổ. Giữ thêm bản sao được mã hóa trên thiết bị hoặc kho lưu trữ do quán kiểm soát. Bản dump chứa dữ liệu cá nhân và lịch sử kinh doanh. Không tải lên GitHub. Sao lưu tách biệt `.env`, cấu hình máy in, reverse proxy và các bí mật của quán.

## Khi thực sự cần phục hồi

1. Tạm ngừng ghi đơn và nhận tiền, đối chiếu thời điểm của các giao dịch cuối. Dừng tiến trình thật với `npm run local:stop -- --live-only`. Nếu còn truy cập dữ liệu cũ, sao lưu riêng trước khi thay đổi. Giữ nguyên DB cũ để có thể quay lại.
2. Chỉ dùng tệp tin cậy của quán. Kiểm tra trước bằng `npm run restore:check -- /duong-dan/ban-sao.dump`. Đặt `RESTORE_IMAGE` nếu cần thay phiên bản PostgreSQL kiểm tra. Xem số lượng đơn, lô, thanh toán và chế độ `live`.
3. Quản trị viên tạo một DB trống có tên mới, thuộc quyền vai trò ứng dụng, trong PostgreSQL trên máy. Ví dụ với bộ Docker riêng, chạy `docker compose exec postgres createdb -U postgres -O moc_cafe moc_cafe_recovered`. Nếu dùng container có sẵn, thay phần trước `createdb` bằng `docker exec TEN_CONTAINER`. Chỉ dùng tên DB chưa tồn tại.
4. Tạm đặt `RECOVERY_DATABASE_URL` trong tệp `.env` với cùng định dạng URL như `DATABASE_URL`, đổi phần tên DB thành tên mới và dùng tài khoản có quyền trên DB đó. Lệnh phục hồi chỉ kết nối loopback, không nhận tham số truy vấn, không trỏ tới các DB đã cấu hình. Cần `psql` và `pg_restore` cục bộ.
5. Chạy `npm run restore -- /duong-dan/ban-sao.dump`. Lệnh yêu cầu đích trống, khôi phục trong một giao dịch, đối chiếu sổ kho và tiền trước khi lưu. Bản sao hỏng, quán mẫu hoặc đích đã có dữ liệu sẽ bị từ chối. Dữ liệu gốc vẫn ở nguyên máy chủ.
6. Sau khi đối chiếu, đổi `DATABASE_URL` sang DB vừa phục hồi, bỏ `RECOVERY_DATABASE_URL`, rồi chạy `npm run local -- --live-only`. Ứng dụng tự nâng lược đồ khi khởi động. Quy trình này dùng cấu hình DB riêng nên các lần chạy sau bỏ qua bước setup.
7. Đăng nhập lại, kiểm tra ca mở, công nợ, tồn, điểm và đối soát các khoản tiền từ sau thời điểm sao lưu. Xem **Cài đặt → In & hóa đơn** trước khi gửi lại bất cứ yêu cầu nào. Bản phục hồi thu hồi phiên và tạm dừng gọi món QR, đặt bàn trực tuyến, in và phát hành hóa đơn. Xác nhận từng kết nối trước khi bật. Kiểm tra bản sao mới bằng `npm run backup` và `npm run restore:check`.

Nếu cần quay lại trước khi có dữ liệu mới, dừng máy chủ, khôi phục giá trị `DATABASE_URL` cũ rồi khởi động. Nếu đã phát sinh đơn ở cả hai DB, đối chiếu từng nghiệp vụ trước. Tránh gộp trực tiếp hai bộ sổ hoặc cho hai máy chủ cùng nhận một webhook.
