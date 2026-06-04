# API Contract - REST Endpoints

Base URL: `http://localhost:3000/api`

---

## Authentication Endpoints

### POST `/auth/register`
Register a new user (rider or driver)

**Request Body:**
```json
{
  "phone": "+1234567890",
  "email": "user@example.com",  // optional
  "name": "John Doe",
  "role": "RIDER" // or "DRIVER"
}
```

**Response:** `201 Created`
```json
{
  "message": "OTP sent to phone",
  "otpSent": true
}
```

---

### POST `/auth/verify-otp`
Verify OTP and get access token

**Request Body:**
```json
{
  "phone": "+1234567890",
  "otp": "123456"
}
```

**Response:** `200 OK`
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "phone": "+1234567890",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "RIDER",
    "photoUrl": null,
    "isActive": true,
    "createdAt": "2026-06-01T10:00:00Z"
  }
}
```

---

### POST `/auth/resend-otp`
Resend OTP code

**Request Body:**
```json
{
  "phone": "+1234567890"
}
```

**Response:** `200 OK`
```json
{
  "message": "OTP resent",
  "otpSent": true
}
```

---

### GET `/auth/me`
Get current authenticated user

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "phone": "+1234567890",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "RIDER",
  "photoUrl": null,
  "isActive": true
}
```

---

## User Endpoints

### GET `/users/profile`
Get user profile (authenticated user)

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "phone": "+1234567890",
  "email": "user@example.com",
  "name": "John Doe",
  "photoUrl": "https://...",
  "createdAt": "2026-06-01T10:00:00Z"
}
```

---

### PATCH `/users/profile`
Update user profile

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Request Body:**
```json
{
  "name": "John Updated",
  "email": "newemail@example.com",
  "photoUrl": "https://..."
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "John Updated",
  "email": "newemail@example.com",
  "photoUrl": "https://..."
}
```

---

## Driver Endpoints

### GET `/drivers/profile`
Get driver profile (authenticated driver)

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "phone": "+1234567890",
  "name": "Jane Driver",
  "photoUrl": "https://...",
  "status": "ONLINE",
  "isOnline": true,
  "currentLat": 40.7128,
  "currentLng": -74.0060,
  "totalRides": 150,
  "totalEarnings": 3500.50,
  "averageRating": 4.8,
  "acceptanceRate": 95.5,
  "vehicle": {
    "id": "uuid",
    "make": "Toyota",
    "model": "Camry",
    "year": 2020,
    "color": "Black",
    "licensePlate": "ABC1234",
    "seats": 4,
    "rideType": "ECONOMY"
  }
}
```

---

### PATCH `/drivers/profile`
Update driver profile

**Request Body:**
```json
{
  "name": "Jane Updated",
  "photoUrl": "https://..."
}
```

**Response:** `200 OK`

---

### PATCH `/drivers/status`
Toggle driver online/offline status

**Request Body:**
```json
{
  "isOnline": true
}
```

**Response:** `200 OK`
```json
{
  "isOnline": true,
  "status": "ONLINE"
}
```

---

### PATCH `/drivers/location`
Update driver location (called periodically when online)

**Request Body:**
```json
{
  "lat": 40.7128,
  "lng": -74.0060
}
```

**Response:** `200 OK`

---

### POST `/drivers/vehicle`
Add or update vehicle information

**Request Body:**
```json
{
  "make": "Toyota",
  "model": "Camry",
  "year": 2020,
  "color": "Black",
  "licensePlate": "ABC1234",
  "seats": 4,
  "rideType": "ECONOMY"
}
```

**Response:** `201 Created`

---

### POST `/drivers/documents`
Upload driver document

**Request:** `multipart/form-data`
```
type: "DRIVERS_LICENSE"
file: [binary]
expiryDate: "2028-12-31" (optional)
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "type": "DRIVERS_LICENSE",
  "status": "PENDING",
  "fileUrl": "https://...",
  "createdAt": "2026-06-01T10:00:00Z"
}
```

---

### GET `/drivers/documents`
Get all driver documents

**Response:** `200 OK`
```json
[
  {
    "id": "uuid",
    "type": "DRIVERS_LICENSE",
    "status": "APPROVED",
    "fileUrl": "https://...",
    "verifiedAt": "2026-06-01T12:00:00Z"
  }
]
```

---

### GET `/drivers/earnings`
Get driver earnings summary

**Query Params:**
- `period`: "today" | "week" | "month"

**Response:** `200 OK`
```json
{
  "totalEarnings": 3500.50,
  "totalRides": 150,
  "averagePerRide": 23.34,
  "period": "month"
}
```

---

## Ride Endpoints

### POST `/rides/estimate`
Get price estimate for a ride

**Request Body:**
```json
{
  "pickupLat": 40.7128,
  "pickupLng": -74.0060,
  "destinationLat": 40.7580,
  "destinationLng": -73.9855,
  "rideType": "ECONOMY"
}
```

