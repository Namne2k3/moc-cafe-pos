# Kiến trúc Mộc Café

Mỗi bản cài phục vụ một quán. React hiển thị màn hình nhân viên và trang khách. NestJS xử lý yêu cầu, xác thực quyền và điều phối công việc nền. PostgreSQL lưu trạng thái nghiệp vụ. Redis giới hạn tần suất và báo cho các thiết bị tải lại dữ liệu. Mộc Control điều phối triển khai qua kênh quản trị riêng.

## Tìm mã theo việc cần sửa

| Việc | Giao diện | Máy chủ |
|---|---|---|
| Tạo đơn, tính tiền, pha chế | [Quầy POS](../apps/web/src/features/pos), [giỏ hàng](../apps/web/src/features/cart), [đơn](../apps/web/src/features/orders), [bếp](../apps/web/src/features/kitchen) | [Đơn và khách QR](../apps/api/src/modules/orders), [ngân hàng](../apps/api/src/modules/bank) |
| Bàn và đặt chỗ | [Bàn](../apps/web/src/features/tables), [đặt chỗ](../apps/web/src/features/booking), [khách](../apps/web/src/features/guest) | [Bàn](../apps/api/src/modules/tables), [đặt chỗ](../apps/api/src/modules/booking) |
| Thực đơn, nhập hàng, kiểm kho | [Thực đơn](../apps/web/src/features/catalog), [kho](../apps/web/src/features/inventory) | [Thực đơn](../apps/api/src/modules/catalog), [kho](../apps/api/src/modules/inventory) |
| Thành viên, khuyến mãi, nhân sự | [Khách](../apps/web/src/features/customers), [nhân viên](../apps/web/src/features/team) | [Khách](../apps/api/src/modules/customers), [nhân viên](../apps/api/src/modules/team) |
| Mở ca, chốt ca, sổ quỹ | [Ca](../apps/web/src/features/shifts), [thu chi](../apps/web/src/features/finance) | [Tài chính](../apps/api/src/modules/finance) |
| Tổng quan và kế hoạch kinh doanh | [Tổng quan](../apps/web/src/features/dashboard), [kế hoạch](../apps/web/src/features/plans) | [Báo cáo](../apps/api/src/modules/reports), [kế hoạch](../apps/api/src/modules/plans) |
| Đăng nhập, cấu hình và theo dõi máy | [Đăng nhập](../apps/web/src/features/auth), [cài đặt](../apps/web/src/features/settings) | [Xác thực](../apps/api/src/modules/auth), [quản trị quán](../apps/api/src/modules/admin), [trạng thái](../apps/api/src/modules/status), [tác vụ nền](../apps/api/src/modules/jobs) |

## Theo một lần bấm tạo đơn

1. [useRegister](../apps/web/src/features/pos/hooks/useRegister.ts) lập yêu cầu từ giỏ hàng. [ordersApi.create](../apps/web/src/features/orders/api/orders.api.ts) quy định địa chỉ và kiểu đầu vào. [useAction](../apps/web/src/shared/hooks/useAction.ts) giữ cùng mã thao tác khi gửi lại sau lỗi mạng.
2. [SessionGuard](../apps/api/src/modules/auth/guards/session.guard.ts) kiểm tra phiên và quyền. [OrdersController](../apps/api/src/modules/orders/orders.controller.ts) tiếp nhận `POST /api/orders`. [DTO](../apps/api/src/modules/orders/dto/orders.dto.ts) dùng [hợp đồng Zod](../packages/shared/src/contracts/checkout.ts) để kiểm tra dữ liệu.
3. [OrdersService](../apps/api/src/modules/orders/orders.service.ts) kiểm tra điều kiện thu tiền. [Commands](../apps/api/src/common/commands/commands.service.ts) lấy khóa ghi của quán, kiểm tra mã thao tác và đối chiếu phiên trước khi thực hiện một lệnh mới. Một lần gửi lại hợp lệ có thể dùng kết quả đã lưu.
4. [Quy trình xử lý đơn](../apps/api/src/modules/orders/order-workflow.ts) tính giá theo dữ liệu của quán, kiểm tra ca và quyền, áp dụng ưu đãi, xử lý kho và xếp tác vụ phù hợp với trạng thái đơn. Các repository nhận cùng đối tượng giao dịch `Sql`. Nếu thao tác gặp lỗi, các thay đổi trong giao dịch được hoàn tác cùng nhau.
5. Khi ghi thành công, máy chủ phát tín hiệu cập nhật. [Worker](../apps/api/src/modules/jobs/worker.service.ts) xử lý các tác vụ đã lưu như in phiếu hoặc gửi hóa đơn. Trình duyệt đọc trạng thái mới qua [hook truy vấn đơn](../apps/web/src/features/orders/hooks/useOrdersQueries.ts).

## Quy ước khi thêm nghiệp vụ

### NestJS

