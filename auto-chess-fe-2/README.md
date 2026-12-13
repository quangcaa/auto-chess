<p align="center">
  <img src="docs/media/cover.svg" width="100%" alt="Auto Chess • Cờ vua trực tuyến. Trắng đi và chiếu hết trong một nước sau 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6.">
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

![Hai người chơi đánh ván Blitz 5+0, trao đổi trong phòng chat và kết thúc bằng nước chiếu hết ở f7](docs/media/match.gif)

<details>
<summary><strong>♛ Vì sao Trắng thắng sau bốn lượt?</strong></summary>

**4. Qxf7#** — Hậu trắng từ h5 ăn tốt f7 và chiếu hết. Tượng c4 bảo vệ f7 nên vua đen không thể bắt hậu. Hậu cũng kiểm soát e7, còn các ô d8, d7 và f8 đều đang có quân đen.

[Quan sát bàn cờ sau 3. Qh5](docs/media/board.png). Trong ván minh họa, Đen đi tiếp **3... Nf6**, tấn công hậu nhưng bỏ ngỏ f7.

</details>

<a id="bat-dau"></a>

## 🚀 Bắt đầu

Cần **Node.js 24**, **Git** và **Docker Desktop** ở chế độ Linux containers. Nếu đã có hai repo cạnh nhau, bỏ qua hai lệnh clone. Chạy từ thư mục cha của cả hai repo.

```bash
git clone https://github.com/quangcaa/auto-chess-be.git
git clone https://github.com/quangcaa/auto-chess-fe-2.git
node auto-chess-be/local/stack.cjs start
```