**Response:** `200 OK`
```json
{
  "estimatedDistance": 8.5, // km
  "estimatedDuration": 15, // minutes
  "estimatedPrice": 18.50,
  "breakdown": {
    "baseFare": 2.50,
    "distanceFare": 8.50, // 8.5km × $1.00
    "durationFare": 3.00, // 15min × $0.20
    "bookingFee": 1.50,
    "surgeFare": 0,
    "total": 15.50
  },
  "rideType": "ECONOMY"
}
```

---

### POST `/rides/request`
Request a new ride

**Request Body:**
```json
{
  "pickupAddress": "123 Main St, New York, NY",
  "pickupLat": 40.7128,
  "pickupLng": -74.0060,
  "destinationAddress": "456 Park Ave, New York, NY",
  "destinationLat": 40.7580,
  "destinationLng": -73.9855,
  "rideType": "ECONOMY"
}
```

**Response:** `201 Created`
```json
{
  "id": "ride-uuid",
  "status": "REQUESTED",
  "rideType": "ECONOMY",
  "pickupAddress": "123 Main St, New York, NY",
  "destinationAddress": "456 Park Ave, New York, NY",
  "estimatedPrice": 18.50,
  "estimatedDuration": 15,
  "requestedAt": "2026-06-03T14:30:00Z"
}
```

---

### GET `/rides/:id`
Get ride details

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "IN_PROGRESS",
  "rideType": "ECONOMY",
  "pickupAddress": "123 Main St",
  "pickupLat": 40.7128,
  "pickupLng": -74.0060,
  "destinationAddress": "456 Park Ave",
  "destinationLat": 40.7580,
  "destinationLng": -73.9855,
  "driver": {
    "id": "driver-uuid",
    "name": "Jane Driver",
    "photoUrl": "https://...",
    "phone": "+1234567890",
    "averageRating": 4.8,
    "vehicle": {
      "make": "Toyota",
      "model": "Camry",
      "color": "Black",
      "licensePlate": "ABC1234"
    }
  },
  "estimatedPrice": 18.50,
  "finalPrice": null,
  "requestedAt": "2026-06-03T14:30:00Z",
  "acceptedAt": "2026-06-03T14:31:00Z",
  "startedAt": "2026-06-03T14:45:00Z"
}
```

---

### PATCH `/rides/:id/cancel`
Cancel a ride

**Request Body:**
```json
{
  "reason": "RIDER_CANCELLED"
}
```

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "CANCELLED",
  "cancelledAt": "2026-06-03T14:35:00Z"
}
```

---

### GET `/rides/history`
Get ride history for authenticated user

**Query Params:**
- `page`: number (default: 1)
- `limit`: number (default: 20)
- `status`: "COMPLETED" | "CANCELLED" (optional filter)

**Response:** `200 OK`
```json
{
  "rides": [
    {
      "id": "ride-uuid",
      "status": "COMPLETED",
      "rideType": "ECONOMY",
      "pickupAddress": "123 Main St",
      "destinationAddress": "456 Park Ave",
      "finalPrice": 19.25,
      "completedAt": "2026-06-02T15:00:00Z",
      "driver": {
        "name": "Jane Driver",
        "photoUrl": "https://..."
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

---

### POST `/rides/:id/accept`
Driver accepts a ride request

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "ACCEPTED",
  "acceptedAt": "2026-06-03T14:31:00Z"
}
```

---

### POST `/rides/:id/reject`
Driver rejects a ride request

**Response:** `200 OK`
```json
{
  "message": "Ride request rejected"
}
```

---

### POST `/rides/:id/arrived`
Driver arrived at pickup location

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "ARRIVED"
}
```

---

### POST `/rides/:id/start`
Start the trip

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "IN_PROGRESS",
  "startedAt": "2026-06-03T14:45:00Z"
}
```

---

### POST `/rides/:id/complete`
Complete the trip

**Request Body:**
```json
{
  "actualDistance": 9.2, // km
  "actualDuration": 18   // minutes
}
```

**Response:** `200 OK`
```json
{
  "id": "ride-uuid",
  "status": "COMPLETED",
  "completedAt": "2026-06-03T15:03:00Z",
  "finalPrice": 20.75,
  "actualDistance": 9.2,
  "actualDuration": 18
}
```

---

## Rating Endpoints

### POST `/ratings`
Rate a completed ride

**Request Body:**
```json
{
  "rideId": "ride-uuid",
  "rating": 5,
  "comment": "Great driver, smooth ride!"
}
```

**Response:** `201 Created`
```json
{
  "id": "rating-uuid",
  "rideId": "ride-uuid",
  "rating": 5,
  "comment": "Great driver, smooth ride!",
  "createdAt": "2026-06-03T15:05:00Z"
}
```

---

## Payment Endpoints

### GET `/payments/methods`
Get saved payment methods

**Response:** `200 OK`
```json
[
  {
    "id": "pm-uuid",
    "type": "CARD",
    "last4": "4242",
    "brand": "visa",
    "expiryMonth": 12,
    "expiryYear": 2028,
    "isDefault": true
  }
]
```

---

### POST `/payments/methods`
Add a payment method (mock in MVP)

