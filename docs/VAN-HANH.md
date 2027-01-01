# Vận hành một quán cà phê ở Việt Nam

## Phạm vi

Bản này dành cho một cơ sở, một quỹ tiền mặt dùng chung và nhiều thiết bị. Người phục vụ dùng điện thoại, thu ngân dùng máy tính hoặc máy tính bảng, quầy pha chế có thể giữ màn hình riêng. Mọi máy dùng chung dữ liệu trên máy chủ của quán. Một đơn có thể thanh toán trước hoặc sau khi pha. Bán tại bàn, mang đi và giao hàng dùng chung định mức, bảng giá và lịch sử thanh toán.

Chủ quán thay tên, địa chỉ, số liên hệ và lời cảm ơn trong cài đặt. Dữ liệu thật tách hẳn quán mẫu. Giá, số liệu và định mức mẫu chỉ phục vụ diễn tập. Đối chiếu công thức bằng cân và giá nhập thực tế trước khi bán.

## Tính hòa vốn trước khi mở quán

Ở **Báo cáo → Tính hòa vốn**, chủ quán và quản lý có thể tạo, sao chép, sửa, so sánh và xuất CSV các phương án. Mỗi phương án lưu giả định cho một tháng. Dùng **Tạo bản sao** để giữ nguyên phương án cũ khi thử giá thuê khác. Cập nhật từ hai thiết bị sẽ yêu cầu tải lại khi phiên bản đang sửa đã cũ.

1. Nhập số ngày mở, đơn mỗi ngày và thu thuần bình quân một đơn. Nếu dùng **Lấy số từ báo cáo**, hệ thống điền số đơn đã thu chia cho số ngày có đơn, thu thuần chia cho số đơn và tổng giá vốn thuần cộng hao hụt chia cho số đơn. Các số được làm tròn đến đơn hoặc đồng. Kỳ có hoàn tiền của tháng trước, ngày không có khách hoặc ngày mới bán một phần có thể làm lệch bình quân. Đối chiếu trước khi dùng.
2. Phần còn lại mỗi đơn bằng thu thuần trừ giá vốn và các chi phí thay đổi theo đơn. Nhập phí bao bì, giao hàng và chi phí phát sinh ở đúng một nơi để tránh tính hai lần.
3. Chi cố định tháng bằng tiền thuê, lương và các khoản cố định khác. Số đơn cần bán cả tháng bằng chi cố định chia cho phần còn lại mỗi đơn và làm tròn lên. Chia tiếp cho số ngày mở rồi làm tròn lên cho mục tiêu đều từng ngày. Khi mỗi đơn không có phần dư, tăng số đơn không thể bù chi cố định dương.
4. Phần còn lại mỗi tháng bằng số đơn dự tính nhân phần còn lại mỗi đơn rồi trừ chi cố định. Hai tình huống tăng và giảm 20% giữ nguyên giá, định mức và chi cố định. Thời gian thu hồi vốn đơn giản bằng vốn đầu tư chia cho phần còn lại dương mỗi tháng, làm tròn lên.
5. Mô hình chưa tự nhận diện khấu hao, thuế, chi phí vay, thu nhập của chủ quán, thay đổi nhân sự theo sản lượng hoặc tháng thấp điểm. Điền riêng các khoản phù hợp với phương án. Các con số ở quán mẫu chỉ để thử phần mềm. Quán thật không lấy giả định từ quán mẫu.

## Phân tích điểm kiểm soát

