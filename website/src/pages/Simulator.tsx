import { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Timer, Zap, Hourglass, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// The 3D scene is code-split and loaded only when this route mounts.
const EventLoop3D = lazy(() => import('@/three/EventLoop3D'));

export interface QueueTask {
  id: number;
  kind: 'sync' | 'micro' | 'macro';
  label: string;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Simulator() {
  const [webglAvailable] = useState(hasWebGL);
  const [counter, setCounter] = useState(0);
  const [log, setLog] = useState<string[]>(['Event loop armed — enqueue some tasks.']);
  const [pending, setPending] = useState<QueueTask[]>([]);
  const [processed, setProcessed] = useState<QueueTask[]>([]);

  const enqueue = (kind: QueueTask['kind']) => {
    setCounter((current) => {
      const id = current + 1;
      const task: QueueTask = {
        id,
        kind,
        label:
          kind === 'micro'
            ? `Promise.then #${id}`
            : kind === 'macro'
              ? `setTimeout #${id}`
              : `Sync block #${id}`,
      };
      setPending((currentPending) => [...currentPending, task]);
      setLog((currentLog) => [`→ queued ${task.label}`, ...currentLog].slice(0, 8));
      return id;
    });
  };

  const completeOne = () => {
    setPending((currentPending) => {
      if (currentPending.length === 0) return currentPending;
      // Microtasks always drain before the next macrotask.
      const micro = currentPending.find((task) => task.kind === 'micro');
      const nextTask = micro ?? currentPending[0];
      setProcessed((currentProcessed) => [nextTask, ...currentProcessed].slice(0, 6));
      setLog((currentLog) => [`✓ executed ${nextTask.label}`, ...currentLog].slice(0, 8));
      return currentPending.filter((task) => task.id !== nextTask.id);
    });
  };

  const reset = () => {
    setPending([]);
    setProcessed([]);
    setLog(['Event loop armed — enqueue some tasks.']);
  };

  const microCount = useMemo(() => pending.filter((task) => task.kind === 'micro').length, [pending]);
  const macroCount = useMemo(() => pending.filter((task) => task.kind === 'macro').length, [pending]);

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">The 3D Event-Loop Simulator</h1>
        <p className="text-muted-foreground">
          Node.js runs your JavaScript one piece at a time. Enqueue tasks, watch the loop tick, and
          learn the one rule that matters: <strong>microtasks drain completely before the next
          macrotask runs</strong>. Full treatment in{' '}
          <Link className="font-medium text-primary underline" to="/read/tutorial-01">Part 01</Link>.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="relative h-[520px] w-full bg-gradient-to-b from-slate-900 to-slate-950">
              {webglAvailable ? (
                <ErrorBoundary area="3D scene">
                  <Suspense
                    fallback={
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-300">
                        <Timer className="h-6 w-6 animate-spin" aria-hidden="true" />
                        <p className="text-sm">Loading the 3D scene…</p>
                        <p className="text-xs text-slate-400">
                          If it never appears, the fallback below keeps the lesson going.
                        </p>
                      </div>
                    }
                  >
                    <EventLoop3D pending={pending} processed={processed} />
                  </Suspense>
                </ErrorBoundary>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-slate-300">
                  <Zap className="h-8 w-8" aria-hidden="true" />
                  <p className="font-medium">WebGL is unavailable on this device</p>
                  <p className="max-w-sm text-sm text-slate-400">
                    No problem — the simulator's logic below works identically. The 3D scene is a
                    visualization, never a requirement.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardContent className="space-y-2 p-4">
              <p className="text-sm font-medium">Enqueue a task</p>
              <div className="grid gap-2">
                <Button size="sm" onClick={() => enqueue('micro')}>
                  <Zap className="h-4 w-4" aria-hidden="true" /> Promise.then (microtask)
                </Button>
                <Button size="sm" variant="secondary" onClick={() => enqueue('macro')}>
                  <Timer className="h-4 w-4" aria-hidden="true" /> setTimeout (macrotask)
                </Button>
                <Button size="sm" variant="outline" onClick={completeOne}>
                  <Hourglass className="h-4 w-4" aria-hidden="true" /> Tick the loop
                </Button>
                <Button size="sm" variant="ghost" onClick={reset}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
                <Badge variant="secondary">micro: {microCount}</Badge>
                <Badge variant="secondary">macro: {macroCount}</Badge>
                <Badge variant="secondary">enqueued total: {counter}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <p className="text-sm font-medium">Execution log</p>
              <ul className="mt-2 space-y-1 font-mono text-xs text-muted-foreground">
                {log.map((line, i) => (
                  <li key={`${i}-${line}`}>{line}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
