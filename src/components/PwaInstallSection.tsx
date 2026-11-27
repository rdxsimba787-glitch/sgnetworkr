import {useState} from 'react';
import {Download, ExternalLink, Share, Smartphone, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWA';
import type {PwaAppConfig, SiteSettings} from '../types';

interface PwaInstallSectionProps {
  settings: SiteSettings;
  pwa: PwaAppConfig;
  onNotify: (msg: string) => void;
}

export function PwaInstallSection({settings, pwa, onNotify}: PwaInstallSectionProps) {
  const {canPromptNatively, isInstalled, isIOS, install} = usePWAInstall(pwa);
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (!pwa.published || isInstalled) return null;

  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  const appIcon = pwa.appLogoUrl || settings.logoUrl || pwa.icon192Url || `${base}/pwa-192x192.png`;

  async function handleInstallClick() {
    if (canPromptNatively) {
      const outcome = await install();
      if (outcome === 'accepted') {
        onNotify(`${pwa.appName} installed to your device!`);
      }
      return;
    }
    setShowGuideModal(true);
  }

  return (
    <section className="max-w-[1240px] mx-auto px-4 sm:px-8 pt-6 pb-14">
      <div
        className="relative overflow-hidden rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-9 backdrop-blur-xl animate-card-rise"
        style={{
          boxShadow: '0 18px 50px -16px var(--bg-glow-1), inset 0 1px 0 rgba(255,255,255,0.12)',
        }}
      >
        <div
          className="absolute -right-24 -top-24 w-72 h-72 rounded-full pointer-events-none opacity-45 blur-3xl"
          style={{backgroundColor: 'var(--accent)'}}
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <div
              className="w-20 h-20 rounded-2xl overflow-hidden border border-theme-strong shrink-0 flex items-center justify-center shadow-lg"
              style={{
                backgroundColor: 'var(--bg)',
                boxShadow: '0 0 28px -4px var(--bg-glow-1)',
              }}
            >
              <img
                src={`${appIcon}${appIcon.includes('?') ? '&' : '?'}v=${pwa.version || 1}`}
                alt={pwa.appName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-ui font-bold uppercase tracking-[0.14em]" style={{color: 'var(--accent)'}}>
                <Smartphone className="w-3.5 h-3.5" />
                <span>Official App · v{pwa.version || 1}</span>
              </div>
              <h2 className="font-head text-2xl sm:text-3xl text-theme mt-1 truncate">{pwa.appName}</h2>
              <p className="text-sm text-theme-muted mt-1 max-w-xl">
                Install {pwa.appName} directly on your phone or desktop for instant store access, live server status, and quick order tracking.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-6 py-3.5 rounded-2xl font-ui font-bold text-sm inline-flex items-center gap-2.5 transition-transform active:scale-[0.98] hover:opacity-95 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
                boxShadow: '0 10px 28px -6px var(--bg-glow-1)',
              }}
            >
              <Download className="w-4 h-4" />
              Install {pwa.appName}
            </button>
          </div>
        </div>
      </div>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-3xl border border-theme-strong bg-theme-card p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <img
                  src={`${appIcon}${appIcon.includes('?') ? '&' : '?'}v=${pwa.version || 1}`}
                  alt={pwa.appName}
                  className="w-11 h-11 rounded-xl object-cover border border-theme"
                />
                <div>
                  <h3 className="font-head text-lg text-theme">Install {pwa.appName}</h3>
                  <p className="text-xs text-theme-muted">Add to Home Screen / Desktop</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-9 h-9 rounded-xl border border-theme bg-theme-surface flex items-center justify-center text-theme-muted hover:text-theme"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-theme-muted">
                <p className="flex items-center gap-2 text-theme font-ui font-semibold">
                  <Share className="w-4 h-4" style={{color: 'var(--accent)'}} />
                  iPhone / iPad (Safari):
                </p>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to install {pwa.appName}.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-theme-muted">
                <p>
                  To install <strong>{pwa.appName}</strong> directly from your browser:
                </p>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Open the site in a full browser tab if you are viewing inside an embedded frame.</li>
                  <li>Tap the browser menu (<strong>⋮</strong>) or address bar install icon and select <strong>Install App</strong> / <strong>Add to Home Screen</strong>.</li>
                </ol>
                <a
                  href={`${base || ''}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 w-full py-3 px-4 rounded-xl font-ui font-bold text-sm inline-flex items-center justify-center gap-2"
                  style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                >
                  <ExternalLink className="w-4 h-4" />
                  Open App in New Tab to Install
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-ui font-semibold text-black shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Showing cached store data</span>
    </div>
  );
}
