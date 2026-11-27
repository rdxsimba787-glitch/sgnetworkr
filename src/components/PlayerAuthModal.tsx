import {useState} from 'react';
import {X, UserCheck, ShieldAlert} from 'lucide-react';
import type {PlayerUser} from '../types';
import {smartApiFetch} from '../utils/apiClient';

interface PlayerAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (token: string, user: PlayerUser) => void;
  serverName: string;
}

export function PlayerAuthModal({open, onClose, onAuthenticated, serverName}: PlayerAuthModalProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [mcUsername, setMcUsername] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const res = await smartApiFetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({mcUsername: mcUsername.trim(), email: email.trim()}),
      });
      const data = (await res.json()) as {token?: string; user?: PlayerUser; error?: string};
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Could not verify username');
        setLoading(false);
        return;
      }
      onAuthenticated(data.token, data.user);
      onClose();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="playerAuthTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-theme-strong bg-theme-card p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5" style={{color: 'var(--accent)'}} />
            <h2 id="playerAuthTitle" className="font-head text-lg text-theme">
              {mode === 'signup' ? 'Player Sign Up' : 'Player Sign In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-theme bg-theme-surface flex items-center justify-center text-theme-muted hover:text-theme"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-theme-muted mb-4 leading-relaxed">
          {mode === 'signup'
            ? `Enter your exact in-game Minecraft username on ${serverName}. No password needed.`
            : `Continue with your ${serverName} in-game Minecraft username — no password required.`}
        </p>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-theme-input border border-theme mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`py-2 text-xs font-ui font-semibold rounded-lg transition-colors ${
              mode === 'signup' ? 'bg-theme-surface text-theme shadow-sm' : 'text-theme-muted hover:text-theme'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-ui font-semibold rounded-lg transition-colors ${
              mode === 'login' ? 'bg-theme-surface text-theme shadow-sm' : 'text-theme-muted hover:text-theme'
            }`}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="authMcUser" className="block text-xs font-ui uppercase tracking-wider text-theme-muted mb-1.5">
              In-Game Minecraft Username
            </label>
            <div className="flex items-center gap-2.5">
              <img
                src={`https://mc-heads.net/avatar/${encodeURIComponent(mcUsername.trim() || 'Steve')}/64`}
                alt="Minecraft skin head"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl border border-theme bg-theme-input shrink-0"
              />
              <input
                id="authMcUser"
                type="text"
                required
                minLength={3}
                maxLength={16}
                pattern="[a-zA-Z0-9_.]+"
                value={mcUsername}
                onChange={(e) => setMcUsername(e.target.value)}
                placeholder="Exact in-game username"
                className="w-full rounded-xl border border-theme bg-theme-input px-3.5 py-3 text-sm text-theme placeholder:text-theme-muted/60 focus:outline-none focus:border-theme-strong"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="authEmail" className="block text-xs font-ui uppercase tracking-wider text-theme-muted mb-1.5">
                Email (Optional)
              </label>
              <input
                id="authEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-theme bg-theme-input px-3.5 py-2.5 text-sm text-theme placeholder:text-theme-muted/60 focus:outline-none focus:border-theme-strong"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl font-ui font-bold text-sm transition-opacity disabled:opacity-60"
            style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
          >
            {loading ? 'Please wait...' : mode === 'signup' ? 'Continue with Username' : 'Sign In with Username'}
          </button>
        </form>
      </div>
    </div>
  );
}
