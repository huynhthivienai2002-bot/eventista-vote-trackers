# EVENTISTA Vote Tracker — Vercel

## Chức năng
- API serverless `/api/votes` đọc HTML công khai từ `https://lansongxanh.1vote.vn/`.
- Dashboard làm mới mỗi 60 giây.
- Bảng Nam/Nữ, điểm hiện tại, chênh lệch so với lần đọc trước.
- Lịch sử được lưu trong localStorage của trình duyệt.

## Triển khai
1. Giải nén ZIP và đưa toàn bộ thư mục lên GitHub (repository mới).
2. Vào https://vercel.com/new, Import repository.
3. Framework Preset: Other; Build Command để trống; Output Directory: `public`.
4. Deploy.
5. Mở domain Vercel được cấp.

## Lưu ý kỹ thuật quan trọng
Trang nguồn có thể dựng danh sách bằng JavaScript/API riêng. API này thử trích dữ liệu từ HTML server-rendered. Nếu endpoint trả lỗi "không trả dữ liệu bảng bình chọn", cần xác định API JSON thực tế từ Network của trình duyệt/DevTools rồi thay logic trong `api/votes.js`. Chưa thể xác nhận endpoint JSON nội bộ từ dữ liệu công khai đang có.
Lịch sử hiện lưu trên từng trình duyệt, không đồng bộ giữa thiết bị. Muốn lưu tập trung cần thêm Vercel Postgres/KV hoặc dịch vụ database và biến môi trường.
Tần suất 60 giây là tần suất trình duyệt gọi API khi dashboard đang mở; nó không phải tác vụ nền chạy khi người dùng đóng trang.
