# Ride-Hailing Platform - Product Specification

## Product Overview

An original ride-hailing marketplace platform enabling riders to request rides and drivers to accept and fulfill them, with administrative oversight.

**Product Name:** RideLink (working title)

---

## Core User Roles

### 1. Rider
Person requesting transportation from point A to point B

### 2. Driver  
Person providing transportation service with their vehicle

### 3. Admin
Platform operator managing users, drivers, rides, and business rules

---

## Feature Breakdown

### Rider App Features

#### Authentication & Profile
- Phone or email-based signup/login
- OTP verification
- User profile (name, photo, phone, email)
- Payment methods management
- Ride history

#### Ride Booking
- Current location detection (GPS)
- Search pickup location
- Search destination location
- View route on map
- Select ride type: Economy, Comfort, XL
- View estimated price
- View estimated arrival time (ETA)
- Request ride button

#### During Ride
- Driver matching screen with loading state
- Driver assigned screen (name, photo, vehicle, rating)
- Real-time driver location tracking on map
- Live trip status updates
- Cancel ride option
- Chat/call driver (placeholder)
- Safety button with emergency contact

#### Post-Ride
- Automatic payment processing
- Rate driver (1-5 stars)
- Leave review/feedback
- View receipt
- Ride history with details

#### Ride Statuses
- `requested` - Rider requested, searching for driver
- `accepted` - Driver accepted the ride
- `driver_arriving` - Driver en route to pickup
- `arrived` - Driver at pickup location
- `in_progress` - Trip started, en route to destination
- `completed` - Trip finished successfully
- `cancelled` - Ride cancelled by rider or driver

---

### Driver App Features

#### Authentication & Onboarding
- Phone/email signup with OTP
- Driver profile creation
- Vehicle information
- Document upload (license, insurance, registration, vehicle photos)
- Background check placeholder
- Admin approval required

#### Availability Management
- Online/Offline toggle
- Current location tracking when online
- Availability status indicator

#### Ride Management
- Receive ride requests with notification
- View ride details (pickup, destination, estimated fare)
- Accept or reject request (15-second timeout)
- Navigate to pickup location
- Notify arrival at pickup
- Start trip
- Navigate to destination
- Complete trip

#### Earnings & History
- Daily/weekly earnings summary
- Trip history with details
- Rating from riders
- Performance metrics

#### Driver Statuses
- `offline` - Not accepting rides
- `online` - Available for rides
- `busy` - Currently on a trip
- `pending_approval` - Documents under review

---

### Admin Panel Features

#### Dashboard
- Total rides (today, week, month)
- Active trips count
- Total revenue
- Active drivers count
- Cancelled rides count
- Real-time metrics

#### User Management
- View all users
- Search/filter users
- View user details
- View user ride history
- Ban/suspend users

#### Driver Management
- View all drivers
- Approve/reject driver applications
- Review documents
- View driver details
- View driver trip history
- Suspend/deactivate drivers
- Manage driver ratings

#### Ride Management
- View all rides
- Filter by status, date, driver, rider
- View ride details
- View active trips on map (real-time)
- Manual cancellation (support cases)

#### Pricing Management
- Manage ride categories (Economy, Comfort, XL)
- Set base fare
- Set per-km rate
- Set per-minute rate
- Set surge pricing rules
- Minimum fare

#### Analytics
- Revenue charts
- Ride volume trends
- Driver performance
- Cancellation rate
- Average rating
- Peak hours analysis

---

## Ride Types

### Economy
- Standard sedan
- 4 passengers max
- Most affordable option
- Base fare multiplier: 1.0x

### Comfort
- Premium sedan or larger comfortable vehicle
- 4 passengers max
- Higher comfort level
- Base fare multiplier: 1.3x

### XL
- SUV or van
- 6 passengers max
- Extra space for luggage
- Base fare multiplier: 1.6x

---

## Pricing Model

### Fare Calculation
```
Total Fare = Base Fare + (Distance × Per-KM Rate) + (Duration × Per-Minute Rate) + Surge Multiplier + Booking Fee
```

### Components
- **Base Fare**: Starting price for the ride type
- **Per-KM Rate**: Cost per kilometer traveled
- **Per-Minute Rate**: Cost per minute of trip duration
- **Surge Multiplier**: Dynamic pricing during high demand (1.0x - 3.0x)
- **Booking Fee**: Platform fee per ride
- **Minimum Fare**: Lowest possible fare

### Example (Economy)
- Base Fare: $2.00
- Per-KM Rate: $1.00
- Per-Minute Rate: $0.20
- Booking Fee: $0.50
- Minimum Fare: $5.00

For a 5km, 10-minute ride:
```
$2.00 + (5 × $1.00) + (10 × $0.20) + $0.50 = $9.50
```

---

## Driver Matching Logic

### MVP Matching Algorithm

1. **Find Available Drivers**
   - Status: `online`
   - Within search radius (e.g., 5km from pickup)
   - Not currently on a trip

2. **Sort by Distance**
   - Calculate straight-line distance to pickup
   - Sort ascending (nearest first)

3. **Sequential Request**
   - Send request to nearest driver
   - Wait 15 seconds for response
   - If accepted → assign driver
   - If rejected or timeout → try next driver
   - If all reject → expand radius and retry
   - If no drivers available → notify rider

4. **Future Enhancements**
   - Driver rating consideration
   - Acceptance rate
   - Direction of travel
   - Predicted route optimization

