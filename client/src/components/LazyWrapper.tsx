import { Suspense, lazy, ComponentType } from 'react';
import { Card } from '@/components/ui/card';

interface LoadingSpinnerProps {
  className?: string;
}



const LoadingSpinner = ({ className = '' }: LoadingSpinnerProps) => (
  <div className={`fixed inset-0 z-50 bg-black/30 backdrop-blur-md ${className}`} />
);

export function createLazyComponent(importFn: () => Promise<{ default: ComponentType<any> }>) {
  const LazyComponent = lazy(importFn);
  
  return function WrappedComponent(props: any) {
    return (
      <Suspense fallback={<LoadingSpinner />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

export default LoadingSpinner;