- [AppModule](../apps/api/src/app.module.ts) ghép các module. Trong `apps/api/src/modules/<tên>`, đặt `<tên>.module.ts` cùng controller, service, repository và thư mục `dto`. Xem [OrdersModule](../apps/api/src/modules/orders/orders.module.ts) để đăng ký dependency.
- Controller chỉ xử lý HTTP, quyền trên route, tham số, cookie, tệp và chuyển tiếp sang service. Service nhận kiểu nghiệp vụ hoặc ngữ cảnh lệnh. Dùng [decorator](../apps/api/src/common/decorators) để lấy người dùng và lệnh thay cho việc truyền Express Request xuyên các tầng.
- Kiểm tra đầu vào bằng pipe và kiểu `z.output`. Ở một số đường dẫn công khai, service nhận `unknown` để giới hạn tần suất hoặc kiểm tra chữ ký trước khi đọc dữ liệu đã xác thực. Xem [đăng nhập](../apps/api/src/modules/auth/auth.service.ts) và [webhook](../apps/api/src/modules/bank/bank.service.ts).
- Đặt truy vấn có tham số trong `*.repository.ts`. Repository gắn với Nest có thể nhận `Db` qua dependency injection. Các hàm truy vấn được dùng chung trong một giao dịch nhận `Sql` từ bên gọi. Khi thêm thao tác nhiều bảng, truyền tiếp giao dịch đang chạy để tránh ghi vào một kết nối khác.
- [Database](../apps/api/src/database) quản lý kết nối, migration và dữ liệu khởi tạo. [Infrastructure](../apps/api/src/infrastructure) chứa phần giao tiếp Redis, máy in, ảnh và nhà cung cấp hóa đơn. [Config](../apps/api/src/config) đọc môi trường và thiết lập HTTP.

### React

- [App](../apps/web/src/app) chứa router, provider, bố cục và kiểu dáng toàn ứng dụng. [Shared](../apps/web/src/shared) chứa giao diện dùng lại được, HTTP, bộ nhớ đệm, phiên và tiện ích. Shared không nhập ngược app hay feature.
- Trong `apps/web/src/features/<tên>`, đặt đường dẫn, tham số và kiểu dữ liệu trong `api/<tên>.api.ts`. Dùng [query](../apps/web/src/shared/api/query.ts) khi đọc và [mutation](../apps/web/src/shared/api/mutation.ts) khi ghi. Các truy vấn có cùng bộ lọc nên dùng chung hàm dựng địa chỉ, như danh sách đơn và xuất CSV.
- `hooks` chọn thời gian tải lại, điều kiện chạy, trì hoãn tìm kiếm và phối hợp trạng thái. `pages` ghép màn hình. `components` nhận dữ liệu và sự kiện. `lib` chứa phép tính độc lập với React. Chỉ tạo thư mục khi có mã phù hợp.
- Dùng alias `@/` cho mã giao diện. Đưa phần dùng chung thực sự vào shared. Các trang của nghiệp vụ khác được ghép qua router.

### Hợp đồng chung

- [contracts](../packages/shared/src/contracts) chứa schema nhận dữ liệu. Phía React nhập kiểu `z.input` khi lập yêu cầu. Phía Nest dùng giá trị đã kiểm tra và áp dụng mặc định.
- [models](../packages/shared/src/models) chia kiểu dữ liệu và hằng số theo nghiệp vụ. [model.ts](../packages/shared/src/model.ts) tiếp tục xuất chúng qua `#shared/model`. [domain.ts](../packages/shared/src/domain.ts) và [order-state.ts](../packages/shared/src/order-state.ts) giữ quy tắc tính toán và chuyển trạng thái dùng ở cả hai ứng dụng.
- Khi phát triển, `tsx` chọn điều kiện `moc-source` và Vite dùng alias tới mã nguồn. Khi build, TypeScript biên dịch shared trước API. Node đọc `dist/shared` qua trường `imports` trong [package.json](../package.json).

## Chạy và triển khai

Bắt đầu tại [phần cài mới](../README.md#run-the-demo). Chạy các lệnh ở thư mục gốc. Dùng DB phát triển riêng khi chạy `npm run dev`. Vite mặc định mở cổng 5290 và chuyển đường dẫn `/api` đến NestJS.

| Điểm vào sau build | Trách nhiệm |
|---|---|
| `node dist/api/main.js` | Khởi động NestJS và phục vụ React từ `dist/web` |
| `node dist/api/operations/manage.js` | Nhận một lệnh JSON qua stdin của máy do Agent quản lý và trả JSON qua stdout |
| `node dist/api/auth/recover-owner.js` | Công cụ cục bộ khôi phục tài khoản theo [hướng dẫn khôi phục tài khoản](TAI-KHOAN.md) |

## Kiểm tra trước khi bàn giao

| Lệnh | Phạm vi |
|---|---|
| `npm run lint` | ESLint cho TypeScript, hook React, script và kiểm thử |
| `npm run check:architecture` | [Quy tắc](../scripts/architecture/rules.mjs) đọc cây cú pháp TypeScript, kiểm tra chiều phụ thuộc, vị trí SQL, truy cập HTTP và vòng import khi khởi tạo |
| `npm run check` và `npm test` | Kiểu dữ liệu, kiểm thử đơn vị, kiểm tra quy tắc kiến trúc và cách tạo yêu cầu React |
| `npm run verify` | Định dạng, lint, kiến trúc, kiểu, kiểm thử đơn vị, build, kiểm thử API và trình duyệt |
| `npm run test:managed` | Dựng image, khởi động quán cùng PostgreSQL và Redis tạm trên mạng Docker nội bộ, thử [kịch bản quản lý](../tests/managed.scenario.mjs) và dọn tài nguyên |
| `npm run verify:all` | Chạy `verify` rồi `test:managed` |
| `npm run erd -- --check` | Đối chiếu tài liệu ERD với lược đồ và migration đã lưu |
| `npm run erd -- --check-db` | Đối chiếu thêm metadata trong PostgreSQL qua `DATABASE_URL` ở chế độ chỉ đọc |
