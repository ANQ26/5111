import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-gray-200 p-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                页面加载出错
              </h2>
              
              <p className="text-gray-600 text-sm mb-6">
                {this.state.error?.message || '发生了未知错误，请刷新页面重试。'}
              </p>

              {this.state.errorInfo && (
                <details className="w-full text-left bg-gray-50 rounded-lg p-3 mb-6">
                  <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                    查看详细错误信息
                  </summary>
                  <pre className="mt-2 text-xs text-gray-500 overflow-x-auto whitespace-pre-wrap">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              )}

              <div className="flex items-center gap-3 w-full">
                <button
                  onClick={() => window.location.reload()}
                  className="flex-1 btn btn-primary"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  刷新页面
                </button>
                <button
                  onClick={() => window.location.href = '/'}
                  className="flex-1 btn btn-secondary"
                >
                  <Home className="w-4 h-4 mr-2" />
                  返回首页
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function PageErrorFallback({
  error,
  onRetry,
}: {
  error?: Error | string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-red-600" />
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          加载失败
        </h3>
        
        <p className="text-gray-600 text-sm mb-6">
          {typeof error === 'string' ? error : error?.message || '无法加载此页面的数据，请检查网络连接后重试。'}
        </p>

        {onRetry && (
          <button
            onClick={onRetry}
            className="btn btn-primary"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            重试
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        {title}
      </h3>
      
      {description && (
        <p className="text-gray-500 text-sm mb-6 text-center max-w-xs">
          {description}
        </p>
      )}

      {action}
    </div>
  );
}

export function LoadingState({
  message = '加载中...',
}: {
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="w-12 h-12 border-4 border-gray-200 border-t-primary-500 rounded-full animate-spin mb-4" />
      <p className="text-gray-500 text-sm">{message}</p>
    </div>
  );
}

export function NetworkErrorBanner({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6" role="alert">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">
            {message || '网络连接失败，请检查网络连接。'}
          </p>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="btn btn-secondary text-sm whitespace-nowrap ml-4"
            aria-label="重试连接"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            重试
          </button>
        )}
      </div>
    </div>
  );
}

export function withErrorHandling<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  options?: {
    fallback?: React.ReactNode;
  }
) {
  return function WithErrorHandlingComponent(props: P) {
    return (
      <ErrorBoundary fallback={options?.fallback}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}

export default ErrorBoundary;
