# Ride-Hailing Platform - Architecture Document

## System Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Rider App     │     │   Driver App    │     │  Admin Panel    │
│ (React Native)  │     │ (React Native)  │     │   (Next.js)     │
└────────┬────────┘     └────────┬────────┘     └────────┬────────┘
         │                       │                       │
         │         HTTP/REST     │                       │
         └───────────┬───────────┴───────────────────────┘
                     │
         ┌───────────▼────────────┐
         │    NestJS Backend      │
         │  ┌──────────────────┐  │
         │  │  Auth Module     │  │
         │  │  Users Module    │  │
         │  │  Drivers Module  │  │
         │  │  Rides Module    │  │
         │  │  Payments Module │  │
         │  │  Pricing Module  │  │
         │  │  Ratings Module  │  │
         │  │  Admin Module    │  │
         │  └──────────────────┘  │
         └─────────┬──────────────┘
                   │
         ┌─────────┼────────────┐
         │         │            │
         ▼         ▼            ▼
   ┌─────────┐ ┌────────┐ ┌──────────┐
   │PostgreSQL│ │Socket.IO│ │ Redis   │
   │         │ │         │ │ (Future) │
   └─────────┘ └────────┘ └──────────┘
```

---

## Technology Stack

### Frontend (Mobile Apps)
- **Framework:** React Native with Expo SDK 50+
- **Language:** TypeScript 5+
- **State Management:** Zustand or Context API
- **Navigation:** React Navigation 6
- **Maps:** react-native-maps (Google Maps / Mapbox)
- **Location:** expo-location
- **Notifications:** expo-notifications
- **HTTP Client:** Axios
- **WebSocket Client:** socket.io-client
- **Form Handling:** React Hook Form
- **Validation:** Zod
- **UI Components:** Custom components + React Native Paper (optional)

### Frontend (Admin Panel)
- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript 5+
- **Styling:** Tailwind CSS
- **UI Library:** shadcn/ui or Radix UI
- **State Management:** React Context / Zustand
- **Forms:** React Hook Form + Zod
- **Charts:** Recharts or Chart.js
- **Tables:** TanStack Table
- **Maps:** @vis.gl/react-google-maps or Mapbox GL

### Backend
- **Framework:** NestJS 10+
- **Language:** TypeScript 5+
- **Runtime:** Node.js 20+
- **API Style:** RESTful + WebSocket
- **Real-time:** Socket.IO
- **Validation:** class-validator, class-transformer
- **Authentication:** JWT (Passport.js)
- **ORM:** Prisma 5+
- **Database:** PostgreSQL 15+
- **File Upload:** Multer
- **Logging:** Winston or Pino
- **Documentation:** Swagger/OpenAPI

### Infrastructure (MVP)
- **Database:** PostgreSQL (local or cloud)
- **File Storage:** Local filesystem (S3 for production)
- **Deployment:** Docker containers
- **Environment:** .env files

### Infrastructure (Production - Future)
- **Cache:** Redis
- **Message Queue:** Redis or RabbitMQ
- **CDN:** CloudFront or Cloudflare
- **Object Storage:** AWS S3 / Google Cloud Storage
- **Hosting:** AWS, GCP, or DigitalOcean
- **CI/CD:** GitHub Actions
- **Monitoring:** Sentry, DataDog, or New Relic

---

## Project Structure

### Monorepo Structure

```
taxi/
├── apps/
│   ├── rider-app/              # Rider mobile app
│   ├── driver-app/             # Driver mobile app
│   ├── admin-panel/            # Admin web app
│   └── backend/                # NestJS backend
├── packages/                   # Shared code (optional for monorepo)
│   ├── shared-types/           # Shared TypeScript types
│   └── ui-components/          # Shared UI components
├── docs/                       # Documentation
├── docker-compose.yml          # Local development setup
├── .gitignore
├── package.json                # Root package.json (if using monorepo)
└── README.md
```

### Alternative: Separate Repositories
- `ridelink-rider-app`
- `ridelink-driver-app`
- `ridelink-admin-panel`
- `ridelink-backend`

For MVP, we'll use a **monorepo** with separate folders.

---

## Backend Architecture (NestJS)

### Module Structure

```
backend/
├── src/
│   ├── main.ts                      # Application entry point
│   ├── app.module.ts                # Root module
│   │
│   ├── common/                      # Shared utilities
│   │   ├── decorators/
│   │   ├── filters/                 # Exception filters
│   │   ├── guards/                  # Auth guards, role guards
│   │   ├── interceptors/
│   │   ├── pipes/                   # Validation pipes
│   │   └── types/
│   │
│   ├── config/                      # Configuration
│   │   ├── database.config.ts
│   │   ├── jwt.config.ts
│   │   └── app.config.ts
│   │
│   ├── prisma/                      # Prisma service
│   │   ├── prisma.service.ts
│   │   └── schema.prisma
│   │
│   ├── modules/
│   │   ├── auth/                    # Authentication module
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.module.ts
│   │   │   ├── dto/
│   │   │   ├── strategies/          # JWT, local strategies
│   │   │   └── guards/
│   │   │
│   │   ├── users/                   # Users module
│   │   │   ├── users.controller.ts
│   │   │   ├── users.service.ts
│   │   │   ├── users.module.ts
│   │   │   ├── dto/
│   │   │   └── entities/
│   │   │
│   │   ├── drivers/                 # Drivers module
│   │   │   ├── drivers.controller.ts
│   │   │   ├── drivers.service.ts
│   │   │   ├── drivers.module.ts
│   │   │   ├── dto/
│   │   │   └── entities/
│   │   │
│   │   ├── rides/                   # Rides module
│   │   │   ├── rides.controller.ts
│   │   │   ├── rides.service.ts
│   │   │   ├── rides.module.ts
│   │   │   ├── rides.gateway.ts     # WebSocket gateway
│   │   │   ├── dto/
│   │   │   └── entities/
│   │   │
│   │   ├── matching/                # Driver matching module
│   │   │   ├── matching.service.ts
│   │   │   └── matching.module.ts
│   │   │
│   │   ├── pricing/                 # Pricing module
│   │   │   ├── pricing.controller.ts
│   │   │   ├── pricing.service.ts
│   │   │   ├── pricing.module.ts
│   │   │   └── dto/
│   │   │
│   │   ├── payments/                # Payments module
│   │   │   ├── payments.controller.ts
│   │   │   ├── payments.service.ts
│   │   │   ├── payments.module.ts
│   │   │   └── dto/
│   │   │
│   │   ├── ratings/                 # Ratings module
│   │   │   ├── ratings.controller.ts
│   │   │   ├── ratings.service.ts
│   │   │   ├── ratings.module.ts
│   │   │   └── dto/
│   │   │
│   │   ├── notifications/           # Notifications module
│   │   │   ├── notifications.service.ts
│   │   │   └── notifications.module.ts
│   │   │
│   │   └── admin/                   # Admin module
│   │       ├── admin.controller.ts
│   │       ├── admin.service.ts
│   │       ├── admin.module.ts
│   │       └── dto/
│   │
│   └── uploads/                     # File uploads directory (gitignored)
│
├── prisma/
│   ├── schema.prisma                # Database schema
│   ├── seed.ts                      # Seed data
│   └── migrations/                  # Migration files
│
├── test/                            # E2E tests
├── .env.example
├── .env
├── nest-cli.json
├── tsconfig.json
└── package.json
```

---

## Mobile App Architecture (React Native)

### Rider & Driver App Structure (Similar)

```
rider-app/  (or driver-app/)
├── App.tsx                          # App entry point
├── app.json                         # Expo config
├── eas.json                         # EAS Build config
│
├── src/
│   ├── navigation/                  # Navigation setup
│   │   ├── RootNavigator.tsx
│   │   ├── AuthNavigator.tsx
│   │   └── MainNavigator.tsx
│   │
│   ├── screens/                     # Screen components
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── SignupScreen.tsx
│   │   │   └── OTPScreen.tsx
│   │   ├── home/
│   │   │   ├── HomeScreen.tsx       # Map screen
│   │   │   └── RideRequestScreen.tsx
│   │   ├── ride/
│   │   │   ├── RideTrackingScreen.tsx
│   │   │   ├── RideDetailsScreen.tsx
│   │   │   └── RideHistoryScreen.tsx
│   │   ├── profile/
│   │   │   ├── ProfileScreen.tsx
│   │   │   └── SettingsScreen.tsx
│   │   └── onboarding/
│   │       └── OnboardingScreen.tsx
│   │
│   ├── components/                  # Reusable components
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   └── Loading.tsx
│   │   ├── map/
│   │   │   ├── MapView.tsx
│   │   │   ├── DriverMarker.tsx
│   │   │   └── RoutePolyline.tsx
│   │   └── ride/
│   │       ├── RideTypeSelector.tsx
│   │       ├── DriverCard.tsx
│   │       └── PriceEstimate.tsx
│   │
│   ├── features/                    # Feature-based modules
│   │   ├── auth/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   ├── ride/
│   │   │   ├── hooks/
│   │   │   ├── services/
│   │   │   └── types/
│   │   └── location/
│   │       ├── hooks/
│   │       ├── services/
│   │       └── types/
│   │
│   ├── services/                    # API services
│   │   ├── api.ts                   # Axios instance
│   │   ├── auth.service.ts
│   │   ├── ride.service.ts
│   │   ├── location.service.ts
│   │   └── websocket.service.ts     # Socket.IO client
│   │
│   ├── stores/                      # State management (Zustand)
│   │   ├── authStore.ts
│   │   ├── rideStore.ts
│   │   ├── locationStore.ts
│   │   └── driverStore.ts
│   │
│   ├── hooks/                       # Custom hooks
│   │   ├── useAuth.ts
│   │   ├── useLocation.ts
│   │   ├── useRide.ts
│   │   └── useWebSocket.ts
│   │
│   ├── types/                       # TypeScript types
│   │   ├── api.types.ts
│   │   ├── ride.types.ts
│   │   ├── user.types.ts
│   │   └── driver.types.ts
│   │
│   ├── utils/                       # Utility functions
│   │   ├── location.utils.ts
│   │   ├── price.utils.ts
│   │   ├── date.utils.ts
│   │   └── validation.utils.ts
│   │
│   ├── constants/                   # Constants
│   │   ├── colors.ts
│   │   ├── config.ts
│   │   └── api.ts
│   │
│   └── assets/                      # Static assets
│       ├── images/
│       ├── icons/
│       └── fonts/
│
├── .env.example
├── .env
├── tsconfig.json
└── package.json
```

---

## Admin Panel Architecture (Next.js)

```
admin-panel/
├── src/
│   ├── app/                         # App router
│   │   ├── layout.tsx
│   │   ├── page.tsx                 # Dashboard
│   │   ├── login/
│   │   ├── users/
│   │   ├── drivers/
│   │   ├── rides/
│   │   ├── pricing/
│   │   └── analytics/
│   │
│   ├── components/                  # React components
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── Footer.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsCard.tsx
│   │   │   ├── RecentRides.tsx
│   │   │   └── ActiveDriversMap.tsx
│   │   ├── ui/                      # shadcn/ui components
│   │   └── forms/
│   │
│   ├── lib/                         # Utilities
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   └── utils.ts
│   │
│   ├── types/
│   └── styles/
│       └── globals.css
│
├── public/
├── .env.local
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Data Flow Patterns

