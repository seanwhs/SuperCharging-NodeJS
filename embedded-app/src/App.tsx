import { useCallback, useEffect, useState } from 'react';
import { bookSeats, cancelBooking, getBookings, getFlights, resetDatabase, seedIfEmpty } from './db';
import type { Booking, Flight, SandboxError, SeatClass } from './domain';

function formatPrice(cents: number): string {
  return `S$${(cents / 100).toFixed(2)}`;
}

function formatEta(minutes: number): string {
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}

export default function App() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [log, setLog] = useState<string[]>(['Sandbox ready — pick a flight and book a seat.']);
  const [flightId, setFlightId] = useState('');
  const [passengerName, setPassengerName] = useState('');
  const [seats, setSeats] = useState('1');
  const [seatClass, setSeatClass] = useState<SeatClass>('economy');
  const [errors, setErrors] = useState<string[]>([]);

  const refresh = useCallback(() => {
    void getFlights().then((rows) => {
      setFlights(rows);
      setFlightId((current) => current || rows[0]?.id || '');
    });
    void getBookings().then(setBookings);
  }, []);

  const appendLog = useCallback((line: string) => {
    setLog((current) => [line, ...current].slice(0, 12));
  }, []);

  useEffect(() => {
    void seedIfEmpty().then(refresh);
  }, [refresh]);

  // Parent portal protocol: reset the sandbox when asked, confirm when done.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'aerodesk:reset') {
        appendLog('↺ reset requested by portal — wiping and re-seeding…');
        void resetDatabase().then(() => {
          refresh();
          appendLog('↺ sandbox re-seeded with sample flights');
          window.parent.postMessage({ type: 'aerodesk:reset-done' }, '*');
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [appendLog, refresh]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors([]);
    const result = await bookSeats(
      { flightId, passengerName, seats: Number(seats), seatClass },
      appendLog,
    );
    if (result.ok) {
      appendLog(`✓ booked ${result.value.bookingRef} for ${result.value.passengerName}`);
    } else {
      const error: SandboxError = result.error;
      if (error.code === 'VALIDATION') {
        const issues = (error.details?.issues as Array<{ path: string; message: string }>) ?? [];
        setErrors(issues.map((issue) => `${issue.path}: ${issue.message}`));
      } else {
        setErrors([error.message]);
      }
      appendLog(`✗ ${error.code}: ${error.message}`);
    }
    refresh();
  };

  const cancel = async (booking: Booking) => {
    const result = await cancelBooking(booking.id);
    appendLog(
      result.ok
        ? `✓ cancelled ${result.value.bookingRef} — its seats return to the pool`
        : `✗ ${result.error.message}`,
    );
    refresh();
  };

  const selectedFlight = flights.find((flight) => flight.id === flightId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-teal-800 text-sm font-bold text-amber-300">
              N
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">AeroDesk Sandbox Console</p>
              <p className="text-xs text-slate-500">client-side twin of the AeroDesk API</p>
            </div>
          </div>
          <span className="ml-auto rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
            Running in client-side sandbox mode
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-4 px-4 py-4 lg:grid-cols-[1fr_360px]">
        <section className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Flights (illustrative sample data)
            </h2>
            <ul className="divide-y divide-slate-100">
              {flights.map((flight) => {
                const taken = bookings
                  .filter((booking) => booking.flightId === flight.id && booking.status === 'confirmed')
                  .reduce((sum, booking) => sum + booking.seats, 0);
                const free = flight.capacity - taken;
                const pct = Math.min(100, Math.round((taken / flight.capacity) * 100));
                return (
                  <li key={flight.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <input
                      type="radio"
                      name="flight"
                      aria-label={`Select flight ${flight.flightNumber}`}
                      checked={flightId === flight.id}
                      onChange={() => setFlightId(flight.id)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        {flight.flightNumber}{' '}
                        <span className="font-normal text-slate-500">
                          {flight.from} → {flight.to}
                        </span>
                      </p>
                      <div className="mt-1 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full ${pct > 85 ? 'bg-rose-500' : 'bg-teal-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {taken}/{flight.capacity} seats taken · {free} remaining
                      </p>
                    </div>
                    <p className="text-sm font-medium">{formatPrice(flight.priceCents)}</p>
                    <p className="text-xs text-slate-400">{formatEta(flight.departureOffsetMinutes)}</p>
                  </li>
                );
              })}
            </ul>
          </div>

          <form onSubmit={(event) => void submit(event)} className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Book seats
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-1 block text-slate-600">Passenger name</span>
                <input
                  value={passengerName}
                  onChange={(event) => setPassengerName(event.target.value)}
                  placeholder="e.g. Maya Tan"
                  className="h-9 w-full rounded border border-slate-300 px-3 text-sm"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-600">Seats (1–6)</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={seats}
                  onChange={(event) => setSeats(event.target.value)}
                  className="h-9 w-full rounded border border-slate-300 px-3 text-sm"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-600">Seat class</span>
                <select
                  value={seatClass}
                  onChange={(event) => setSeatClass(event.target.value as SeatClass)}
                  className="h-9 w-full rounded border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="economy">Economy (×1)</option>
                  <option value="business">Business (×2.5)</option>
                </select>
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={!selectedFlight}
                  className="h-9 w-full rounded bg-teal-800 px-4 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  Confirm booking
                </button>
              </div>
            </div>
            {selectedFlight && (
              <p className="mt-3 text-xs text-slate-500">
                Selected {selectedFlight.flightNumber} ({selectedFlight.from} → {selectedFlight.to}),
                base fare {formatPrice(selectedFlight.priceCents)}.
              </p>
            )}
            {errors.length > 0 && (
              <ul className="mt-3 rounded border border-rose-300 bg-rose-50 p-3 text-xs text-rose-800">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            )}
          </form>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              My bookings
            </h2>
            {bookings.length === 0 ? (
              <p className="py-3 text-sm text-slate-500">No bookings yet — the ledger is empty.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {bookings.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <p className="font-mono text-xs text-slate-500">{booking.bookingRef}</p>
                    <p className="text-sm font-medium">{booking.passengerName}</p>
                    <p className="text-xs text-slate-500">
                      {booking.seats} × {booking.seatClass}
                    </p>
                    <p className="text-sm">{formatPrice(booking.totalPriceCents)}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.status === 'confirmed' && (
                      <button
                        onClick={() => void cancel(booking)}
                        className="ml-auto rounded border border-rose-300 px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
                      >
                        Cancel
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-950 p-4 text-slate-100">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Request pipeline log
            </h2>
            <ul className="space-y-1 font-mono text-[11px] leading-5 text-slate-300">
              {log.map((line, i) => (
                <li key={`${i}-${line}`}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-600">
            <p className="font-semibold text-slate-800">What you are looking at</p>
            <p className="mt-1">
              The same layers as the real API: boundary validation, a capacity read, an atomic
              insert, and an auditable log — but the database is IndexedDB in your browser, so you
              can experiment freely. Try booking 6 seats repeatedly on flight SL199 (106 seats) and
              watch the capacity rule fire.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