| Công đoạn | Điểm phát sinh sai lệch | Phần mềm xử lý | Việc cần người hoặc thiết bị |
|---|---|---|---|
| Chuẩn bị | Thiếu nguyên liệu, sai ca | Tính tồn bán được, loại lô quá hạn, đề xuất lượng cần mua, theo dõi giờ vào và danh sách việc | Cân đong, nhận hàng và kiểm tra chất lượng |
| Gọi món | Trùng đơn, giá cũ, bàn sai | Gắn mã thao tác, tính lại giá trên máy chủ, nhận đơn QR theo bàn, chuyển quầy | Khách hoặc nhân viên chọn món, duyệt đơn khi bật chế độ kiểm soát |
| Pha chế | Bỏ sót phiếu, trừ kho hai lần | Trừ một lần lúc nhận, xuất lô hạn gần trước, lưu trạng thái và thời gian | Pha và bàn giao đồ uống |
| Thu tiền | Ảnh chuyển khoản giả, tiền thiếu, hoàn nhầm | QR có mã riêng, xác minh webhook, đối chiếu số tiền và tài khoản, lưu khoản chưa khớp | Thu tiền mặt, kiểm tra giao dịch ngoại lệ, chuyển lại tiền nếu hoàn thủ công |
| Hủy món | Tăng khống tồn kho sau khi đã pha | Trước khi bắt đầu thì trả đúng lô, đã pha giữ nguyên lượng tiêu hao và ghi nhận tổn thất | Quản lý xác nhận lý do, xử lý sản phẩm thực tế |
| Hóa đơn | Nhầm phiếu bán hàng với hóa đơn đã phát hành | Ghi yêu cầu trong giao dịch và theo dõi phản hồi của cầu nối | Đăng ký dịch vụ, đối chiếu thông tin thuế và chứng từ thực tế |
| Chốt ca | Lệch két, quên đơn chưa xong | Chặn khi còn đơn mở, tính số dự kiến, lưu chênh lệch và nhật ký | Đếm tiền, kiểm tra và giải trình chênh lệch |
| Kinh doanh | Đếm hai lần chi nhập kho, doanh thu đổi sau hoàn | Phân biệt dòng tiền và giá vốn theo lô, ghi hoàn vào ngày hoàn, tách chi phí kỳ | Xác nhận chi trả, rà soát số liệu với kế toán |

## Nguyên tắc dữ liệu

- Số tiền theo đồng Việt Nam nguyên, lượng tồn có tối đa 3 số lẻ trong đơn vị cơ sở. 1 kg nhập 1.000 g nếu công thức dùng g. Giá bán là số tiền thu khách trước ưu đãi. Quán cần cấu hình quy tắc thuế với đơn vị phát hành phù hợp.
- Mỗi cỡ có phụ thu và hệ số định mức. Món thêm có giá và một nguyên liệu riêng. Hai cốc cùng cỡ dùng hai phần món thêm đã chọn. Khi món thêm và công thức gốc cùng dùng một nguyên liệu, kho cộng dồn định mức rồi xuất theo lô một lần.
- Đơn chờ duyệt từ QR chưa giữ nguyên liệu. Nhận đơn thành công mới chuyển quầy, trừ kho, giữ lượt ưu đãi và điểm đổi. Đơn thanh toán thành công mới cộng điểm. Hoàn toàn bộ ghi giao dịch ngược, thu hồi điểm đã tặng. Số điểm có thể âm nếu khách đã tiêu trước khi hoàn, chặn đổi thêm đến khi đủ.
- Hóa đơn tại quầy được chụp lại giá và tên món tại lúc tạo. Sửa thực đơn về sau không làm thay đổi chi tiết cũ. Khi cần gọi thêm có thể mở nhiều phiếu trên cùng bàn. Bàn chỉ rảnh khi không còn phiếu đang phục vụ hoặc chưa thu. Một đơn có thể nhận nhiều phương thức thanh toán trong một lần chốt.
- Định giá theo lô, ưu tiên hạn gần trước (FEFO), cùng hạn thì nhập trước xuất trước. Lô không ghi hạn được dùng sau các lô có hạn. Ngày hết hạn là ngày cuối được sử dụng. Khi lấy hết lô, phần tiền làm tròn còn lại đi theo lần xuất cuối. Kiểm kê và hao hụt là bút toán mới.
- Tiền mặt dự kiến bằng đầu ca cộng doanh số tiền mặt đã trừ hoàn, thu khác, nộp quỹ, trừ chi phí tiền mặt, chi mua hàng bằng tiền mặt và rút quỹ. Không gộp chuyển khoản và thẻ vào két.
- Doanh thu thuần bằng tổng đơn thực thu trừ tiền hoàn trong kỳ. Lãi ước tính bằng doanh thu thuần trừ giá vốn đã ghi nhận, tổn thất và chi phí, cộng thu khác. Chi nhập hàng được tính vào dòng tiền, giá vốn chỉ tính khi tiêu thụ. Giá vốn đơn hoàn chỉ đảo khi hoàn kho. Công chưa chi, khấu hao, nghĩa vụ thuế chưa nhập và chi phí ngoài hệ thống chưa nằm trong lãi ước tính.
- Mốc ngày theo Asia/Ho_Chi_Minh. Báo cáo theo ngày giao dịch. Ca kéo qua nửa đêm tính theo mã ca. Bảng công dự tính dựa trên thời gian vào và ra cùng mức lương giờ tại thời điểm vào ca. Không tự chuyển lương.
- Dự trù mua hàng dùng trung bình 7 ngày và số ngày dự phòng có thể đặt. Phiếu mua nháp và các khoản phải trả định kỳ cần người xác nhận trước khi hạch toán chi tiền. Không tự đặt hàng hoặc chuyển tiền ra ngoài.
- Redis chuyển tín hiệu cập nhật và giới hạn tần suất. Phiên và dữ liệu bền vững ở PostgreSQL. Khi Redis gián đoạn có giới hạn tạm trong từng tiến trình và giao diện truy vấn lại. Khi máy chủ quán mất kết nối, không xác nhận đã bán thành công nếu chưa có phản hồi từ máy chủ.

