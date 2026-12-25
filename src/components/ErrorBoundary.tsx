import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f0e9] text-[#1e1814] flex flex-col items-center justify-center px-6 text-center">
          <p className="font-serif text-[32px]">MDV Scents &amp; Footwears</p>
          <p className="mt-3 text-[15px] text-[#5c544b] max-w-md leading-relaxed">
            Something unexpected occurred while loading your session. Please refresh to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-7 px-6 py-3 bg-[#1c130e] text-[#f8f5f0] text-[12px] tracking-[0.14em] uppercase hover:bg-[#35241a] transition-colors cursor-pointer"
          >
            Reload Storefront
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
