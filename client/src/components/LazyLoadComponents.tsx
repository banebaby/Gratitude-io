import React, { Suspense, lazy, ComponentType, ReactElement } from 'react';

interface LazyLoadWrapperProps {
  fallback?: ReactElement;
}

// Enhanced lazy loading with error boundaries and performance monitoring
export function createLazyLoadComponent<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  fallback?: ReactElement
) {
  const LazyComponent = lazy(factory);
  
  return (props: React.ComponentProps<T>) => (
    <Suspense 
      fallback={fallback || (
        <div className="min-h-screen flex items-center justify-center">
          <div className="glass-smooth p-6 text-center">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Loading component...</p>
          </div>
        </div>
      )}
    >
      <LazyComponent {...props} />
    </Suspense>
  );
}

// Performance monitoring wrapper
export function withPerformanceMonitoring<T extends ComponentType<any>>(
  Component: T,
  componentName: string
) {
  return (props: React.ComponentProps<T>) => {
    const startTime = performance.now();
    
    React.useEffect(() => {
      const endTime = performance.now();
      console.log(`${componentName} render time:`, `${(endTime - startTime).toFixed(2)}ms`);
    });
    
    return <Component {...props} />;
  };
}

// Memory-efficient component wrapper
export function withMemoization<T extends ComponentType<any>>(
  Component: T,
  areEqual?: (prevProps: any, nextProps: any) => boolean
) {
  return React.memo(Component, areEqual);
}