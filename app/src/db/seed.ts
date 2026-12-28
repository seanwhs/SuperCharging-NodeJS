import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import type { AeroDeskModels } from '../models/index.js';
import { SEAT_CLASS_MULTIPLIER } from '../models/index.js';
import { logger } from '../lib/logger.js';
import { createSequelize } from './sequelize.js';
import { runMigrations } from './migrate.js';
import { initModels } from '../models/index.js';

export interface SeedOptions {
  adminEmail?: string;
  adminPassword?: string;
}

/**
 * Idempotent sample-data seeder. All airline/airport/airplane names below
 * are ILLUSTRATIVE SAMPLE DATA invented for this course — they are not real
 * operators. Run with `npm run seed` or set SEED_ON_BOOT=true.
 */
export async function seedIfEmpty(
  models: AeroDeskModels,
  options: SeedOptions = {},
): Promise<{ seeded: boolean }> {
  const existingAirlines = await models.Airline.count();
  if (existingAirlines > 0) {
    logger.info('seed skipped: data already present');
    return { seeded: false };
  }

  const adminEmail = options.adminEmail ?? envAdminEmail();
  const adminPassword = options.adminPassword ?? envAdminPassword();

  // -- Airlines -------------------------------------------------------------
  const skyLine = await models.Airline.create({ name: 'SkyLine Airways', code: 'SL', country: 'Singapore' });
  const meridian = await models.Airline.create({ name: 'Meridian Air', code: 'MA', country: 'Hong Kong' });
  const orbitJet = await models.Airline.create({ name: 'OrbitJet', code: 'OJ', country: 'Australia' });

  // -- Airports -------------------------------------------------------------
  const airportRows: Array<{ code: string; name: string; city: string; country: string; timezone: string }> = [
    { code: 'SIN', name: 'Changi Airport', city: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore' },
    { code: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
    { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', timezone: 'Asia/Bangkok' },
    { code: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong', timezone: 'Asia/Hong_Kong' },
    { code: 'TPE', name: 'Taiwan Taoyuan International Airport', city: 'Taipei', country: 'Taiwan', timezone: 'Asia/Taipei' },
    { code: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo' },
    { code: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia', timezone: 'Australia/Sydney' },
    { code: 'PER', name: 'Perth Airport', city: 'Perth', country: 'Australia', timezone: 'Australia/Perth' },
    { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand', timezone: 'Pacific/Auckland' },
  ];
  const airports = new Map<string, Awaited<ReturnType<typeof models.Airport.create>>>();
  for (const row of airportRows) {
    airports.set(row.code, await models.Airport.create(row));
  }
  const apt = (code: string) => airports.get(code)!;

  // -- Airplanes ------------------------------------------------------------
  const airplaneRows: Array<{ modelNumber: string; capacity: number; rangeKm: number }> = [
    { modelNumber: 'A350-900', capacity: 325, rangeKm: 15000 },
    { modelNumber: '787-9', capacity: 296, rangeKm: 14140 },
    { modelNumber: 'A330-900neo', capacity: 287, rangeKm: 13300 },
    { modelNumber: 'A320neo', capacity: 186, rangeKm: 6500 },
    { modelNumber: '737 MAX 8', capacity: 178, rangeKm: 6570 },
    { modelNumber: 'E190-E2', capacity: 106, rangeKm: 5300 },
  ];
  const planes = new Map<string, Awaited<ReturnType<typeof models.Airplane.create>>>();
  for (const row of airplaneRows) {
    planes.set(row.modelNumber, await models.Airplane.create(row));
  }
  const plane = (model: string) => planes.get(model)!;

  // -- Flights --------------------------------------------------------------
  const DAY_MS = 24 * 60 * 60 * 1000;
  const now = new Date();

  interface FlightSpec {
    flightNumber: string;
    airline: typeof skyLine;
    from: string;
    to: string;
    airplaneModel: string;
    dayOffset: number;
    hourUtc: number;
    durationMinutes: number;
    priceCents: number;
  }

  const flightSpecs: FlightSpec[] = [
    { flightNumber: 'SL101', airline: skyLine, from: 'SIN', to: 'KUL', airplaneModel: 'A320neo', dayOffset: 1, hourUtc: 1, durationMinutes: 70, priceCents: 8900 },
    { flightNumber: 'SL102', airline: skyLine, from: 'KUL', to: 'SIN', airplaneModel: 'A320neo', dayOffset: 1, hourUtc: 8, durationMinutes: 70, priceCents: 9400 },
    { flightNumber: 'SL201', airline: skyLine, from: 'SIN', to: 'BKK', airplaneModel: '737 MAX 8', dayOffset: 2, hourUtc: 2, durationMinutes: 145, priceCents: 15600 },
    { flightNumber: 'SL202', airline: skyLine, from: 'BKK', to: 'SIN', airplaneModel: '737 MAX 8', dayOffset: 2, hourUtc: 12, durationMinutes: 140, priceCents: 16200 },
    { flightNumber: 'SL301', airline: skyLine, from: 'SIN', to: 'HKG', airplaneModel: 'A330-900neo', dayOffset: 3, hourUtc: 15, durationMinutes: 235, priceCents: 24500 },
    { flightNumber: 'SL302', airline: skyLine, from: 'HKG', to: 'SIN', airplaneModel: 'A330-900neo', dayOffset: 4, hourUtc: 9, durationMinutes: 240, priceCents: 23800 },
    { flightNumber: 'SL401', airline: skyLine, from: 'SIN', to: 'TPE', airplaneModel: 'A330-900neo', dayOffset: 4, hourUtc: 0, durationMinutes: 270, priceCents: 26400 },
    { flightNumber: 'SL501', airline: skyLine, from: 'SIN', to: 'NRT', airplaneModel: '787-9', dayOffset: 5, hourUtc: 23, durationMinutes: 430, priceCents: 43800 },
    { flightNumber: 'SL601', airline: skyLine, from: 'SIN', to: 'SYD', airplaneModel: 'A350-900', dayOffset: 6, hourUtc: 20, durationMinutes: 480, priceCents: 61800 },
    { flightNumber: 'SL602', airline: skyLine, from: 'SYD', to: 'SIN', airplaneModel: 'A350-900', dayOffset: 7, hourUtc: 11, durationMinutes: 495, priceCents: 60200 },
    { flightNumber: 'SL701', airline: skyLine, from: 'SIN', to: 'PER', airplaneModel: '737 MAX 8', dayOffset: 8, hourUtc: 18, durationMinutes: 310, priceCents: 41200 },
    { flightNumber: 'SL801', airline: skyLine, from: 'SIN', to: 'AKL', airplaneModel: '787-9', dayOffset: 9, hourUtc: 21, durationMinutes: 620, priceCents: 68500 },
    { flightNumber: 'MA201', airline: meridian, from: 'HKG', to: 'TPE', airplaneModel: 'A320neo', dayOffset: 2, hourUtc: 6, durationMinutes: 120, priceCents: 12800 },
    { flightNumber: 'MA202', airline: meridian, from: 'TPE', to: 'HKG', airplaneModel: 'A320neo', dayOffset: 2, hourUtc: 16, durationMinutes: 125, priceCents: 13200 },
    { flightNumber: 'MA301', airline: meridian, from: 'NRT', to: 'SIN', airplaneModel: '787-9', dayOffset: 6, hourUtc: 9, durationMinutes: 445, priceCents: 45900 },
    { flightNumber: 'OJ101', airline: orbitJet, from: 'KUL', to: 'BKK', airplaneModel: 'E190-E2', dayOffset: 3, hourUtc: 4, durationMinutes: 135, priceCents: 11400 },
    { flightNumber: 'OJ102', airline: orbitJet, from: 'PER', to: 'AKL', airplaneModel: 'E190-E2', dayOffset: 5, hourUtc: 13, durationMinutes: 405, priceCents: 37600 },
    { flightNumber: 'OJ103', airline: orbitJet, from: 'SYD', to: 'PER', airplaneModel: '737 MAX 8', dayOffset: 7, hourUtc: 7, durationMinutes: 310, priceCents: 22400 },
  ];

  const flights = new Map<string, Awaited<ReturnType<typeof models.Flight.create>>>();
  for (const spec of flightSpecs) {
    const departureTime = new Date(now.getTime() + spec.dayOffset * DAY_MS);
    departureTime.setUTCHours(spec.hourUtc, 0, 0, 0);
    const arrivalTime = new Date(departureTime.getTime() + spec.durationMinutes * 60 * 1000);
    flights.set(
      spec.flightNumber,
      await models.Flight.create({
        flightNumber: spec.flightNumber,
        airlineId: spec.airline.id,
        departureAirportId: apt(spec.from).id,
        arrivalAirportId: apt(spec.to).id,
        airplaneId: plane(spec.airplaneModel).id,
        departureTime,
        arrivalTime,
        priceCents: spec.priceCents,
      }),
    );
  }

  // -- Users ----------------------------------------------------------------
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const admin = await models.User.create({
    email: adminEmail,
    passwordHash: adminHash,
    firstName: 'Avery',
    lastName: 'Admin',
    role: 'admin',
  });

  const customerHash = await bcrypt.hash('Traveler-Demo-2026', 10);
  const traveler = await models.User.create({
    email: 'traveler@aerodesk.example',
    passwordHash: customerHash,
    firstName: 'Maya',
    lastName: 'Tan',
    role: 'customer',
  });

  // -- Sample bookings (illustrative) ---------------------------------------
  const sampleBookings: Array<{ flightNumber: string; passengerName: string; seats: number; seatClass: 'economy' | 'business'; status: 'confirmed' | 'cancelled' }> = [
    { flightNumber: 'SL101', passengerName: 'Maya Tan', seats: 2, seatClass: 'economy', status: 'confirmed' },
    { flightNumber: 'SL201', passengerName: 'Maya Tan', seats: 1, seatClass: 'business', status: 'confirmed' },
    { flightNumber: 'SL601', passengerName: 'Maya Tan', seats: 1, seatClass: 'economy', status: 'cancelled' },
    { flightNumber: 'SL301', passengerName: 'Wei Ling Chan', seats: 1, seatClass: 'business', status: 'confirmed' },
  ];

  for (const spec of sampleBookings) {
    const flight = flights.get(spec.flightNumber)!;
    const unitPrice = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[spec.seatClass]);
    await models.Booking.create({
      bookingRef: `AD-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
      userId: spec.passengerName === 'Wei Ling Chan' ? admin.id : traveler.id,
      flightId: flight.id,
      passengerName: spec.passengerName,
      seats: spec.seats,
      seatClass: spec.seatClass,
      status: spec.status,
      totalPriceCents: unitPrice * spec.seats,
    });
  }

  logger.info({ airlines: 3, airports: airportRows.length, flights: flightSpecs.length, users: 2, bookings: sampleBookings.length }, 'seed complete');
  return { seeded: true };
}

function envAdminEmail(): string {
  return process.env.SEED_ADMIN_EMAIL ?? 'admin@aerodesk.example';
}

function envAdminPassword(): string {
  return process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe-Admin-2026';
}

// CLI entry point so `npm run seed` works standalone: migrate (if needed),
// seed when empty, close the pool. Also runnable implicitly via SEED_ON_BOOT.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    const sequelize = createSequelize();
    await runMigrations(sequelize);
    const models = initModels(sequelize);
    const result = await seedIfEmpty(models);
    logger.info({ seeded: result.seeded }, 'seed command complete');
    await sequelize.close();
  })().catch((err) => {
    logger.error({ err }, 'seed failed');
    process.exit(1);
  });
}
