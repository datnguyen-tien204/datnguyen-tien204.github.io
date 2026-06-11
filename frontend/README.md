# Frontend — InterviewAI OS

React SPA chính của nền tảng — giao diện luyện phỏng vấn AI với voice realtime, avatar AI, dashboard analytics, learning path, và cộng đồng.

**Dev server:** `http://localhost:5173`

---

## Tính năng chính

| Trang | Mô tả |
|---|---|
| Landing page | Giới thiệu sản phẩm, CTA đăng ký |
| Auth | Đăng nhập / đăng ký — Google OAuth, GitHub OAuth, Email OTP |
| Dashboard | Thống kê tổng hợp, radar chart, streak, XP, leaderboard |
| Zen Interview Setup | Chọn vị trí, loại phỏng vấn, persona AI, ngôn ngữ |
| Zen Interview Session | Phỏng vấn voice realtime — avatar AI, STT/TTS streaming |
| Zen Meet | 3 AI agents luân phiên: HR → Manager → Technical → Closing |
| Zen Report | Báo cáo chi tiết sau phiên, radar chart, download PDF |
| Learning Path | Lộ trình học cá nhân hóa, module, quiz, spaced repetition |
| Profile | Hồ sơ cá nhân, upload CV, xem CV đã phân tích |
| Subscription | Chọn gói, thanh toán MoMo |
| Forum | Cộng đồng hỏi đáp, chia sẻ kinh nghiệm |

---

## Cấu trúc thư mục

```
frontend/
├── src/
│   ├── pages/
│   │   ├── HomePageEditorial.jsx      # Landing page
│   │   ├── AuthPageEditorial.jsx      # Login / Register
│   │   ├── PrivacyPage.jsx
│   │   ├── TermsPage.jsx
│   │   └── avatar/                    # Main app pages
│   │       ├── Dashboard.jsx          # Dashboard cá nhân
│   │       ├── ZenSetup.jsx           # Cài đặt phỏng vấn
│   │       ├── ZenSession.jsx         # Phiên phỏng vấn Zen
│   │       ├── ZenMeetPage.jsx        # 3-agent meet mode
│   │       ├── ZenReport.jsx          # Báo cáo sau phỏng vấn
│   │       ├── PracticeSession.jsx    # Luyện tập nhanh
│   │       ├── LearningPath.jsx       # Lộ trình học
│   │       ├── Profile.jsx            # Hồ sơ & CV
│   │       ├── Upgrade.jsx            # Gói đăng ký
│   │       └── Forum.jsx              # Cộng đồng
│   │
│   ├── components/
│   │   ├── avatar/                    # UI components theo tính năng
│   │   ├── InterviewerAvatar.jsx      # AI interviewer visual (Zen)
│   │   ├── MeetAvatar.jsx             # Avatar cho Meet mode
│   │   ├── RadarChart.jsx             # Biểu đồ radar điểm đánh giá
│   │   ├── NLPFeedback.jsx            # Hiển thị phản hồi NLP realtime
│   │   └── ...
│   │
│   ├── contexts/                      # React contexts (auth, session,...)
│   ├── hooks/                         # Custom hooks
│   ├── services/                      # API client, WebSocket client
│   ├── landing-templates/             # HTML templates landing page
│   └── App.jsx                        # Router + provider tree
│
├── public/
├── index.html
├── vite.config.js
├── Dockerfile
└── package.json
```

---

## Khởi động

### Dev (Docker — khuyến nghị)

```bash
# Từ thư mục gốc dự án — khởi động toàn bộ stack
docker compose -f docker-compose.dev.yml up -d --build

# Frontend chạy tại http://localhost:5173
# Hot reload tự động khi sửa code
```

### Local

```bash
cd frontend
npm install
npm run dev       # → http://localhost:5173
```

### Build production

```bash
npm run build     # output: dist/
npm run preview   # preview bản build
```

---

## Kết nối với Backend

| Biến môi trường | Giá trị dev | Mô tả |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api/v1` | REST API base URL |
| `VITE_WS_URL` | `ws://localhost:8000/ws` | WebSocket URL |
| `VITE_MINIO_PROXY_TARGET` | `http://localhost:9000` | MinIO file endpoint |

Trong production, tất cả traffic qua nginx — không cần cấu hình URL tuyệt đối.

---

## Stack

| Layer | Công nghệ |
|---|---|
| Framework | React 18 + Vite |
| Routing | React Router v6 |
| UI Components | Tailwind CSS + shadcn/ui |
| Charts | Recharts (radar, line, bar) |
| Realtime | WebSocket API native + MediaRecorder |
| State | React Context + useState/useReducer |
| Avatar | Three.js / custom WebGL avatar |
| Build | Vite + Rolldown |
