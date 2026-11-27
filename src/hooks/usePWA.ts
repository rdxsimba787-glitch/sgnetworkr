import {useEffect, useState} from 'react';
import type {PwaAppConfig} from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as {Capacitor?: {isNativePlatform?: () => boolean}}).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function usePWAInstall(pwa?: PwaAppConfig) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  // Sync dynamic <link rel="manifest"> and Service Worker registration with Admin App Publish state
  useEffect(() => {
    if (isCapacitorNative()) return;

    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    const published = Boolean(pwa?.published);
    const version = pwa?.version || 1;
    const existingManifest = document.getElementById('dynamic-manifest') as HTMLLinkElement | null;
    const appleTouch = document.getElementById('apple-touch-icon') as HTMLLinkElement | null;
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');

    if (published) {
      const href = `${base}/manifest.webmanifest?v=${version}`;
      if (existingManifest) {
        if (existingManifest.getAttribute('href') !== href) {
          existingManifest.setAttribute('href', href);
        }
      } else {
        const link = document.createElement('link');
        link.id = 'dynamic-manifest';
        link.rel = 'manifest';
        link.href = href;
        document.head.appendChild(link);
      }

      if (appleTouch && pwa?.appleIconUrl) {
        appleTouch.href = `${pwa.appleIconUrl}?v=${version}`;
      }
      if (appleTitle && pwa?.appName) {
        appleTitle.setAttribute('content', pwa.appName.slice(0, 12));
      }

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .register(`${base}/sw.js?v=${version}`, {scope: `${base || ''}/`})
          .catch(() => undefined);
      }
    } else {
      if (existingManifest) {
        existingManifest.remove();
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => undefined);
      }
    }
  }, [pwa?.published, pwa?.version, pwa?.appleIconUrl, pwa?.appName]);

  useEffect(() => {
    const isStandalone =
      isCapacitorNative() ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return 'accepted';
    }
    return 'dismissed';
  };

  return {
    canPromptNatively: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