## Công làm và trả lương

Mở **Nhân viên → Bảng lương** và chọn khoảng ngày bao gồm giờ vào của các lượt cần chi. Mỗi lượt đã chấm ra tính theo thời gian thực đến giây, mức lương giờ tại lúc vào và làm tròn đến đồng. Đối chiếu riêng thỏa thuận, làm thêm, thưởng, ứng trước, bảo hiểm và thuế áp dụng cho cơ sở.

Chỉ chủ quán có thể bấm **Ghi trả lương**, nhập điều chỉnh kèm lý do và xác nhận tiền thực trả. Phần mềm không gửi lệnh chuyển khoản. Khi xác nhận thành công, toàn bộ lượt công chưa trả trong kỳ của người đó được gắn với một phiếu lương và một khoản chi. Chi tiền mặt cần ca mở. Các lượt đã trả bị khóa, không tính lại khi chọn khoảng ngày giao nhau. Nhân viên xem và in phiếu của mình. Tránh lập thêm một phiếu chi thủ công cho cùng khoản.

## Phục vụ theo yêu cầu của khách

Sau khi đơn QR được nhận, liên kết riêng của đơn cho phép khách **Gọi nhân viên** hoặc **Nhờ tính tiền** trong lúc đơn còn mở. Quầy và nhân viên phục vụ nhìn thấy yêu cầu mới ở chuông thông báo và đầu trang **Bàn & đặt chỗ**, theo thứ tự từ cũ đến mới. Nhân viên bấm **Xem đơn** để xử lý hoặc **Đã hỗ trợ** khi hoàn tất. Thao tác này chỉ đóng yêu cầu, không ghi nhận thanh toán.

Cùng một đơn chỉ có một yêu cầu đang mở cho mỗi loại. Mỗi loại có thời gian chờ 30 giây sau khi nhân viên xử lý. Khi quầy hoặc ngân hàng xác nhận thanh toán, yêu cầu tính tiền tự đóng. Hủy đơn, chuyển khỏi bàn hoặc phục vụ xong đơn đã thanh toán sẽ đóng mọi yêu cầu còn lại. Mã QR in tại bàn không cho phép xem yêu cầu của khách khác.

## Nhận đặt bàn trực tuyến

Trong Cài đặt → Quán có thể chọn giờ bắt đầu, kết thúc và thời gian giữ mỗi lượt. Khách xem giờ theo bước 30 phút, có thể đặt trước từ 30 phút đến 30 ngày, mỗi lịch từ 1 đến 12 người. Hệ thống tìm bàn nhỏ nhất đủ ghế còn trống và kiểm tra lại khi ghi lịch. Khách cần giữ liên kết riêng để xem và hủy trước giờ đến. Liên kết hết hiệu lực 48 giờ sau khi hết lượt. Quán xem, chỉnh giờ, hủy, nhận khách và đánh dấu rời bàn trong Bàn & đặt chỗ. Hệ thống chuyển lịch chưa tới thành vắng sau giờ kết thúc dự kiến 15 phút. Nếu có ngày nghỉ đặc biệt, tạm tắt nhận lịch trực tuyến và kiểm tra các lịch đã có.

## Mua hàng, kiểm kê và đọc hóa đơn đầu vào

