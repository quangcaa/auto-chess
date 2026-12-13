<p align="center">
  <img src="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/cover.svg" width="100%" alt="Auto Chess • Cờ vua trực tuyến. Trắng đi và chiếu hết trong một nước sau 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6.">
</p>

<p align="center">
  <strong>Chơi cờ cùng bạn bè, luyện với Stockfish và xem lại từng nước đi ngay trên trình duyệt.</strong>
</p>

<p align="center">
  <a href="#bat-dau"><strong>Chạy ứng dụng</strong></a> ·
  <a href="#trai-nghiem">Khám phá tính năng</a> ·
  <a href="#cong-nghe">Công nghệ</a> ·
  <a href="#phat-trien">Dành cho lập trình viên</a>
</p>

![Hai người chơi đánh ván Blitz 5+0, trao đổi trong phòng chat và kết thúc bằng nước chiếu hết ở f7](https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/match.gif)

<details>
<summary><strong>♛ Vì sao Trắng thắng sau bốn lượt?</strong></summary>

**4. Qxf7#** — Hậu trắng từ h5 ăn tốt f7 và chiếu hết. Tượng c4 bảo vệ f7 nên vua đen không thể bắt hậu. Hậu cũng kiểm soát e7, còn các ô d8, d7 và f8 đều đang có quân đen.

[Quan sát bàn cờ sau 3. Qh5](https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/board.png). Trong ván minh họa, Đen đi tiếp **3... Nf6**, tấn công hậu nhưng bỏ ngỏ f7.

</details>

<a id="bat-dau"></a>

## 🚀 Bắt đầu

Cài Git, Node.js 24 và Docker Desktop ở chế độ Linux containers. Lần đầu chạy `npm start`, Git tải hai repo con theo phiên bản đã ghim trong repo này. Docker tự cài các gói npm, build giao diện và chuẩn bị MySQL.

```bash
git clone https://github.com/quangcaa/auto-chess.git
cd auto-chess
npm start
```

