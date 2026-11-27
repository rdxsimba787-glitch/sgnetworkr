import type {SiteSettings} from '../types';

interface FooterProps {
  settings: SiteSettings;
  navigate: (to: string) => void;
}

export function Footer({settings, navigate}: FooterProps) {
  return (
    <footer className="relative z-10 mt-10 border-t border-theme bg-theme-card backdrop-blur-xl">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-12 flex flex-wrap items-end justify-between gap-8">
        <div className="min-w-0 max-w-xl">
          <p className="text-xs font-ui font-bold uppercase tracking-[0.18em] mb-3" style={{color: 'var(--accent)'}}>
            Minecraft Server {settings.serverId ? `· ${settings.serverId}` : ''}
          </p>
          <h2 className="font-head text-3xl sm:text-5xl text-theme leading-none mb-3 break-words">
            {settings.serverName}
          </h2>
          {settings.footerText && <p className="text-sm text-theme-muted">{settings.footerText}</p>}
        </div>

        <div className="flex flex-col sm:items-end gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="px-4 py-2 rounded-xl border border-theme bg-theme-input text-xs font-ui font-semibold text-theme hover:border-theme-strong btn-3d-ghost"
            >
              Store
            </button>
            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="px-4 py-2 rounded-xl border border-theme bg-theme-input text-xs font-ui font-semibold text-theme hover:border-theme-strong btn-3d-ghost"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="px-4 py-2 rounded-xl border border-theme bg-theme-input text-xs font-ui font-semibold text-theme hover:border-theme-strong btn-3d-ghost"
            >
              My Orders
            </button>
            {settings.discordLink && (
              <a
                href={settings.discordLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl border border-theme bg-theme-input text-xs font-ui font-semibold text-theme hover:border-theme-strong btn-3d-ghost"
              >
                Discord
              </a>
            )}
          </div>
          <p className="text-xs text-theme-muted font-ui">
            © {settings.footerYear || '2026'} {settings.serverName}
          </p>
        </div>
      </div>
    </footer>
  );
}
