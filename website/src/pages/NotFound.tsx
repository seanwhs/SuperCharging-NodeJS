import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-xl border border-dashed p-12 text-center">
      <Compass className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-3xl font-bold">404 — off the flight plan</h1>
      <p className="text-muted-foreground">
        This route doesn't match anything in the portal. Air-traffic control suggests returning to
        the terminal.
      </p>
      <Button asChild>
        <Link to="/">Back to the home gate</Link>
      </Button>
    </div>
  );
}
