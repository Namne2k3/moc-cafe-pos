# Tài khoản POS và mã xác minh email

## Lần đầu vào quán

- **Chủ quán cài độc lập** mở liên kết trong tệp riêng `.local/truy-cap.txt` trên máy đã khởi tạo. Sau khi kích hoạt, cất hoặc xóa tệp này. Nếu liên kết hết hạn trước khi kích hoạt, người quản trị máy có thể dùng lệnh khôi phục chủ quán trong [README](../README.md#account-recovery).
- **Nhân viên** nhận liên kết riêng từ chủ quán. Chủ quán vào **Nhân viên → Thêm nhân viên**, chọn vai trò và nhập email của nhân viên. Sau khi lưu, bấm **Sao chép lời mời**. Muốn cấp lại, mở hồ sơ **Chờ kích hoạt**, kiểm tra thông tin rồi lưu để tạo liên kết mới.

Mỗi liên kết dùng một lần trong 24 giờ. Cấp lại sẽ vô hiệu hóa liên kết và mã đang chờ. Trong trang kích hoạt, nhập họ tên, tên đăng nhập, email và mật khẩu mới từ 10 đến 128 ký tự. Nhân viên cần dùng đúng email chủ quán đã ghi. Bấm **Gửi mã xác thực**, giữ nguyên trang, nhập 6 số nhận qua email rồi bấm **Kích hoạt và đăng nhập**.

Mã dùng một lần, hết hạn sau 10 phút. Có thể gửi lại sau 60 giây. Sau 5 lần sai, yêu cầu mã mới. Kiểm tra mục thư rác nếu thư chưa đến. Nhập mã trực tiếp trên trang của đúng quán và giữ kín mã.

## Đăng nhập hằng ngày

Đăng nhập bằng email đã xác minh hoặc tên đăng nhập cùng mật khẩu. Chủ quán và nhân viên đều dùng cách này. Mỗi quán giữ tài khoản riêng. Trên máy cá nhân, có thể chọn **Ghi nhớ đăng nhập** để giữ cookie qua lần đóng trình duyệt, tối đa 12 giờ cho một phiên. Trên máy dùng chung, đăng xuất sau ca.

Tài khoản cũ giữ nguyên ID, vai trò và lịch sử. Sau khi đăng nhập, mở **Tài khoản → Xác minh email và đặt mật khẩu**. Nhập mật khẩu hiện tại, email và mật khẩu mới, sau đó xác minh mã. Với mật khẩu tạm còn hiệu lực, trang xác minh hiện trước khi vào bán hàng. Khi đã có email, chọn **Tài khoản → Đổi mật khẩu**.

Khi quên mật khẩu, chọn **Quên mật khẩu?** và nhập email đã xác minh. Điền mã trong thư rồi tự đặt mật khẩu mới. Thao tác này sẽ đăng xuất các phiên cũ. Bản sao được phục hồi để đưa vào sử dụng phải hủy các phiên, mã và lời mời đang chờ.

## Cấu hình gửi thư

### Cài độc lập trên máy thử

Tạo [mật khẩu ứng dụng Gmail](https://support.google.com/accounts/answer/185833?hl=vi) riêng. Lưu trong một tệp JSON nằm ngoài repo. Trường `user` chứa địa chỉ Gmail và `password` chứa mật khẩu ứng dụng 16 ký tự. Tệp cần thuộc tài khoản chạy ứng dụng, quyền `0600` trong thư mục `0700`. Chỉ ghi đường dẫn tuyệt đối trong `.env`.

```dotenv
MOC_MAIL_FILE=/home/operator/.config/moc-cafe/gmail-otp.json
```

Cần kết nối TLS đến `smtp.gmail.com` cổng 465. Khởi động lại ứng dụng sau khi thêm biến cấu hình. Mỗi lần gửi sẽ đọc lại tệp. Nếu chưa có dịch vụ gửi mã, việc kích hoạt và đặt lại mật khẩu qua email chưa thể hoàn tất. Đăng nhập hằng ngày của tài khoản đang hoạt động vẫn dùng được.

## Kiểm thử

`npm run verify` dùng PostgreSQL và Redis riêng, ghi mã vào thư mục tạm và kiểm tra luồng trình duyệt. `MOC_TEST_MAIL_DIR` chỉ dùng với `NODE_ENV=test` và `MOC_TEST=yes`. `npm run test:managed` kiểm thử quán thực thi trong Docker với socket giả lập. Quán mẫu tự đăng nhập cục bộ và tắt gửi thư thật.
