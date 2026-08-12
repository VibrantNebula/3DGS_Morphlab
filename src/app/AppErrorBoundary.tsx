import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly error: Error | null;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Morph Lab encountered an unrecoverable render error.", error, info);
  }

  private retry = () => {
    this.setState({ error: null });
  };

  private reload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return <AppErrorFallback onReload={this.reload} onRetry={this.retry} />;
  }
}

export function AppErrorFallback({
  onReload,
  onRetry,
}: {
  readonly onReload: () => void;
  readonly onRetry: () => void;
}) {
  return (
    <main className="app-error" role="alert">
      <div className="app-error__content">
        <p className="app-error__eyebrow">Application error</p>
        <h1>Morph Lab could not continue</h1>
        <p>
          Try restarting the interface. If the problem returns, reload the page to start a fresh
          session.
        </p>
        <div className="app-error__actions">
          <button onClick={onRetry} type="button">
            Try again
          </button>
          <button onClick={onReload} type="button">
            Reload page
          </button>
        </div>
      </div>
    </main>
  );
}