### 1. Ride Request Flow

```
Rider App                Backend              Driver App
    │                       │                      │
    │  POST /rides/request  │                      │
    ├──────────────────────►│                      │
    │                       │                      │
    │                       │  Find nearest driver │
    │                       │  (Matching Service)  │
    │                       │                      │
    │                       │  WS: ride:request    │
    │                       ├─────────────────────►│
    │                       │                      │
    │                       │  WS: ride:accept     │
    │                       │◄─────────────────────┤
    │                       │                      │
    │  WS: driver:assigned  │                      │
    │◄──────────────────────┤                      │
    │                       │                      │
```

### 2. Real-time Location Updates

```
Driver App               Backend              Rider App
    │                       │                      │
    │  WS: location:update  │                      │
    ├──────────────────────►│                      │
    │   (every 5 seconds)   │                      │
    │                       │  Store in DB/Cache   │
    │                       │                      │
    │                       │  WS: driver:location │
    │                       ├─────────────────────►│
    │                       │  (if ride active)    │
    │                       │                      │
```

### 3. Authentication Flow

```
Client                  Backend
  │                       │
  │  POST /auth/login     │
  ├──────────────────────►│
  │  { phone }            │
  │                       │  Generate OTP
  │                       │  Store OTP (expires 5min)
  │                       │  Send SMS (mocked in MVP)
  │                       │
  │  { otpSent: true }    │
  │◄──────────────────────┤
  │                       │
  │  POST /auth/verify    │
  ├──────────────────────►│
  │  { phone, otp }       │
  │                       │  Verify OTP
  │                       │  Generate JWT
  │                       │
  │  { accessToken }      │
  │◄──────────────────────┤
  │                       │
```

