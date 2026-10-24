import { Component } from "react";
import { RefreshCw, AlertTriangle } from "lucide-react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-base-200 p-4">
          <div className="text-center max-w-md space-y-6 fade-in-up">
            <div className="w-20 h-20 rounded-3xl bg-error/10 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-10 h-10 text-error" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
              <p className="text-base-content/50 mt-2 text-sm">
                An unexpected error occurred. Please try refreshing the page.
              </p>
            </div>
            <button onClick={this.handleReset} className="btn btn-primary gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
