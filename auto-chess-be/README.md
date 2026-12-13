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

## 🧰 Phát triển backend

**[Mã nguồn giao diện](https://github.com/quangcaa/auto-chess-fe-2)** · [Cấu hình Docker](local/compose.yaml) · [REST API](routes/index.js) · [Socket.IO](socket/GameManager.js) · [Bộ kiểm thử](test/)

### Một nước đi được xử lý thế nào?

```mermaid
sequenceDiagram
    participant P as Người chơi
    participant S as Socket.IO
    participant G as Game
    participant D as MySQL
    participant R as Đối thủ và khán giả
    P->>S: move
    S->>G: Xếp lượt xử lý theo ván
    G->>G: Kiểm tra lượt, đồng hồ và luật cờ
    alt Nước đi hợp lệ và còn giờ
        G->>D: Lưu nước đi và cập nhật ván trong một giao dịch
        alt Ghi thành công
            D-->>G: Commit
            G-->>S: Trạng thái mới
            S-->>R: Cập nhật bàn cờ
            S-->>P: Xác nhận nước đi
        else Ghi thất bại
            G->>G: Hoàn tác bàn cờ
            S-->>P: Báo lỗi lưu
        end
    else Sai lượt hoặc nước đi không hợp lệ
        S-->>P: Từ chối nước đi
    end
```

[Game.js](socket/Game.js) lưu thế cờ bằng FEN và biên bản bằng PGN. [GameManager.js](socket/GameManager.js) quản lý phòng, hàng chờ và đồng hồ trong bộ nhớ của tiến trình Node.js. Tải lại trang có thể đồng bộ với ván đang chạy. Khởi động lại máy chủ sẽ mất phòng và đồng hồ đang hoạt động, dù các nước đã ghi vẫn còn trong MySQL.

<details>
<summary><strong>Chạy backend trực tiếp với MySQL riêng</strong></summary>

Chạy trong thư mục backend. Nếu bản Docker đang dùng cổng 3333, dừng bản đó trước hoặc chọn cổng khác và cập nhật URL của frontend.

1. Tạo database MySQL trống và cấp quyền tạo bảng, sửa cấu trúc và đọc ghi dữ liệu cho tài khoản ứng dụng.
2. Sao chép [.env.example](.env.example) thành `.env` và điền các biến bên dưới.
3. Cài gói và chuẩn bị dữ liệu. Chỉ chạy bước seed trên database mới, trừ khi bạn đã bật theo dõi seeder ngay từ đầu.

```bash
npm ci
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```

| Biến | Giá trị hoặc cách cấu hình |
| --- | --- |
| `NODE_ENV`, `PORT` | `development`, `3333` |
| `MYSQL_DB_HOST`, `MYSQL_DB_PORT` | Ví dụ `127.0.0.1`, `3306`. Nếu có `MYSQL_SERVICE_HOST`, giá trị này được ưu tiên. |
| `MYSQL_DB_DATABASE`, `MYSQL_DB_USER`, `MYSQL_DB_PASSWORD` | Tên database, tài khoản và mật khẩu MySQL riêng của bạn. |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | Hai khóa ngẫu nhiên khác nhau. |
| `ACCESS_TOKEN_LIFE`, `REFRESH_TOKEN_LIFE` | Ví dụ `15m` và `7d`. |
| `TRACK_SEEDS` | Đặt `yes` trước lần seed đầu tiên để ghi nhận seeder vào bảng `SequelizeData`. |
| `VITE_URL`, `MAILTRAP_TOKEN` | URL trang web và token Mailtrap để gửi liên kết đặt lại mật khẩu. Kiểm tra địa chỉ gửi trong [mailtrap/config.js](mailtrap/config.js). |

Khi nâng cấp database cũ, chạy `npx sequelize-cli db:migrate`. [Migration mô tả báo cáo](db/migrations/20261213000000-expand-report-description.js) hỗ trợ 3.000 ký tự và từ chối rollback nếu thao tác này làm mất nội dung.

</details>

<details>
<summary><strong>REST API và sự kiện thời gian thực</strong></summary>

REST dùng tiền tố `/api`. Với tuyến cần đăng nhập, gửi `Authorization: Bearer <accessToken>`. Socket.IO nhận token qua `auth.accessToken` khi kết nối.

| Nhóm | Điểm vào | Mã nguồn |
| --- | --- | --- |
| Tài khoản | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh` | [auth](routes/auth.js) |
| Ván và bài tập | `GET /game/:game_id`, `GET /puzzle/training` | [game](routes/game.js) · [puzzle](routes/puzzle.js) |
| Tin nhắn và diễn đàn | `GET /inbox`, `POST /inbox/send-message/:userId`, `GET /forum` | [inbox](routes/inbox.js) · [forum](routes/forum.js) |
| Hồ sơ và báo cáo | `GET /@/:username`, `POST /@/:username/report`, `GET /report` dành cho admin | [profile](routes/profile.js) · [report](routes/report.js) |

**Ghép trận** dùng `join_quick_pairing` và `paired`. **Phòng tùy chỉnh** dùng `create_game`, `join_game` và `start_now`. **Trong ván**, client gửi `move`, nhận `time_update` và `game_over`. Sau khi kết nối lại, `sync_game` trả về bàn cờ, lịch sử và thời gian còn lại của người chơi.

</details>

### Kiểm thử

Trong thư mục backend, dùng Node.js 24 để chạy cả các bài kiểm tra SQLite trong bộ nhớ.

```bash
npm ci
npm test
```

Để chạy E2E trên Chromium, bật Docker và giữ frontend tại `../auto-chess-fe-2`.

```bash
npm ci --prefix ../auto-chess-fe-2
npx playwright install chromium
npm run test:e2e
```

[Trình chạy](e2e/run.js) tạo MySQL 8.4 tạm, chạy migration và seed, khởi động Express cùng Vite rồi dọn môi trường khi kết thúc. [Các kịch bản](e2e/scenarios.js) kiểm tra đăng ký, ghép trận, chiếu hết, xem lại, khán giả, tin nhắn, diễn đàn, hồ sơ, Stockfish, báo cáo và đăng nhập trên bản build. Bài kiểm tra đồng hồ chờ đủ một phút. Bài tập dự phòng được kiểm tra bằng cách chặn yêu cầu đến Lichess.

---

**Auto Chess** · Dự án Phát triển ứng dụng Web, INT3306 8 · UET

[@quangcaa](https://github.com/quangcaa) · [@22026541-dxtruong](https://github.com/22026541-dxtruong) · [@ductantb](https://github.com/ductantb) · [@QuangVu04](https://github.com/QuangVu04) · [@AnNgoexe](https://github.com/AnNgoexe)

<sub>Ảnh và GIF được ghi từ ứng dụng với tài khoản minh họa. Biểu tượng công nghệ từ Simple Icons và quân cờ từ Font Awesome qua React Icons. Xem <a href="docs/media/credits.md">nguồn tài nguyên</a>.</sub>
