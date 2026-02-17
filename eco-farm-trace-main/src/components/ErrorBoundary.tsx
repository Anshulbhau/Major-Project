import React from 'react';

interface Props { children: React.ReactNode }
interface State { hasError: boolean; error?: Error }

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    console.error('Unhandled error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8">
          <h2 className="text-2xl font-bold mb-4">Something went wrong</h2>
          <pre className="bg-muted p-4 rounded overflow-auto">{String(this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children as any;
  }
}

export default ErrorBoundary;