**[Mở Auto Chess](http://127.0.0.1:3333) · [Đăng ký tài khoản](http://127.0.0.1:3333/register)**

Docker build giao diện, chạy Express và MySQL, tạo bảng rồi nạp dữ liệu mẫu. Lần đầu cần Internet. Khi terminal báo sẵn sàng, bạn có thể đóng terminal. Dịch vụ tiếp tục chạy nền.

<details>
<summary><strong>Dừng, xem log và chạy lại</strong></summary>

| Thao tác | Từ thư mục cha sau khi clone | Workspace có sẵn package.json ở thư mục cha |
| --- | --- | --- |
| Khởi động hoặc cập nhật sau khi sửa code | `node auto-chess-be/local/stack.cjs start` | `npm start` |
| Dừng và giữ dữ liệu | `node auto-chess-be/local/stack.cjs stop` | `npm stop` |
| Xem 100 dòng log ứng dụng gần nhất | `node auto-chess-be/local/stack.cjs logs` | `npm run logs` |

MySQL lưu dữ liệu trong volume `auto-chess-local_mysql-data`. Giữ file `auto-chess-be/local/.env` vì nó chứa mật khẩu và khóa được tạo cho máy của bạn. File này được Git bỏ qua. Không chia sẻ hoặc commit nội dung file.

Nếu không truy cập được trang, kiểm tra Docker Desktop và cổng `3333`. Bản Docker chỉ mở trên máy cục bộ. Để thử hai người chơi trên một máy, dùng hai phiên trình duyệt riêng.

</details>

**Thử ngay một ván.** Mở hai cửa sổ trình duyệt, trong đó có một cửa sổ ẩn danh. Đăng nhập bằng hai tài khoản khác nhau và cùng chọn **5+0 Blitz**. Mỗi người có 5 phút và không được cộng giờ sau mỗi nước. Nếu chỉ có một mình, chọn **Play with Computer**.

<a id="trai-nghiem"></a>

## ♟️ Từ phòng chờ đến nước cuối

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>⚡ Ghép trận nhanh</strong><br>
      <a href="docs/media/pair.gif"><img src="docs/media/pair.gif" width="100%" alt="Chọn 5+0 trên Quick Pairing, chờ đối thủ rồi vào bàn cờ"></a>
      Chọn một trong 11 mức thời gian. Khi có người chọn cùng mức, cả hai được đưa vào bàn cờ.
    </td>
    <td width="50%" valign="top">
      <strong>↶ Xem lại ván đấu</strong><br>
      <a href="docs/media/replay.gif"><img src="docs/media/replay.gif" width="100%" alt="Chọn từng nước trong biên bản để trở lại các thế cờ trước đó"></a>
      Mở một ván trong hồ sơ rồi chọn nước đi ở cột Trắng hoặc Đen để xem lại thế cờ tại thời điểm đó.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>🤖 Luyện cùng Stockfish</strong><br>
      <a href="docs/media/engine.gif"><img src="docs/media/engine.gif" width="100%" alt="Stockfish đi sáu nước, sau đó người chơi đảo chiều bàn cờ"></a>
      Chọn một trong 8 độ khó. Dùng <b>Computer Move</b> để máy đi một nước, <b>Undo</b> để thử lại hoặc <b>Flip board</b> để đổi góc nhìn.
    </td>
    <td width="50%" valign="top">
      <strong>🧩 Giải thế cờ</strong><br>
      <a href="docs/media/puzzle.png"><img src="docs/media/puzzle.png" width="100%" alt="Bài tập chiến thuật với gợi ý đưa tượng từ a2 đến e6"></a>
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

![React, Vite, Tailwind CSS, Node.js, Express, Socket.IO, MySQL, Sequelize, Docker và Playwright](docs/media/stack.svg)

| Thành phần | Công nghệ và vai trò |
| --- | --- |
| Giao diện | React 18, Vite 5, Tailwind CSS, Radix UI và Zustand. React Router tải từng màn hình khi cần. |
| Bàn cờ | react-chessboard hiển thị quân cờ, chess.js kiểm tra luật và đọc biên bản. Stockfish chạy trong Web Worker. |
| Ván trực tuyến | Socket.IO đồng bộ nước đi, đồng hồ, chat và bàn cờ của khán giả. Máy chủ quyết định kết quả. |
| Tài khoản và dữ liệu | Express cung cấp REST API. JWT xác thực phiên, bcryptjs băm mật khẩu. Sequelize lưu dữ liệu trong MySQL 8.4. |
| Vận hành và kiểm thử | Docker Compose chạy ứng dụng và MySQL. Node Test Runner kiểm thử logic, Playwright điều khiển Chromium. |

<a id="phat-trien"></a>

## 🧰 Phát triển frontend

**[Mã nguồn backend](https://github.com/quangcaa/auto-chess-be)** · [Định tuyến](src/App.jsx) · [Bàn cờ](src/components/game/Board.jsx) · [Stockfish](src/stockfish/engine.ts)

### Chạy Vite khi sửa giao diện

Giữ backend đang chạy. Trong thư mục `auto-chess-fe-2`, tạo file `.env.local` với nội dung sau nếu bạn dùng máy chủ Docker ở trên.

```dotenv
VITE_API_URL=http://127.0.0.1:3333/api
```

```bash
npm ci
npm run dev
```

Mở URL Vite in trong terminal. Nếu thay đổi `.env.local`, khởi động lại Vite. [Axios](src/utils/axios.js) dùng URL có tiền tố `/api`. [Socket.IO](src/store/socketStore.js) lấy cùng giao thức, máy chủ và cổng, rồi gửi access token khi kết nối. Không đặt khóa bí mật trong biến `VITE_*` vì trình duyệt có thể đọc được chúng.

### Tìm phần cần sửa

| Màn hình | Đường dẫn | Mã nguồn |
| --- | --- | --- |
| Phòng chờ và tạo ván | `/` | [Homepage](src/screens/Homepage.jsx) · [CreateGameCard](src/components/homepage/CreateGameCard.jsx) |
| Chơi và xem lại | `/game/:game_id` | [Game](src/screens/Game.jsx) · [Timer](src/components/game/Timer.jsx) · [MoveList](src/components/game/MoveList.jsx) |
| Khán giả | `/spectate/:game_id` | [SpectateGame](src/screens/SpectateGame.jsx) |
| Luyện tập | `/computer`, `/puzzle` | [Computer](src/screens/Computer.jsx) · [Puzzle](src/screens/Puzzle.jsx) |
| Cộng đồng | `/inbox`, `/forum`, `/@/:username` | [Inbox](src/screens/Inbox.jsx) · [Forum](src/screens/Forum.jsx) · [Profile](src/screens/Profile.jsx) |
| Người dùng và quản trị | `/setting`, `/report`, `/admin` | [Setting](src/screens/Setting.jsx) · [Report](src/screens/Report.jsx) · [Admin](src/screens/Admin.jsx) |

### Kiểm tra và đóng gói

```bash
npm run lint -- --max-warnings=0
npm run build
npm run preview
```

Bản Docker tự build với `VITE_API_URL=/api` và sao chép `dist/` vào Express. Nếu đóng gói thủ công để Express phục vụ giao diện, đặt cùng giá trị trước khi build và sao chép nội dung `dist/` sang `auto-chess-be/dist/`. Cập nhật đồng thời cả hai repo khi thay đổi sự kiện Socket.IO.

Bộ [kiểm thử E2E](https://github.com/quangcaa/auto-chess-be#phat-trien) nằm ở backend. Nó dùng Chromium và MySQL tạm để kiểm tra các thao tác trên giao diện, kể cả ván đấu giữa hai tài khoản và góc nhìn của khán giả.

---

**Auto Chess** · Dự án Phát triển ứng dụng Web, INT3306 8 · UET

[@quangcaa](https://github.com/quangcaa) · [@22026541-dxtruong](https://github.com/22026541-dxtruong) · [@ductantb](https://github.com/ductantb) · [@QuangVu04](https://github.com/QuangVu04) · [@AnNgoexe](https://github.com/AnNgoexe)

<sub>Ảnh và GIF được ghi từ ứng dụng với tài khoản minh họa. Biểu tượng công nghệ từ Simple Icons và quân cờ từ Font Awesome qua React Icons. Xem <a href="docs/media/credits.md">nguồn tài nguyên</a>.</sub>
