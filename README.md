# Blibb — Real-Time Chat & Calling Platform

Blibb is a full-stack messaging application built with the MERN stack, Socket.IO and WebRTC. It supports real-time one-to-one conversations, group chats, file sharing, presence, and browser-based audio/video calls.

<p align="center">
  <a href="https://frontend-roan-two-27.vercel.app"><strong>Live Application</strong></a>
  ·
  <a href="https://github.com/Sarthak149-uni/fullstack-chat-app"><strong>Source Code</strong></a>
</p>

## Application screenshots

Screenshots below show the main Blibb workflows and calling interfaces.

| Login | Create account |
|---|---|
| ![Blibb login](docs/screenshots/01-login.png) | ![Blibb create account](docs/screenshots/02-create-account.png) |

| Chat interface | Group conversation |
|---|---|
| ![Blibb chat interface](docs/screenshots/03-chat-interface.png) | ![Blibb group conversation](docs/screenshots/04-group-conversation.png) |

| Direct chat and file sharing | Outgoing voice call |
|---|---|
| ![Blibb direct chat and file sharing](docs/screenshots/05-direct-chat-file-sharing.png) | ![Blibb outgoing voice call](docs/screenshots/06-outgoing-voice-call.png) |

| Incoming voice call | Active voice call |
|---|---|
| ![Blibb incoming voice call](docs/screenshots/07-incoming-voice-call.png) | ![Blibb active voice call](docs/screenshots/08-active-voice-call.png) |

| Outgoing video call | Incoming video call |
|---|---|
| ![Blibb outgoing video call](docs/screenshots/09-outgoing-video-call.png) | ![Blibb incoming video call](docs/screenshots/10-incoming-video-call.png) |

## Live deployment

| Component | Deployment |
|---|---|
| Frontend | [Blibb on Vercel](https://frontend-roan-two-27.vercel.app) |
| Backend API and Socket.IO | [Render service](https://chatty-backend-bu72.onrender.com) |
| Database | MongoDB Atlas (configure your own connection string) |
| Media and file storage | Cloudinary |

> The Render service hostname is retained from the original deployment. The product displayed to users is branded as **Blibb**.

## Features

### Accounts and profiles
- Sign up, log in and log out with JWT-based authentication.
- Protected API routes and password hashing with bcrypt.
- Update profile information and upload a profile picture through Cloudinary.
- Forgot-password and reset-password token flow. **Email delivery is not configured yet**; the current backend writes the reset link to its logs.

### Messaging
- Real-time one-to-one messaging using Socket.IO.
- Online/offline presence.
- Typing indicators and read receipts.
- Message history with pagination.
- Edit and delete your own messages.
- Share images and files through Cloudinary.

### Groups
- Create, update and leave group conversations.
- Send and retrieve group messages.
- Real-time group membership and message events.

### Audio and video
- Browser-based one-to-one audio and video calls using WebRTC.
- Socket.IO signaling for call setup, SDP exchange and ICE candidate exchange.
- STUN support and optional TURN configuration for networks where direct peer connectivity is restricted.
- Microphone and camera controls.

### Interface
- Responsive React interface with theme settings.
- Zustand for client-side state management.
- Toast notifications and browser notifications for incoming messages.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router |
| UI | Tailwind CSS, DaisyUI, Lucide React |
| State | Zustand |
| API | Node.js, Express |
| Database | MongoDB, Mongoose |
| Real-time | Socket.IO |
| Calling | WebRTC, STUN/TURN |
| Authentication | JWT, bcryptjs, HTTP-only cookie |
| Uploads | Cloudinary, Multer |
| Deployment | Vercel (frontend), Render (backend) |

## Architecture

```text
Browser
  ├── React + Vite application (Vercel)
  │     ├── REST requests ───────────────┐
  │     ├── Socket.IO connection ────────┤
  │     └── WebRTC audio/video media     │
  │                                      ▼
  └────────────────────────────── Node.js + Express (Render)
                                         ├── JWT authentication
                                         ├── Socket.IO signaling and events
                                         ├── Mongoose ── MongoDB
                                         └── Cloudinary uploads

WebRTC media is exchanged peer-to-peer when network conditions allow;
TURN relays media when a direct connection cannot be established.
```

## Repository structure

```text
fullstack-chat-app/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── lib/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── routes/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── store/
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
└── README.md
```

## Run locally

### 1. Prerequisites

- Node.js (LTS recommended) and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- A Cloudinary account for profile pictures and file uploads
- Optional: TURN credentials for reliable calls across restrictive networks

### 2. Clone the repository

```bash
git clone https://github.com/Sarthak149-uni/fullstack-chat-app.git
cd fullstack-chat-app
```

### 3. Configure the backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and provide your own values:

```env
PORT=5001
NODE_ENV=development
MONGODB_URL=mongodb://127.0.0.1:27017/blibb
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend:

```bash
npm run dev
```

### 4. Configure the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env`. TURN settings are optional for local development; configure them if you have TURN credentials:

```env
# Optional: comma-separated TURN URLs supplied by your TURN provider
VITE_TURN_URL=
VITE_TURN_USERNAME=
VITE_TURN_CREDENTIAL=
```

Start the frontend:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Deployment configuration

### Backend — Render

Configure these environment variables in the Render service:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Set to `production` |
| `PORT` | Render provides this automatically |
| `MONGODB_URL` | MongoDB connection string |
| `JWT_SECRET` | Long, random signing secret |
| `FRONTEND_URL` | Exact deployed frontend origin |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### Frontend — Vercel

- Set the project root to `frontend`.
- Build command: `npm run build`.
- Output directory: `dist`.
- If using TURN, add `VITE_TURN_URL`, `VITE_TURN_USERNAME` and `VITE_TURN_CREDENTIAL` as Vercel environment variables, then redeploy.
- The Vercel rewrite in `frontend/vercel.json` proxies `/api/*` to the Render backend.

**Keep credentials private.** Never commit real `.env` files, MongoDB URIs, JWT secrets, or Cloudinary/TURN credentials.

## Available scripts

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start the API with Nodemon |
| `npm start` | Start the production server |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Security and implementation notes

- Authentication uses signed JWTs stored in cookies; protected routes validate the token.
- Passwords are hashed with bcryptjs.
- Authentication endpoints have request rate limiting.
- User uploads are stored through Cloudinary rather than committed to the repository.
- TURN credentials are public to the browser at runtime; use time-limited credentials from your TURN provider where supported. Do not reuse account passwords or long-lived administrative secrets in frontend variables.
- Password-reset email delivery still requires an email provider integration.
- WebRTC connectivity depends on browser permissions, network conditions and correctly configured STUN/TURN servers.

## Future improvements

- Integrate a transactional email provider for password-reset delivery.
- Add automated backend and frontend tests.
- Add stronger file-type validation and configurable upload limits.
- Add call quality diagnostics and improved reconnect handling.
- Add CI checks and deployment health monitoring.

## License

No license has been added yet. If you plan to accept contributions or permit reuse, add an appropriate open-source license.
