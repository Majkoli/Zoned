'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { Share, X } from 'lucide-react';
import { isNativeApp, configureNativeStatusBar } from '@/lib/native';

const DISMISS_KEY = 'zoned_ios_install_dismissed';

const emptySubscribe = () => () => {};

function getShouldShowIosBanner(): boolean {
  if (typeof window === 'undefined' || isNativeApp()) return false;
  const ua = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

  if (!isIos || isStandalone) return false;

  try {
    return !window.localStorage.getItem(DISMISS_KEY);
  } catch {
    return true;
  }
}

export function IosPwaHelper() {
  const [dismissed, setDismissed] = useState(false);
  const canShowBanner = useSyncExternalStore(
    emptySubscribe,
    getShouldShowIosBanner,
    () => false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!isNativeApp() && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    if (isNativeApp()) {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      void configureNativeStatusBar(isDark);
    }

    const vv = window.visualViewport;
    if (!vv) return;

    const updateKeyboardOffset = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty(
        '--ios-keyboard-offset',
        `${Math.round(offset)}px`
      );
      document.documentElement.classList.toggle('ios-keyboard-open', offset > 80);
    };

    updateKeyboardOffset();
    vv.addEventListener('resize', updateKeyboardOffset);
    vv.addEventListener('scroll', updateKeyboardOffset);
    return () => {
      vv.removeEventListener('resize', updateKeyboardOffset);
      vv.removeEventListener('scroll', updateKeyboardOffset);
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  if (dismissed || !canShowBanner) return null;

  return (
    <aside className="ios-install-banner" role="region" aria-label="Install Zoned on iPhone">
      <div className="ios-install-text">
        <strong>Use Zoned like an iPhone app</strong>
        <span>
          Tap <Share size={14} className="ios-share-inline" aria-hidden="true" />{' '}
          <strong>Share</strong> then <strong>Add to Home Screen</strong>.
        </span>
      </div>
      <button
        type="button"
        className="ios-install-close"
        onClick={dismiss}
        aria-label="Dismiss iPhone install tip"
      >
        <X size={16} />
      </button>
    </aside>
  );
}