Khi chốt ca, quán tính lượng dự phòng bằng số lớn hơn giữa ngưỡng tối thiểu và mức dùng bình quân bảy ngày nhân số ngày dự phòng. Với nguyên liệu ở dưới hoặc bằng ngưỡng, lượng đề xuất bù đến mục tiêu hoặc nhu cầu thêm bốn ngày, tùy số nào lớn hơn. Hệ thống loại các lô quá hạn, trừ lượng đã có trong phiếu nháp và gom theo nhà cung cấp. Lấy giá bình quân còn tồn hoặc giá của lần nhận gần nhất làm dự trù. Khi chưa có giá, dòng hàng sẽ có giá 0 để quản lý điền. Có thể tắt tại Cài đặt.

- **Phiếu dự trù** chỉ dùng nội bộ. Mở Kho hàng → Phiếu mua → Kiểm tra dự trù để sửa, hủy, tải CSV hoặc xác nhận đã nhận hàng. Trước khi xác nhận cần đối chiếu giá, quy cách đóng gói, lượng thực giao và hạn dùng. Để trống phương thức khi chưa trả tiền.
- **Hóa đơn đầu vào** ở mục Nhập XML hỗ trợ một hóa đơn hàng hóa bằng VND theo cấu trúc `HDon/DLHDon` có `TTChung`, `NDHDon/NBan`, `DSHHDVu/HHDVu` và `TToan/TgTTTBSo`. Các trường tham khảo [Quyết định 1233/QĐ-CT](https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Quyet-dinh-1233-QD-CT-2026-thanh-phan-chua-du-lieu-nghiep-vu-hoa-don-chung-tu-dien-tu-722644.aspx?tab=4). Tệp đọc ngay tại trình duyệt, tối đa 2 MB và 100 dòng. Công cụ hỗ trợ nhập liệu, không thẩm định hóa đơn, tính hợp lệ thuế hoặc chữ ký.
- Hệ thống ghép theo những phiếu gần đây của cùng người bán, nếu chưa có thì thử ghép tên. Hỗ trợ đổi kg sang g, lít sang ml hoặc điền hệ số theo quy cách. Ví dụ một thùng gồm 12 chai 1 lít thì nhập hệ số 12.000 ml mỗi thùng nếu quán dùng ml. Giá vốn phân bổ theo tỷ trọng thành tiền trên tổng thanh toán, sửa từng dòng để khớp chi phí thực nhận trước khi lưu. Dòng điều chỉnh, ngoại tệ hoặc hóa đơn phức tạp cần đối chiếu riêng.
- Một hóa đơn có cùng mã số thuế người bán, ký hiệu và số chỉ được gắn với một phiếu còn hiệu lực. Tệp gốc không lưu trên máy chủ quán. Hãy lưu chứng từ gốc riêng. Nếu đã có phiếu dự trù cùng lô, kiểm tra rồi hủy dự trù khi ghi nhận bằng phiếu XML để tránh nhận hàng hai lần.
- **Kiểm kê** ghi cả trường hợp kiểm đếm khớp sổ vào nhật ký. Nếu trong lúc đếm phát sinh giao dịch làm thay đổi tồn, hệ thống yêu cầu đối chiếu lại số mới.

## Ngữ cảnh pháp lý và tích hợp

Đối chiếu [Nghị định 254/2026/NĐ-CP](https://vanban.chinhphu.vn/?classid=1&docid=218689&pageid=27160&typegroupid=4) và quy định áp dụng tại ngày khai trương với kế toán hoặc cơ quan thuế. Loại hình kinh doanh, đăng ký, doanh thu và nhà cung cấp chưa được xác định, vì vậy hệ thống không gán cứng thuế suất hay ngưỡng miễn thuế. Phiếu in trong ứng dụng là phiếu bán hàng nội bộ. Trạng thái tiếp nhận từ cầu nối phải được đối chiếu với chứng từ của bên phát hành.

Nguồn kỹ thuật dùng để thiết kế gồm [Tabler](https://github.com/tabler/tabler), [VietQR](https://github.com/xuannghia/vietnam-qr-pay), [SePay – xác thực webhook](https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc) và [thiết lập webhook](https://developer.sepay.vn/vi/sepay-webhooks/tao-webhook).