---

## Safety Features

### Rider Safety
- Share trip status with emergency contact
- In-app emergency button
- Ride tracking shared via link
- Driver verification (photo, license plate)
- Two-way rating system

### Driver Safety
- Rider verification
- In-app emergency button
- Trip recording
- Support contact

---

## Payment Flow

### MVP Payment (Mock Mode)
1. Rider adds payment method (card details stored as mock)
2. After ride completion, automatic charge simulation
3. Payment status: `pending` → `completed` or `failed`
4. Receipt generation

### Production Payment (Stripe)
1. Rider adds payment method via Stripe
2. Payment method tokenized and stored
3. After ride, charge via Stripe API
4. Webhook handling for payment events
5. Refund support for cancelled rides

---

## Notification Strategy

### Push Notifications

**Rider:**
- Driver accepted your ride
- Driver is arriving (2 min away)
- Driver has arrived
- Trip started
- Trip completed
- Payment receipt

**Driver:**
- New ride request (with sound)
- Rider cancelled
- Payment received
- Daily earnings summary

**Admin:**
- New driver application
- High cancellation rate alert
- System alerts

---

## Real-time Requirements

### WebSocket Events

**Rider → Server:**
- `ride:request` - Request a new ride
- `ride:cancel` - Cancel ride
- `location:update` - Update rider location

**Driver → Server:**
- `driver:online` - Set status to online
- `driver:offline` - Set status to offline
- `ride:accept` - Accept ride request
- `ride:reject` - Reject ride request
- `ride:arrived` - Arrived at pickup
- `ride:start` - Start trip
- `ride:complete` - Complete trip
- `location:update` - Update driver location (every 5s)

**Server → Rider:**
- `driver:assigned` - Driver accepted ride
- `driver:location` - Driver location update
- `ride:status` - Ride status changed
- `ride:cancelled` - Driver cancelled

**Server → Driver:**
- `ride:request` - New ride request
- `ride:cancelled` - Rider cancelled

**Server → Admin:**
- `ride:created` - New ride in system
- `ride:updated` - Ride status changed

---

## Error States & Edge Cases

### Rider App
- No internet connection
- Location permission denied
- GPS unavailable
- No drivers available
- Payment failed
- Driver cancelled
- App in background during ride

### Driver App
- No internet connection
- Location permission denied
- GPS unavailable
- Phone call during ride request
- App crash during trip
- Low battery warning

### Backend
- Database connection lost
- Payment gateway timeout
- Invalid location data
- Concurrent ride requests
- Driver accepts multiple rides (race condition)

---

## Design Principles

### Visual Design
- Clean, minimal interface
- Map-first design
- High contrast for readability
- Large touch targets (min 44px)
- Bottom sheets for actions
- Smooth animations
- Loading skeletons

### Color Palette (Original)
- Primary: Modern teal/blue
- Secondary: Warm accent
- Background: Light neutrals
- Text: Dark gray, not pure black
- Success: Green
- Warning: Amber
- Error: Red
- Neutral: Gray scale

### Typography
- Sans-serif system fonts
- Clear hierarchy
- Readable sizes (min 14px body)

### Iconography
- Simple, recognizable icons
- Consistent stroke width
- Original icon set (not copied from Bolt/Uber)

---

## Performance Requirements

### Mobile Apps
- App launch: < 3 seconds
- Map load: < 2 seconds
- Location update latency: < 500ms
- Ride request response: < 1 second
- Real-time updates: < 500ms
- Offline capability for viewing history

### Backend
- API response time: < 200ms (p95)
- WebSocket message latency: < 100ms
- Database query time: < 50ms (p95)
- Support 1000+ concurrent connections

---

## Security Considerations

### Authentication
- JWT tokens with expiration
- Refresh token rotation
- OTP expires in 5 minutes
- Rate limiting on auth endpoints

### Data Protection
- Encrypt sensitive data at rest
- HTTPS only
- Input validation and sanitization
- SQL injection prevention (Prisma)
- XSS prevention

### Privacy
- Location data retention policy
- GDPR compliance considerations
- User data export
- Account deletion

---

## MVP Scope vs Future Features

### MVP (Phase 1)
✅ Basic ride booking flow
✅ Driver acceptance flow
✅ Real-time tracking
✅ Mock payments
✅ Basic admin panel
✅ Single city support
✅ Mock data for testing

### Future Enhancements
🔮 Scheduled rides
🔮 Ride sharing (pool)
🔮 Multiple stops
🔮 In-app chat
🔮 In-app calling
🔮 Promo codes and referrals
🔮 Driver heat maps
🔮 Advanced analytics
🔮 Multi-language support
🔮 Accessibility features
🔮 Real payment integration
🔮 Multi-city support

---

## Success Metrics

### Key Performance Indicators (KPIs)

**Rider Metrics:**
- Successful ride completion rate
- Average wait time for driver match
- Average ETA accuracy
- User retention (D1, D7, D30)
- Average rating given to drivers

**Driver Metrics:**
- Driver online hours
- Acceptance rate
- Cancellation rate
- Average trips per hour
- Average earnings per hour
- Average rating from riders

**Platform Metrics:**
- Total rides per day
- Active riders
- Active drivers
- Revenue
- Platform take rate
- Customer support tickets

---

This specification serves as the foundation for implementation. All features will be built incrementally following the milestone roadmap.
