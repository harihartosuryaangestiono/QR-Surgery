import React from 'react';
import { AlertOctagon, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : 'Terjadi gangguan tak terduga saat memuat halaman.';
    return { hasError: true, errorMessage: message };
  }

  override componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('[QR-SURGERY ErrorBoundary]', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/beranda');
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full flex items-center justify-center p-4 app-shell-bg">
          <div className="w-full max-w-[400px] med-card rounded-[26px] p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center justify-center">
              <AlertOctagon className="w-8 h-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
                Terjadi Kesalahan Tampilan
              </h1>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {this.state.errorMessage}
              </p>
            </div>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleRetry}
                className="w-full min-h-12 px-5 rounded-2xl med-gradient-btn text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full min-h-12 px-5 rounded-2xl med-card font-bold text-sm text-[var(--brand-accent-text)] inline-flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>Ke Beranda</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