Mở **[Auto Chess](http://127.0.0.1:3333)** hoặc **[đăng ký tài khoản](http://127.0.0.1:3333/register)** khi terminal báo sẵn sàng. Lần đầu cần Internet để tải image và các gói npm. Những lần sau chỉ cần chạy `npm start` trong thư mục `auto-chess`.

| Lệnh | Tác dụng |
| --- | --- |
| `npm start` | Build React, chạy Express và MySQL, tạo bảng và nạp dữ liệu mẫu. Chạy lại để cập nhật khi sửa code. |
| `npm stop` | Dừng cả hai dịch vụ và giữ dữ liệu. |
| `npm run logs` | Xem 100 dòng log ứng dụng gần nhất. |

Dữ liệu nằm trong volume `auto-chess-local_mysql-data`. Giữ file `auto-chess-be/local/.env` được tạo tự động vì chứa khóa và mật khẩu của bản cài đặt. Không chia sẻ hoặc commit file này.

<details>
<summary><strong>Đã dùng bản cũ hoặc muốn tải mã nguồn trước khi chạy?</strong></summary>

- Để tải cả ba repo ngay từ đầu, dùng `git clone --recurse-submodules https://github.com/quangcaa/auto-chess.git`. Dùng Git để clone vì bản ZIP thiếu thông tin cần thiết để khởi tạo các repo con.
- Nếu đã clone phiên bản đầu chứa hai thư mục mã nguồn thông thường, hãy dừng ứng dụng bằng `npm stop`, giữ nguyên thư mục cũ và clone bản mới sang một thư mục khác. Chạy `git submodule update --init --recursive` ở thư mục mới, rồi sao chép `auto-chess-be/local/.env` từ bản cũ sang đúng vị trí trước khi chạy `npm start` để kết nối lại volume MySQL cũ.

</details>

**Thử ngay một ván.** Mở hai cửa sổ trình duyệt, trong đó có một cửa sổ ẩn danh. Đăng nhập bằng hai tài khoản khác nhau và cùng chọn **5+0 Blitz**. Mỗi người có 5 phút và không được cộng giờ sau mỗi nước. Nếu chỉ có một mình, chọn **Play with Computer**.

<a id="trai-nghiem"></a>

## ♟️ Từ phòng chờ đến nước cuối

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>⚡ Ghép trận nhanh</strong><br>
      <a href="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/pair.gif"><img src="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/pair.gif" width="100%" alt="Chọn 5+0 trên Quick Pairing, chờ đối thủ rồi vào bàn cờ"></a>
      Chọn một trong 11 mức thời gian. Khi có người chọn cùng mức, cả hai được đưa vào bàn cờ.
    </td>
    <td width="50%" valign="top">
      <strong>↶ Xem lại ván đấu</strong><br>
      <a href="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/replay.gif"><img src="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/replay.gif" width="100%" alt="Chọn từng nước trong biên bản để trở lại các thế cờ trước đó"></a>
      Mở một ván trong hồ sơ rồi chọn nước đi ở cột Trắng hoặc Đen để xem lại thế cờ tại thời điểm đó.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>🤖 Luyện cùng Stockfish</strong><br>
      <a href="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/engine.gif"><img src="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/engine.gif" width="100%" alt="Stockfish đi sáu nước, sau đó người chơi đảo chiều bàn cờ"></a>
      Chọn một trong 8 độ khó. Dùng <b>Computer Move</b> để máy đi một nước, <b>Undo</b> để thử lại hoặc <b>Flip board</b> để đổi góc nhìn.
    </td>
    <td width="50%" valign="top">
      <strong>🧩 Giải thế cờ</strong><br>
      <a href="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/puzzle.png"><img src="https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/puzzle.png" width="100%" alt="Bài tập chiến thuật với gợi ý đưa tượng từ a2 đến e6"></a>
      Kéo quân để giải bài. <b>Get a hint</b> đánh dấu ô đi và ô đến. Nếu Lichess không phản hồi, ứng dụng lấy bài dự phòng từ máy chủ.
    </td>
  </tr>
</table>

### Chơi cùng bạn bè

1. **Tạo phòng.** Chọn **Create Game**, đặt số phút, số giây cộng thêm và màu quân. Nhấn **Start Game**.
2. **Vào bàn.** Đối thủ nhấp đúp vào phòng trong **Lobby** hoặc nhập mã ở **Join Game**. Khi chơi trực tuyến, nhấp vào quân rồi nhấp ô đích.
3. **Xem trực tiếp.** Người thứ ba mở **Livestream → Spectate** để theo dõi bàn cờ từ góc nhìn của Trắng.

Trong ván, hai người có thể trò chuyện qua **Chat room**. Sau ván, dùng **Inbox** để nhắn riêng hoặc **Forum** để phân tích một thế cờ. Người chơi có thể gửi báo cáo từ hồ sơ, quản trị viên xem báo cáo trong **Admin**.

<a id="cong-nghe"></a>

## 🛠️ Công nghệ

![React, Vite, Tailwind CSS, Node.js, Express, Socket.IO, MySQL, Sequelize, Docker và Playwright](https://raw.githubusercontent.com/quangcaa/auto-chess-be/3c280cec26b85df68cd817675e440c1c1e61bbd4/docs/media/stack.svg)

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Giao diện | React 18, Vite 5, Tailwind CSS, Radix UI và Zustand. React Router tải từng màn hình khi cần. |
| Bàn cờ | react-chessboard hiển thị quân cờ, chess.js kiểm tra luật và đọc biên bản. Stockfish chạy trong Web Worker. |
| Ván trực tuyến | Socket.IO đồng bộ nước đi, đồng hồ, chat và bàn cờ của khán giả. Máy chủ quyết định kết quả. |
| Tài khoản và dữ liệu | Express cung cấp REST API. JWT xác thực phiên, bcryptjs băm mật khẩu. Sequelize lưu dữ liệu trong MySQL 8.4. |
| Vận hành và kiểm thử | Docker Compose chạy ứng dụng và MySQL. Node Test Runner kiểm thử logic, Playwright điều khiển Chromium. |

<a id="phat-trien"></a>

## 🧰 Phát triển và kiểm thử

[Backend](https://github.com/quangcaa/auto-chess-be) và [frontend](https://github.com/quangcaa/auto-chess-fe-2) là hai Git submodule độc lập. Lịch sử commit và danh sách người đóng góp nằm trong từng repo. [Cấu hình submodule](.gitmodules) lưu địa chỉ, còn mỗi commit của repo tổng ghim một cặp phiên bản cụ thể.

**Cập nhật bản chạy.** Khi không có thay đổi cục bộ, chạy `git pull --ff-only` trong repo tổng rồi `npm start`. Lệnh khởi động đồng bộ hai repo con về đúng commit đã ghim. Nếu đang phát triển trong repo con, hãy lưu thay đổi trên một nhánh trước khi đồng bộ.

**Phát hành phiên bản mới.** Commit và push trong repo con trước. Sau đó, tại thư mục gốc, chạy `git add auto-chess-be auto-chess-fe-2`, kiểm tra `git diff --cached --submodule=log` rồi commit và push các tham chiếu mới. Repo tổng chỉ nhận phiên bản mới khi tham chiếu được cập nhật.

| Tài liệu | Nội dung |
| --- | --- |
| [Frontend](https://github.com/quangcaa/auto-chess-fe-2#phat-trien) | Chạy Vite, tìm component theo màn hình, lint và build. |
| [Backend](https://github.com/quangcaa/auto-chess-be#phat-trien) | Luồng xử lý nước đi, cấu hình MySQL, REST API, sự kiện Socket.IO và kiểm thử. |
| [Docker Compose](https://github.com/quangcaa/auto-chess-be/blob/main/local/compose.yaml) | Cổng, volume và kiểm tra tình trạng dịch vụ. |
| [Kịch bản E2E](https://github.com/quangcaa/auto-chess-be/blob/main/e2e/scenarios.js) | Chạy thử bằng nhiều phiên Chromium với MySQL tạm. |

Ứng dụng phục vụ trên máy cục bộ. Kết quả và các nước đã ghi được lưu trong MySQL. Hàng chờ, phòng đang mở và đồng hồ của ván chưa kết thúc nằm trong bộ nhớ máy chủ, vì vậy hãy kết thúc ván trước khi dừng dịch vụ.

---

**Auto Chess** · Dự án Phát triển ứng dụng Web, INT3306 8 · UET

[@quangcaa](https://github.com/quangcaa) · [@22026541-dxtruong](https://github.com/22026541-dxtruong) · [@ductantb](https://github.com/ductantb) · [@QuangVu04](https://github.com/QuangVu04) · [@AnNgoexe](https://github.com/AnNgoexe)

<sub>Ảnh và GIF được ghi từ ứng dụng với tài khoản minh họa. Biểu tượng công nghệ từ Simple Icons và quân cờ từ Font Awesome qua React Icons. Xem <a href="https://github.com/quangcaa/auto-chess-be/blob/main/docs/media/credits.md">nguồn tài nguyên</a>.</sub>
