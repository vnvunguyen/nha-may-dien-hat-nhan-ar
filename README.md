# Nhà máy điện hạt nhân (AR)

Mô hình thực tế ảo tăng cường để xem bên trong nhà máy điện hạt nhân lò nước áp lực (PWR), từ cả nhà máy tới từng viên nhiên liệu và phản ứng phân hạch. Chạy ngay trên trình duyệt, không cần cài ứng dụng.

**Mở chương trình:** https://vnvunguyen.github.io/nha-may-dien-hat-nhan-ar/

**In thẻ AR:** https://vnvunguyen.github.io/nha-may-dien-hat-nhan-ar/the-ar.html

![Mô hình nhà máy điện hạt nhân](anh-minh-hoa.jpg)

## Bảy mô hình

| Mô hình | Xem được gì |
|---|---|
| Toàn nhà máy | 21 bộ phận: nhà lò, thùng lò, bình sinh hơi, bơm, tua bin, máy phát, bình ngưng, tháp làm mát, máy biến áp, bể nhiên liệu đã dùng… |
| Lò phản ứng | Thùng lò, nắp, thanh điều khiển di chuyển được, vùng hoạt, đường nước chảy |
| Bình sinh hơi | Chùm ống chữ U, bộ tách ẩm, hai dòng nước không trộn lẫn |
| Tua bin – máy phát | Rôto cao áp, hạ áp, stato, rôto máy phát, bình ngưng |
| Nhiên liệu | Bó 17 × 17 với 264 thanh, và một thanh phóng to: viên UO₂, vỏ ziriconi, lò xo |
| Phân hạch | n + U-235 → Ba-141 + Kr-92 + 3n, vẽ đúng số prôtôn và nơtron |
| Dây chuyền | 135 hạt nhân U-235, đổi hệ số nhân nơtron k từ 0,5 đến 2: tắt dần, duy trì hoặc tăng vọt |

## Xem chi tiết

- **Vỏ:** kín, cắt góc, trong suốt hoặc bỏ hẳn.
- **Tháo rời:** kéo thanh trượt để tách các bộ phận. Ở mô hình Phân hạch, thanh này là *Tiến trình*.
- **Chạm vào bộ phận** để đọc vai trò, rồi chọn *Mở chi tiết*, *Xem riêng* hoặc *Ẩn*.
- **Tên bộ phận:** hiện nhãn cho những phần đang nhìn thấy.
- Kéo để xoay, chụm hoặc lăn chuột để phóng to, kéo hai ngón (hoặc chuột phải) để dời.

## Xem AR

1. **Đặt lên mặt bàn** (điện thoại Android có ARCore, trình duyệt Chrome): quét mặt bàn, chạm để đặt mô hình, đi vòng quanh quan sát.
2. **Camera và thẻ AR** (mọi điện thoại có camera, kể cả iPhone): hướng camera vào thẻ đã in. Đây là thẻ số 1, dùng chung với các bài AR khác. Chưa có thẻ, mô hình hiện giữa khung hình và kéo để xoay.

Nút *Đặt lên mặt bàn* chỉ hiện trên thiết bị hỗ trợ. Trang cần mở qua https thì camera mới hoạt động.

## Gợi ý dùng trên lớp

1. **Chuyển hóa năng lượng:** thẻ *Hoạt động*, đi theo 8 bước từ hạt nhân đến lưới điện.
2. **Ba vòng nước:** chọn từng vòng để thấy vì sao nước phóng xạ không tới tua bin.
3. **Điều khiển lò:** hạ, rút thanh điều khiển, quan sát hệ số nhân nơtron k trở về 1. Bấm *Dập lò khẩn cấp* để thấy nhiệt dư vẫn còn.
4. **Phản ứng dây chuyền:** mở mô hình *Dây chuyền*, lần lượt chọn k = 0,8; 1; 1,5; 2 và so sánh biểu đồ số phân hạch theo thế hệ. Kéo thanh k khi đang chạy để đưa phản ứng về tới hạn.
5. **An toàn:** bốn lớp giữ chất phóng xạ, lợi ích và thách thức của điện hạt nhân.
6. **Luyện tập:** trò chơi *Tìm bộ phận* và 10 câu hỏi nhanh.

## Quy ước của mô hình

- Kích thước, số ống, số bó nhiên liệu và khoảng cách được đơn giản hóa để dễ nhìn, không theo tỉ lệ thật.
- Lò định mức 3000 MW nhiệt, 1000 MW điện. Động học lò được rút gọn và chạy nhanh hơn thực tế, chỉ dùng để dạy học.
- Mô hình Dây chuyền: số phân hạch thế hệ sau bằng k lần thế hệ trước, làm tròn ngẫu nhiên thành số nguyên. Lò thật luôn giữ k rất sát 1.
- Mỗi phân hạch tính 200 MeV; than đá tính 30 MJ/kg.

## Chạy trên máy tính

Mở `index.html`, hoặc chạy `node serve.js` rồi vào http://localhost:8080 để dùng được camera. Kiểm tra tự động: `node kiem-tra.js`.

Thư viện đi kèm trong `lib/`: [three.js](https://threejs.org) (MIT) và [js-aruco2](https://github.com/damianofalcioni/js-aruco2); giấy phép nằm cùng thư mục.
