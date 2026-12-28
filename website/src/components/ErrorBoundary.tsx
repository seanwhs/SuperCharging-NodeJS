import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Short context label shown in the fallback, e.g. "3D scene". */
  area: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Last-resort UI guard. Everything that can fail at runtime (3D scenes,
 * IndexedDB, remote markdown) renders inside one of these so a crash shows
 * a recoverable message instead of a blank page or an infinite spinner.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error(`[${this.props.area}]`, error, info.componentStack);
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            The {this.props.area} hit an unexpected error
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Your work is safe — nothing outside this area was affected. Reload this section
            to try again.
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{this.state.message}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => this.setState({ hasError: false, message: '' })}
          >
            Reload section
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
