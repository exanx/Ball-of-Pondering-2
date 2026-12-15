import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PWAUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'offline'
  | 'error';

export interface PWAState {
  isOnline: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  updateStatus: PWAUpdateStatus;
  isApplyingUpdate: boolean;
  install: () => Promise<boolean>;
  checkForUpdates: () => Promise<void>;
  applyUpdate: () => Promise<void>;
}

export function usePWA(): PWAState {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [offlineReady, setOfflineReady] = useState(() =>
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? Boolean(navigator.serviceWorker.controller)
      : false
  );
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<PWAUpdateStatus>('idle');
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null
  );

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleOnline = () => {
      setIsOnline(true);
      setUpdateStatus((prev) => (prev === 'offline' ? 'idle' : prev));
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    const updateSW = registerSW({
      immediate: true,
      onOfflineReady() {
        setOfflineReady(true);
      },
      onNeedRefresh() {
        setNeedRefresh(true);
        setUpdateStatus('available');
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration) {
          registrationRef.current = registration;
          if (registration.waiting) {
            setNeedRefresh(true);
            setUpdateStatus('available');
          }
          if (registration.active) {
            setOfflineReady(true);
          }
        }
      },
      onRegisterError() {
        // Silent fallback in restricted iframes/non-SW contexts
      },
    });

    updateSWRef.current = updateSW;

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const checkForUpdates = useCallback(async () => {
    if (!navigator.onLine) {
      setUpdateStatus('offline');
      return;
    }

    if (needRefresh || registrationRef.current?.waiting) {
      setNeedRefresh(true);
      setUpdateStatus('available');
      return;
    }

    setUpdateStatus('checking');
    try {
      let reg = registrationRef.current;
      if (!reg && 'serviceWorker' in navigator) {
        reg = (await navigator.serviceWorker.getRegistration()) ?? null;
        registrationRef.current = reg;
      }

      if (!reg) {
        setUpdateStatus('up-to-date');
        return;
      }

      await reg.update();

      if (reg.waiting) {
        setNeedRefresh(true);
        setUpdateStatus('available');
        return;
      }

      const installing = reg.installing;
      if (installing) {
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 4000);
          const onStateChange = () => {
            if (
              installing.state === 'installed' ||
              installing.state === 'redundant'
            ) {
              installing.removeEventListener('statechange', onStateChange);
              window.clearTimeout(timeout);
              resolve();
            }
          };
          installing.addEventListener('statechange', onStateChange);
        });
      }

      if (reg.waiting) {
        setNeedRefresh(true);
        setUpdateStatus('available');
      } else {
        setUpdateStatus('up-to-date');
      }
    } catch {
      setUpdateStatus(navigator.onLine ? 'error' : 'offline');
    }
  }, [needRefresh]);

  const applyUpdate = useCallback(async () => {
    setIsApplyingUpdate(true);
    try {
      if (updateSWRef.current) {
        await updateSWRef.current(true);
      } else if (registrationRef.current?.waiting) {
        registrationRef.current.waiting.postMessage({ type: 'SKIP_WAITING' });
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }, []);

  return {
    isOnline,
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    offlineReady,
    needRefresh,
    updateStatus,
    isApplyingUpdate,
    install,
    checkForUpdates,
    applyUpdate,
  };
}