**Request Body:**
```json
{
  "type": "CARD",
  "cardNumber": "4242424242424242",
  "expiryMonth": 12,
  "expiryYear": 2028,
  "cvc": "123"
}
```

**Response:** `201 Created`
```json
{
  "id": "pm-uuid",
  "type": "CARD",
  "last4": "4242",
  "brand": "visa"
}
```

---

### GET `/payments/:rideId`
Get payment details for a ride

**Response:** `200 OK`
```json
{
  "id": "payment-uuid",
  "rideId": "ride-uuid",
  "amount": 20.75,
  "currency": "USD",
  "method": "CARD",
  "status": "COMPLETED",
  "paidAt": "2026-06-03T15:03:00Z"
}
```

---

## Pricing Endpoints

### GET `/pricing/rules`
Get all pricing rules

**Response:** `200 OK`
```json
[
  {
    "id": "rule-uuid",
    "name": "Economy Base Rate",
    "rideType": "ECONOMY",
    "baseFare": 2.50,
    "perKmRate": 1.00,
    "perMinuteRate": 0.20,
    "bookingFee": 1.50,
    "minimumFare": 5.00,
    "surgeMultiplier": 1.0,
    "isActive": true
  }
]
```

---

## Admin Endpoints

### POST `/admin/login`
Admin login

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "securepassword"
}
```

**Response:** `200 OK`
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "admin": {
    "id": "admin-uuid",
    "email": "admin@example.com",
    "name": "Admin User",
    "isSuperAdmin": true
  }
}
```

---

### GET `/admin/dashboard/stats`
Get dashboard statistics

**Response:** `200 OK`
```json
{
  "totalRides": 1250,
  "totalRevenue": 28500.75,
  "activeDrivers": 45,
  "activeRides": 8,
  "cancelledRides": 32,
  "todayRides": 87,
  "todayRevenue": 2140.50
}
```

---

### GET `/admin/users`
Get all users

**Query Params:**
- `page`: number
- `limit`: number
- `search`: string (search by name, phone, email)

**Response:** `200 OK`
```json
{
  "users": [
    {
      "id": "user-uuid",
      "name": "John Doe",
      "phone": "+1234567890",
      "email": "john@example.com",
      "isActive": true,
      "createdAt": "2026-05-01T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 500,
    "pages": 25
  }
}
```

---

### GET `/admin/drivers`
Get all drivers

**Query Params:**
- `page`: number
- `limit`: number
- `status`: "PENDING_APPROVAL" | "ONLINE" | "OFFLINE" | "BUSY"

**Response:** `200 OK`
```json
{
  "drivers": [
    {
      "id": "driver-uuid",
      "name": "Jane Driver",
      "phone": "+1234567890",
      "status": "ONLINE",
      "isOnline": true,
      "totalRides": 150,
      "averageRating": 4.8,
      "createdAt": "2026-04-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "pages": 6
  }
}
```

---

### PATCH `/admin/drivers/:id/approve`
Approve driver application

**Response:** `200 OK`
```json
{
  "id": "driver-uuid",
  "status": "OFFLINE",
  "documentsVerified": true
}
```

---

### PATCH `/admin/drivers/:id/reject`
Reject driver application

**Request Body:**
```json
{
  "reason": "Incomplete documents"
}
```

**Response:** `200 OK`

---

### GET `/admin/rides`
Get all rides

**Query Params:**
- `page`: number
- `limit`: number
- `status`: RideStatus (optional filter)
- `from`: ISO date (optional)
- `to`: ISO date (optional)

**Response:** `200 OK`
```json
{
  "rides": [
    {
      "id": "ride-uuid",
      "status": "COMPLETED",
      "rideType": "ECONOMY",
      "rider": {
        "id": "user-uuid",
        "name": "John Doe"
      },
      "driver": {
        "id": "driver-uuid",
        "name": "Jane Driver"
      },
      "finalPrice": 20.75,
      "completedAt": "2026-06-03T15:03:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### GET `/admin/rides/active`
Get all active rides with real-time locations

**Response:** `200 OK`
```json
{
  "activeRides": [
    {
      "id": "ride-uuid",
      "status": "IN_PROGRESS",
      "rider": {
        "name": "John Doe"
      },
      "driver": {
        "name": "Jane Driver",
        "currentLat": 40.7300,
        "currentLng": -74.0100
      },
      "pickupLat": 40.7128,
      "pickupLng": -74.0060,
      "destinationLat": 40.7580,
      "destinationLng": -73.9855
    }
  ]
}
```

---

### POST `/admin/pricing-rules`
Create or update pricing rule

**Request Body:**
```json
{
  "name": "Economy Base Rate",
  "rideType": "ECONOMY",
  "baseFare": 2.50,
  "perKmRate": 1.00,
  "perMinuteRate": 0.20,
  "bookingFee": 1.50,
  "minimumFare": 5.00
}
```

**Response:** `201 Created`

---

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    "phone must be a valid phone number",
    "name should not be empty"
  ]
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Forbidden resource"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error"
}
```

---

## Authentication

All protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

The token is obtained after successful OTP verification and is valid for 7 days (configurable).