---

## Security Architecture

### Authentication
- JWT tokens with 7-day expiration
- Refresh token (optional for MVP)
- OTP verification (mocked in MVP, real SMS in production)
- Role-based access control (rider, driver, admin)

### Authorization
- JWT guard for protected routes
- Role guard for admin-only routes
- Ownership validation (user can only access their data)

### Data Protection
- Environment variables for secrets
- Password hashing (if email/password added)
- Input validation on all endpoints
- Rate limiting (future)

---

## Performance Optimization

### Mobile Apps
- Code splitting with dynamic imports
- Image optimization (WebP, compression)
- Lazy loading for screens
- Memoization for expensive calculations
- Debounce for search inputs
- Location update throttling

### Backend
- Database indexing on foreign keys
- Eager loading for related data
- Caching for pricing rules (future: Redis)
- Connection pooling
- Pagination for list endpoints

### Real-time
- Room-based socket events (per ride)
- Disconnect handling
- Reconnection logic
- Event throttling for high-frequency updates

---

## Error Handling Strategy

### Backend
- Global exception filter
- HTTP exception handling
- Database error mapping
- Validation errors (class-validator)
- Logging with Winston

### Mobile Apps
- Try-catch for async operations
- Error boundaries for React components
- Toast notifications for user-facing errors
- Retry logic for failed requests
- Offline detection

