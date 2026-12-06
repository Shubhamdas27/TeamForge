import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { captureFrontendException } from '@/lib/telemetry';
import { Button } from './button';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: null,
    };
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    captureFrontendException(error, {
      componentStack: errorInfo.componentStack ?? undefined,
      source: 'ErrorBoundary',
    });
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: null });
  };

  public override render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="mx-auto my-12 flex max-w-md flex-col items-center rounded-lg border border-border bg-bg-secondary p-6 text-center shadow-sm"
      >
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-danger/15 text-danger">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-text-primary">
          {this.props.fallbackTitle ?? 'Something went wrong'}
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          {this.state.errorMessage ?? 'Please reload this view or return to the dashboard.'}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={this.handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              window.location.assign('/dashboard');
            }}
          >
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }
}
