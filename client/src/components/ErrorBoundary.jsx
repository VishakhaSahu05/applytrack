import { Component } from 'react';

/** Last line of defence: a rendering bug shows a recoverable message, not a blank page. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="page page--narrow">
        <h1>Something went wrong</h1>
        <p className="muted">An unexpected error occurred while showing this page.</p>
        <button type="button" className="button" onClick={() => window.location.assign('/')}>
          Back to dashboard
        </button>
      </main>
    );
  }
}
