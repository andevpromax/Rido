# Ride-Hailing Platform MVP

An original ride-hailing marketplace platform built with modern technologies.

## 🏗 Architecture

This is a monorepo containing:
- **Backend** - NestJS REST API + WebSocket server
- **Rider App** - React Native mobile app for riders
- **Driver App** - React Native mobile app for drivers  
- **Admin Panel** - Next.js web app for platform management

## 📱 Tech Stack

### Mobile Apps
- React Native with Expo
- TypeScript
- React Navigation
- Zustand (state management)
- Socket.IO client
- React Native Maps

### Backend
- NestJS
- PostgreSQL + Prisma ORM
- Socket.IO
- JWT authentication
- TypeScript

### Admin Panel
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui components

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)

### 1. Backend Setup

```bash
cd apps/backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

Backend runs on `http://localhost:3000`

### 2. Rider App

```bash
cd apps/rider-app
npm install
cp .env.example .env
npx expo start
```

### 3. Driver App

```bash
cd apps/driver-app
npm install
cp .env.example .env
npx expo start
```

### 4. Admin Panel

```bash
cd apps/admin-panel
npm install
cp .env.example .env.local
npm run dev
```

Admin panel runs on `http://localhost:3001`

## 📖 Documentation

**[📚 Full Documentation](./docs/README.md)** - Complete documentation index

### Quick Links
- [Quick Start Guide](./docs/guides/QUICK_START.md)
- [Product Specification](./docs/product/PRODUCT_SPEC.md)
- [Architecture](./docs/architecture/ARCHITECTURE.md)
- [API Contract](./docs/architecture/API_CONTRACT.md)
- [Database Schema](./docs/architecture/DATABASE_SCHEMA.prisma)
- [Development Roadmap](./docs/product/ROADMAP.md)

## 🗂 Project Structure

```
taxi/
├── apps/
│   ├── backend/          # NestJS backend
│   ├── rider-app/        # Rider mobile app
│   ├── driver-app/       # Driver mobile app
│   └── admin-panel/      # Admin web app
├── docs/                 # Documentation
├── PRODUCT_SPEC.md
├── ARCHITECTURE.md
├── API_CONTRACT.md
├── WEBSOCKET_EVENTS.md
├── DATABASE_SCHEMA.prisma
├── ROADMAP.md
└── README.md
```

## 🎯 Current Status: Milestone 2 Complete ✅

- ✅ **Milestone 1:** Project setup, authentication, database ✅
- ✅ **Milestone 2:** Maps, location, price estimation ✅
- 🚧 **Milestone 3:** Ride request flow - NEXT
- ⏳ Milestone 4: Driver app core features
- ⏳ Milestone 5: Real-time matching & WebSockets

## 🔐 Default Credentials (Development)

### Admin Login
- Email: `admin@ridelink.com`
- Password: `admin123`

### Test User (Rider)
- Phone: `+1234567890`
- OTP: `123456` (mock - any 6 digits work)

### Test Driver
- Phone: `+0987654321`
- OTP: `123456`

## 🧪 Testing

```bash
# Backend tests
cd apps/backend
npm run test

# E2E tests
npm run test:e2e
```

## 📝 Development Notes

- OTP verification is mocked in development (any 6-digit code works)
- Payments are mocked (no real payment processing)
- SMS sending is mocked (OTP logged to console)
- File uploads stored locally (use S3 in production)

## 🚀 Deployment

See deployment guides in `docs/` folder:
- Backend deployment (Railway, Render, AWS)
- Mobile app deployment (EAS Build)
- Admin panel deployment (Vercel, Netlify)

## 📄 License

This is a learning/portfolio project. Original design and implementation.

## 🤝 Contributing

This is currently a solo project for portfolio purposes.

---

**Note:** This is NOT a Bolt/Uber clone. This is an original product inspired by common ride-hailing patterns.
