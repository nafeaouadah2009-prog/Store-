import { useEffect, useState } from 'react';

export function isDeviceOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function subscribeNetworkStatus(
  callback: (online: boolean) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

export function useNetworkStatus(): { online: boolean } {
  const [online, setOnline] = useState<boolean>(() => isDeviceOnline());

  useEffect(() => {
    setOnline(isDeviceOnline());
    return subscribeNetworkStatus(setOnline);
  }, []);

  return { online };
}
