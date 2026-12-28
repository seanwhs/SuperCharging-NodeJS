export interface Flight {
  id: string;
  flightNumber: string;
  from: string;
  to: string;
  capacity: number;
  priceCents: number;
  departureOffsetMinutes: number;
}

export type SeatClass = 'economy' | 'business';

export interface Booking {
  id: string;
  bookingRef: string;
  flightId: string;
  passengerName: string;
  seats: number;
  seatClass: SeatClass;
  totalPriceCents: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export const SEAT_CLASS_MULTIPLIER: Record<SeatClass, number> = {
  economy: 1,
  business: 2.5,
};

/** Illustrative sample data — invented for this course. */
export const SEED_FLIGHTS: Flight[] = [
  { id: 'f-sl101', flightNumber: 'SL101', from: 'SIN', to: 'KUL', capacity: 186, priceCents: 8900, departureOffsetMinutes: 120 },
  { id: 'f-sl201', flightNumber: 'SL201', from: 'SIN', to: 'BKK', capacity: 178, priceCents: 15600, departureOffsetMinutes: 600 },
  { id: 'f-sl199', flightNumber: 'SL199', from: 'KUL', to: 'BKK', capacity: 106, priceCents: 11400, departureOffsetMinutes: 2000 },
  { id: 'f-sl301', flightNumber: 'SL301', from: 'SIN', to: 'HKG', capacity: 287, priceCents: 24500, departureOffsetMinutes: 1440 },
  { id: 'f-sl501', flightNumber: 'SL501', from: 'SIN', to: 'NRT', capacity: 296, priceCents: 43800, departureOffsetMinutes: 2400 },
  { id: 'f-sl601', flightNumber: 'SL601', from: 'SIN', to: 'SYD', capacity: 325, priceCents: 61800, departureOffsetMinutes: 3600 },
];

export interface BookingInput {
  flightId: string;
  passengerName: string;
  seats: number;
  seatClass: SeatClass;
}

export type SandboxErrorCode = 'VALIDATION' | 'FLIGHT_NOT_FOUND' | 'CAPACITY' | 'NOT_CANCELLABLE';

export interface SandboxError {
  code: SandboxErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export type SandboxResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: SandboxError };

export interface ValidationIssue {
  path: string;
  message: string;
}

/**
 * Boundary validation — the browser twin of app/src/schemas/booking.ts.
 * Same rules: name 2–120 chars, 1–6 seats, economy or business.
 */
export function validateBookingInput(input: BookingInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const name = input.passengerName?.trim() ?? '';
  if (name.length < 2 || name.length > 120) {
    issues.push({ path: 'passengerName', message: 'passenger name must be 2–120 characters' });
  }
  if (!Number.isInteger(input.seats) || input.seats < 1 || input.seats > 6) {
    issues.push({ path: 'seats', message: 'seats must be an integer between 1 and 6' });
  }
  if (input.seatClass !== 'economy' && input.seatClass !== 'business') {
    issues.push({ path: 'seatClass', message: 'seatClass must be economy or business' });
  }
  return issues;
}

export function fareFor(flight: Flight, seats: number, seatClass: SeatClass): number {
  return Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[seatClass]) * seats;
}

export function newBookingRef(): string {
  const hex = Math.floor(Math.random() * 0xffffffff)
    .toString(16)
    .toUpperCase()
    .padStart(8, '0');
  return `AD-${hex}`;
}
