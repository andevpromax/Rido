import { PrismaClient, RideType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create Admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.admin.upsert({
    where: { email: 'admin@ridelink.com' },
    update: {},
    create: {
      email: 'admin@ridelink.com',
      password: adminPassword,
      name: 'Admin User',
      isSuperAdmin: true,
    },
  });
  console.log('✅ Created admin:', admin.email);

  // Create Pricing Rules
  const economyPricing = await prisma.pricingRule.upsert({
    where: { id: 'economy-base-rate' },
    update: {},
    create: {
      id: 'economy-base-rate',
      name: 'Economy Base Rate',
      rideType: RideType.ECONOMY,
      baseFare: 2.5,
      perKmRate: 1.0,
      perMinuteRate: 0.2,
      bookingFee: 1.5,
      minimumFare: 5.0,
      surgeMultiplier: 1.0,
      isActive: true,
    },
  });

  const comfortPricing = await prisma.pricingRule.upsert({
    where: { id: 'comfort-base-rate' },
    update: {},
    create: {
      id: 'comfort-base-rate',
      name: 'Comfort Base Rate',
      rideType: RideType.COMFORT,
      baseFare: 3.5,
      perKmRate: 1.5,
      perMinuteRate: 0.3,
      bookingFee: 2.0,
      minimumFare: 7.0,
      surgeMultiplier: 1.0,
      isActive: true,
    },
  });

  const xlPricing = await prisma.pricingRule.upsert({
    where: { id: 'xl-base-rate' },
    update: {},
    create: {
      id: 'xl-base-rate',
      name: 'XL Base Rate',
      rideType: RideType.XL,
      baseFare: 4.5,
      perKmRate: 2.0,
      perMinuteRate: 0.4,
      bookingFee: 2.5,
      minimumFare: 10.0,
      surgeMultiplier: 1.0,
      isActive: true,
    },
  });
  console.log('✅ Created pricing rules');

  // Create Test Rider
  const testRider = await prisma.user.upsert({
    where: { phone: '+1234567890' },
    update: {},
    create: {
      phone: '+1234567890',
      email: 'rider@test.com',
      name: 'John Rider',
      role: 'RIDER',
      phoneVerified: true,
      isActive: true,
    },
  });
  console.log('✅ Created test rider:', testRider.phone);

  // Create Test Drivers
  const driver1 = await prisma.driver.upsert({
    where: { phone: '+0987654321' },
    update: {},
    create: {
      phone: '+0987654321',
      email: 'driver1@test.com',
      name: 'Jane Driver',
      status: 'OFFLINE',
      phoneVerified: true,
      documentsVerified: true,
      isActive: true,
      currentLat: 40.7128,
      currentLng: -74.006,
      averageRating: 4.8,
      totalRides: 0,
      totalEarnings: 0,
    },
  });

  const vehicle1 = await prisma.vehicle.upsert({
    where: { driverId: driver1.id },
    update: {},
    create: {
      driverId: driver1.id,
      make: 'Toyota',
      model: 'Camry',
      year: 2020,
      color: 'Black',
      licensePlate: 'ABC1234',
      seats: 4,
      rideType: RideType.ECONOMY,
    },
  });

  const driver2 = await prisma.driver.upsert({
    where: { phone: '+1122334455' },
    update: {},
    create: {
      phone: '+1122334455',
      email: 'driver2@test.com',
      name: 'Mike Comfort',
      status: 'OFFLINE',
      phoneVerified: true,
      documentsVerified: true,
      isActive: true,
      currentLat: 40.7580,
      currentLng: -73.9855,
      averageRating: 4.9,
      totalRides: 0,
      totalEarnings: 0,
    },
  });

  const vehicle2 = await prisma.vehicle.upsert({
    where: { driverId: driver2.id },
    update: {},
    create: {
      driverId: driver2.id,
      make: 'Honda',
      model: 'Accord',
      year: 2021,
      color: 'Silver',
      licensePlate: 'XYZ5678',
      seats: 4,
      rideType: RideType.COMFORT,
    },
  });

  const driver3 = await prisma.driver.upsert({
    where: { phone: '+5566778899' },
    update: {},
    create: {
      phone: '+5566778899',
      email: 'driver3@test.com',
      name: 'Sarah XL',
      status: 'OFFLINE',
      phoneVerified: true,
      documentsVerified: true,
      isActive: true,
      currentLat: 40.7489,
      currentLng: -73.9680,
      averageRating: 4.7,
      totalRides: 0,
      totalEarnings: 0,
    },
  });

  const vehicle3 = await prisma.vehicle.upsert({
    where: { driverId: driver3.id },
    update: {},
    create: {
      driverId: driver3.id,
      make: 'Chevrolet',
      model: 'Suburban',
      year: 2022,
      color: 'White',
      licensePlate: 'SUV9999',
      seats: 7,
      rideType: RideType.XL,
    },
  });

  console.log('✅ Created test drivers with vehicles');

  console.log('✨ Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
