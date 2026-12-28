import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = 'Beklenmedik bir hata oluştu.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('quota')) {
        message =
          'Günlük veritabanı kullanım kotasına ulaşıldı. Kota Pasifik saatiyle gece yarısında yenilenir.';
      } else if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        message = 'Bu veriye erişim izniniz bulunmuyor. Lütfen oturumunuzu kontrol edin.';
      }
    } catch {
      if (error.message) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uygulama hata sınırı yakaladı:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-paper flex items-center justify-center px-6 py-12">
          <div className="max-w-md w-full bg-paper-sheet border border-paper-rule p-8">
            <p className="text-xs font-mono text-ink-muted tracking-wider mb-3">
              Ritim
            </p>
            <h1 className="text-2xl font-medium text-ink mb-3">
              Sayfa yüklenirken bir sorun oluştu
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-forest text-white text-sm font-medium rounded-md hover:bg-forest-hover transition-colors"
            >
              Sayfayı yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
