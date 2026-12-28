import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Expand, Maximize2, RotateCcw, Code2, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';

const SANDBOX_URL = `${(import.meta.env.BASE_URL ?? '/').replace(/\/$/, '')}/app/index.html`;

const VIEW_SOURCE_SNIPPET = `// The embedded sandbox implements the same domain rules as the
// AeroDesk API — in the browser, with IndexedDB instead of SQLite.

export async function bookSeats(input: BookingInput): Promise<Booking> {
  const flight = await db.getFlight(input.flightId);
  if (!flight) throw new SandboxError('FLIGHT_NOT_FOUND', 'Flight not found');

  // Validation — mirrors schemas/booking.ts in the reference app.
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) throw new SandboxError('VALIDATION', 'Validation failed');

  // Capacity check — mirrors the transaction in routes/bookings.ts.
  const seatsTaken = await db.confirmedSeats(flight.id);
  if (seatsTaken + parsed.data.seats > flight.capacity) {
    throw new SandboxError('CAPACITY', 'Not enough seats remaining');
  }
  return db.createBooking({ ...parsed.data, totalPriceCents: fare(flight, parsed.data) });
}`;

export function LiveDemo() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOffline, setIsOffline] = useState(!window.navigator.onLine);

  useEffect(() => {
    const updateOnline = () => setIsOffline(!window.navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  const resetSandbox = useCallback(() => {
    const frameWindow = frameRef.current?.contentWindow;
    if (frameWindow) {
      frameWindow.postMessage({ type: 'aerodesk:reset' }, '*');
    } else {
      // No live frame to message (e.g. blocked) — remount it fresh instead.
      setReloadKey((key) => key + 1);
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await wrapper.requestFullscreen();
      }
    } catch {
      // Fullscreen can be denied (permissions, iOS Safari) — non-fatal.
    }
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Live Demo — AeroDesk Sandbox</h1>
        <p className="text-muted-foreground">
          The reference application's booking domain, re-implemented as a fully client-side bundle:
          the same validation rules, the same capacity math, persisted to IndexedDB instead of
          SQLite. Nothing you do here touches a server.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={resetSandbox}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset / Sandbox State
        </Button>
        <Button variant="outline" size="sm" onClick={toggleFullscreen}>
          {isFullscreen ? (
            <>
              <MinimizeIcon /> Exit full screen
            </>
          ) : (
            <>
              <Maximize2 className="h-4 w-4" aria-hidden="true" /> Full screen
            </>
          )}
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Code2 className="h-4 w-4" aria-hidden="true" /> View Source
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>How the sandbox works</DialogTitle>
              <DialogDescription>
                This excerpt mirrors the reference implementation in <code>app/src/routes/bookings.ts</code>. The full path is documented in{' '}
                <Link className="font-medium text-primary underline" to="/read/tutorial-03">
                  Part 03 of the tutorial series
                </Link>
                .
              </DialogDescription>
            </DialogHeader>
            <pre className="overflow-x-auto rounded-md bg-muted p-4 text-xs leading-relaxed">
              <code>{VIEW_SOURCE_SNIPPET}</code>
            </pre>
            <DialogClose asChild>
              <Button size="sm">Close</Button>
            </DialogClose>
          </DialogContent>
        </Dialog>
        <Button asChild variant="ghost" size="sm">
          <Link to="/read/tutorial-03">Open Tutorial Step</Link>
        </Button>
        <a
          href={SANDBOX_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground"
        >
          <Expand className="h-4 w-4" aria-hidden="true" /> Open in new tab
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="secondary" className="gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse-soft" aria-hidden="true" />
          Running in client-side sandbox mode
        </Badge>
        {isOffline && (
          <Badge variant="outline" className="gap-1.5 border-amber-500 text-amber-600">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            Offline — the sandbox keeps working from IndexedDB
          </Badge>
        )}
      </div>

      <div
        ref={wrapperRef}
        className="overflow-hidden rounded-lg border bg-muted/30 [&:fullscreen]:flex [&:fullscreen]:items-center [&:fullscreen]:justify-center [&:fullscreen]:bg-background"
      >
        <iframe
          key={reloadKey}
          ref={frameRef}
          src={SANDBOX_URL}
          title="AeroDesk sandbox console"
          className="h-[640px] w-full bg-white"
          sandbox="allow-scripts allow-same-origin allow-forms"
        />
      </div>

      <p className="text-sm text-muted-foreground">
        The sandbox speaks a tiny message protocol: the Reset button above posts{' '}
        <code className="font-mono text-xs">{'{ type: "aerodesk:reset" }'}</code> into the frame,
        and the sandbox replies <code className="font-mono text-xs">aerodesk:reset-done</code> after
        wiping and re-seeding its IndexedDB store.
      </p>
    </div>
  );
}

function MinimizeIcon() {
  return <Expand className="h-4 w-4" aria-hidden="true" />;
}
