import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface FirestoreErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface FirestoreErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class FirestoreErrorBoundary extends React.Component<
  FirestoreErrorBoundaryProps,
  FirestoreErrorBoundaryState
> {
  constructor(props: FirestoreErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): FirestoreErrorBoundaryState {
    let friendly = error.message || 'An unexpected cloud sync error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          friendly =
            'Your cloud session could not access this library item. Please sign in again with your verified Google account.';
        } else if (parsed.error.toLowerCase().includes('quota')) {
          friendly =
            'Daily cloud sync limit has been reached for today. Your local drafts and bookmarks remain safe on this device.';
        } else {
          friendly = parsed.error;
        }
      }
    } catch {
      // Keep original message
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('SBraille Cloud Library ErrorBoundary caught:', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="p-6 bg-slate-900 border border-rose-400/70 rounded-2xl text-white space-y-4 max-w-lg mx-auto"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Cloud Sync Interrupted</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{this.state.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={this.handleRetry}
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-2 min-h-[44px] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
