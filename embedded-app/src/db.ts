import {
  SEED_FLIGHTS,
  fareFor,
  newBookingRef,
  validateBookingInput,
  type Booking,
  type BookingInput,
  type Flight,
  type SandboxResult,
} from './domain';

const DB_NAME = 'aerodesk-sandbox';
const DB_VERSION = 1;
const FLIGHTS = 'flights';
const BOOKINGS = 'bookings';

export type StepLogger = (line: string) => void;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FLIGHTS)) {
        db.createObjectStore(FLIGHTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(BOOKINGS)) {
        const store = db.createObjectStore(BOOKINGS, { keyPath: 'id' });
        store.createIndex('flightId', 'flightId');
        store.createIndex('createdAt', 'createdAt');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

async function withStores<T>(
  mode: IDBTransactionMode,
  run: (flights: IDBObjectStore, bookings: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction([FLIGHTS, BOOKINGS], mode);
      const request = run(tx.objectStore(FLIGHTS), tx.objectStore(BOOKINGS));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
  } finally {
    db.close();
  }
}

export async function seedIfEmpty(): Promise<void> {
  const existing = await withStores<unknown[]>('readonly', (flights) => flights.getAll());
  if (existing.length > 0) return;
  await withStores('readwrite', (flights) => {
    for (const flight of SEED_FLIGHTS) {
      flights.put(flight);
    }
    return flights.get(SEED_FLIGHTS[0].id);
  });
}

export async function resetDatabase(): Promise<void> {
  await withStores('readwrite', (flights, bookings) => {
    bookings.clear();
    flights.clear();
    for (const flight of SEED_FLIGHTS) {
      flights.put(flight);
    }
    return flights.get(SEED_FLIGHTS[0].id);
  });
}

export async function getFlights(): Promise<Flight[]> {
  const flights = await withStores<Flight[]>('readonly', (flights) => flights.getAll());
  return flights.sort((a, b) => a.departureOffsetMinutes - b.departureOffsetMinutes);
}

export async function getBookings(): Promise<Booking[]> {
  const bookings = await withStores<Booking[]>('readonly', (_flights, bookings) => bookings.getAll());
  return bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function confirmedSeats(flightId: string, tx?: IDBTransaction): Promise<number> {
  const read = async (): Promise<Booking[]> => {
    const db = tx ? undefined : await openDatabase();
    try {
      const store = (tx ?? db!.transaction(BOOKINGS, 'readonly')).objectStore(BOOKINGS);
      const all = await new Promise<Booking[]>((resolve, reject) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result as Booking[]);
        request.onerror = () => reject(request.error);
      });
      return all.filter((booking) => booking.flightId === flightId && booking.status === 'confirmed');
    } finally {
      if (db) db.close();
    }
  };
  const relevant = await read();
  return relevant.reduce((sum, booking) => sum + booking.seats, 0);
}

/**
 * The booking pipeline — the client-side twin of routes/bookings.ts:
 * validate at the boundary, read current load, check capacity, insert.
 * Each step reports to the activity log so learners can watch it happen.
 */
export async function bookSeats(
  input: BookingInput,
  onStep: StepLogger = () => undefined,
): Promise<SandboxResult<Booking>> {
  onStep('validate → checking request payload…');
  const issues = validateBookingInput(input);
  if (issues.length > 0) {
    onStep(`validate → rejected (${issues.length} issue${issues.length === 1 ? '' : 's'})`);
    return {
      ok: false,
      error: { code: 'VALIDATION', message: 'Validation failed', details: { issues } },
    };
  }
  onStep('validate → payload OK');

  const db = await openDatabase();
  try {
    const booking = await new Promise<SandboxResult<Booking>>((resolve, reject) => {
      const tx = db.transaction([FLIGHTS, BOOKINGS], 'readwrite');
      const flights = tx.objectStore(FLIGHTS);
      const bookings = tx.objectStore(BOOKINGS);

      tx.onerror = () => reject(tx.error ?? new Error('Transaction failed'));

      const flightRequest = flights.get(input.flightId);
      flightRequest.onsuccess = () => {
        const flight = flightRequest.result as Flight | undefined;
        if (!flight) {
          onStep('capacity → flight lookup failed');
          resolve({ ok: false, error: { code: 'FLIGHT_NOT_FOUND', message: 'Flight not found' } });
          return;
        }
        const loadRequest = bookings.index('flightId').getAll(flight.id);
        loadRequest.onsuccess = () => {
          const taken = (loadRequest.result as Booking[])
            .filter((booking) => booking.status === 'confirmed')
            .reduce((sum, booking) => sum + booking.seats, 0);
          onStep(`capacity → ${taken}/${flight.capacity} seats taken on ${flight.flightNumber}`);
          if (taken + input.seats > flight.capacity) {
            resolve({
              ok: false,
              error: {
                code: 'CAPACITY',
                message: `Not enough seats on ${flight.flightNumber}: ${Math.max(0, flight.capacity - taken)} remaining`,
                details: { capacity: flight.capacity, seatsTaken: taken, requested: input.seats },
              },
            });
            return;
          }
          const booking: Booking = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
            bookingRef: newBookingRef(),
            flightId: flight.id,
            passengerName: input.passengerName.trim(),
            seats: input.seats,
            seatClass: input.seatClass,
            totalPriceCents: fareFor(flight, input.seats, input.seatClass),
            status: 'confirmed',
            createdAt: new Date().toISOString(),
          };
          const putRequest = bookings.put(booking);
          putRequest.onsuccess = () => {
            onStep(`commit → booking ${booking.bookingRef} written (total ${booking.totalPriceCents} cents)`);
            resolve({ ok: true, value: booking });
          };
        };
      };
    });
    return booking;
  } finally {
    db.close();
  }
}

export async function cancelBooking(id: string): Promise<SandboxResult<Booking>> {
  const db = await openDatabase();
  try {
    return await new Promise<SandboxResult<Booking>>((resolve, reject) => {
      const tx = db.transaction(BOOKINGS, 'readwrite');
      const store = tx.objectStore(BOOKINGS);
      const request = store.get(id);
      request.onsuccess = () => {
        const booking = request.result as Booking | undefined;
        if (!booking) {
          resolve({ ok: false, error: { code: 'NOT_CANCELLABLE', message: 'Booking not found' } });
          return;
        }
        if (booking.status !== 'confirmed') {
          resolve({
            ok: false,
            error: { code: 'NOT_CANCELLABLE', message: 'Only confirmed bookings can be cancelled' },
          });
          return;
        }
        booking.status = 'cancelled';
        const put = store.put(booking);
        put.onsuccess = () => resolve({ ok: true, value: booking });
      };
      tx.onerror = () => reject(tx.error ?? new Error('Cancel failed'));
    });
  } finally {
    db.close();
  }
}

export { confirmedSeats };