---

## Testing Strategy

### Backend
- Unit tests (Jest) for services
- Integration tests for API endpoints
- E2E tests for critical flows
- WebSocket event testing

### Mobile Apps
- Unit tests for utility functions
- Component tests (React Native Testing Library)
- Integration tests for screens
- E2E tests (Detox - future)

### Manual Testing
- Device testing (iOS, Android)
- Different screen sizes
- Network conditions (slow, offline)
- Location accuracy testing

---

## Deployment Strategy (MVP)

### Development
- Local PostgreSQL
- Local file storage
- Environment: development

### Staging (Future)
- Cloud PostgreSQL (Supabase, Railway, or RDS)
- S3 for file storage
- Environment: staging

### Production (Future)
- Managed PostgreSQL with backups
- CDN for static assets
- Redis for caching
- Load balancer
- Auto-scaling
- Monitoring and alerts
- Environment: production

---

## MVP Technical Decisions

### What We Include
✅ Mock OTP (console log, not real SMS)
✅ Mock payment (simulated success/failure)
✅ Local database (PostgreSQL)
✅ WebSocket for real-time
✅ Basic error handling
✅ Single city/region support
✅ Hardcoded pricing rules

### What We Defer
❌ Real SMS provider (Twilio, AWS SNS)
❌ Real payment provider (Stripe)
❌ Redis caching
❌ CDN and S3
❌ Advanced analytics
❌ Multi-language support
❌ In-app chat/calling
❌ Advanced monitoring

---

This architecture provides a solid foundation for building a scalable ride-hailing platform while keeping MVP scope manageable.
