import {useState} from 'react';
import {Clock, Coins, Crown, Skull, Swords, Trophy} from 'lucide-react';
import type {LeaderboardData, LeaderboardEntry} from '../types';

interface LeaderboardPageProps {
  serverName: string;
  leaderboard: LeaderboardData;
}

type BoardTab = 'all' | 'balance' | 'kill' | 'death';

interface BoardTheme {
  id: 'balance' | 'kill' | 'death';
  title: string;
  unitLabel: string;
  color: string;
  glow: string;
  softBg: string;
  border: string;
  icon: React.ReactNode;
  entries: LeaderboardEntry[];
}

export function LeaderboardPage({serverName, leaderboard}: LeaderboardPageProps) {
  const [activeTab, setActiveTab] = useState<BoardTab>('all');

  const boards: BoardTheme[] = [
    {
      id: 'balance',
      title: 'Balance Top 10',
      unitLabel: 'Balance',
      color: '#facc15',
      glow: 'rgba(250, 204, 21, 0.35)',
      softBg: 'rgba(250, 204, 21, 0.12)',
      border: 'rgba(250, 204, 21, 0.45)',
      icon: <Coins className="w-5 h-5 text-yellow-400" />,
      entries: leaderboard.balanceTop,
    },
    {
      id: 'kill',
      title: 'Kill Top 10',
      unitLabel: 'Kills',
      color: '#ef4444',
      glow: 'rgba(239, 68, 68, 0.38)',
      softBg: 'rgba(239, 68, 68, 0.13)',
      border: 'rgba(239, 68, 68, 0.45)',
      icon: <Swords className="w-5 h-5 text-red-400" />,
      entries: leaderboard.killTop,
    },
    {
      id: 'death',
      title: 'Death Top 10',
      unitLabel: 'Deaths',
      color: '#3b82f6',
      glow: 'rgba(59, 130, 246, 0.38)',
      softBg: 'rgba(59, 130, 246, 0.13)',
      border: 'rgba(59, 130, 246, 0.45)',
      icon: <Skull className="w-5 h-5 text-blue-400" />,
      entries: leaderboard.deathTop,
    },
  ];

  const visibleBoards = activeTab === 'all' ? boards : boards.filter((b) => b.id === activeTab);

  return (
    <main className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Header & Daily Update Notice */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-theme pb-6">
        <div>
          <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2 inline-flex items-center gap-1.5" style={{color: 'var(--accent)'}}>
            <Trophy className="w-3.5 h-3.5" />
            <span>{serverName} Rankings</span>
          </p>
          <h1 className="font-head text-3xl sm:text-5xl text-theme">Player Leaderboard</h1>
          <p className="text-sm text-theme-muted mt-1.5">
            Top 10 players across Balance, Kills, and Deaths.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-amber-400/35 bg-[#141008]/95 text-amber-200 text-xs sm:text-sm font-ui font-semibold shadow-lg shrink-0"
          style={{boxShadow: '0 10px 26px -10px rgba(250, 204, 21, 0.3)'}}
        >
          <Clock className="w-4 h-4 text-yellow-400 shrink-0" />
          <span>{leaderboard.updateNotice || 'সকাল ১২ টার পরে update হবে'}</span>
        </div>
      </div>

      {/* Interactive Filter Controls */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold whitespace-nowrap shrink-0 border ${
            activeTab === 'all'
              ? 'border-transparent btn-3d'
              : 'border-theme bg-[#100d15] text-white/80 hover:text-white btn-3d-ghost'
          }`}
          style={activeTab === 'all' ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
        >
          All Top 10
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('balance')}
          className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border ${
            activeTab === 'balance'
              ? 'bg-yellow-400 text-black border-yellow-300 btn-3d'
              : 'border-yellow-400/35 bg-[#151208] text-yellow-300 hover:bg-yellow-400/15 btn-3d-ghost'
          }`}
        >
          <Coins className="w-3.5 h-3.5" />
          <span>Balance Top</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('kill')}
          className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border ${
            activeTab === 'kill'
              ? 'bg-red-500 text-white border-red-400 btn-3d'
              : 'border-red-500/35 bg-[#17090b] text-red-300 hover:bg-red-500/15 btn-3d-ghost'
          }`}
        >
          <Swords className="w-3.5 h-3.5" />
          <span>Kill Top</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('death')}
          className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-2 border ${
            activeTab === 'death'
              ? 'bg-blue-500 text-white border-blue-400 btn-3d'
              : 'border-blue-500/35 bg-[#09101d] text-blue-300 hover:bg-blue-500/15 btn-3d-ghost'
          }`}
        >
          <Skull className="w-3.5 h-3.5" />
          <span>Death Top</span>
        </button>
      </div>

      {/* Top 10 Boards */}
      <div
        className={`grid gap-6 ${
          visibleBoards.length === 1 ? 'grid-cols-1 max-w-2xl mx-auto' : 'grid-cols-1 lg:grid-cols-3'
        }`}
      >
        {visibleBoards.map((board) => (
          <section
            key={board.id}
            className="rounded-3xl border overflow-hidden card-3d"
            style={{
              borderColor: board.border,
              background: `linear-gradient(170deg, color-mix(in srgb, ${board.color} 14%, #0d0a12) 0%, #09070d 45%, #060509 100%)`,
              boxShadow: `0 20px 44px -14px rgba(0,0,0,0.92), 0 0 28px -8px ${board.glow}, inset 0 1px 0 ${board.border}`,
            }}
          >
            {/* Board Header */}
            <div
              className="px-5 py-4 border-b flex items-center justify-between gap-3"
              style={{borderColor: `${board.color}33`, backgroundColor: board.softBg}}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center border"
                  style={{borderColor: board.border, backgroundColor: 'rgba(8,8,12,0.75)'}}
                >
                  {board.icon}
                </div>
                <div>
                  <h2 className="font-head text-lg text-white leading-tight">{board.title}</h2>
                  <p className="text-[11px] font-ui text-white/65">Top 1 – Top 10 Players</p>
                </div>
              </div>
              <span
                className="text-[11px] font-ui font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-black/55 border"
                style={{color: board.color, borderColor: board.border}}
              >
                {board.unitLabel}
              </span>
            </div>

            {/* Top 10 Rows */}
            <div className="divide-y divide-white/10 p-3 space-y-1.5">
              {board.entries.slice(0, 10).map((entry, idx) => {
                const rank = entry.rank || idx + 1;
                const cleanName = entry.playerName.trim();
                const skinName = cleanName || 'Steve';
                const isTopThree = rank <= 3;

                return (
                  <div
                    key={rank}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border transition-colors ${
                      isTopThree ? 'bg-white/[0.06] border-white/15' : 'bg-black/45 border-white/5 hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-mono-tabular font-bold text-xs shrink-0 border"
                        style={
                          rank === 1
                            ? {backgroundColor: board.color, color: board.id === 'balance' ? '#181002' : '#ffffff', borderColor: board.color}
                            : isTopThree
                              ? {backgroundColor: board.softBg, color: board.color, borderColor: board.border}
                              : {backgroundColor: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.7)', borderColor: 'rgba(255,255,255,0.1)'}
                        }
                      >
                        {rank === 1 ? <Crown className="w-4 h-4" /> : `#${rank}`}
                      </span>

                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(skinName)}/64`}
                        alt={cleanName || `Rank ${rank}`}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover border shrink-0 bg-black/60"
                        style={{borderColor: isTopThree ? board.border : 'rgba(255,255,255,0.16)'}}
                      />

                      <div className="min-w-0">
                        <p className={`font-ui font-bold text-sm truncate ${cleanName ? 'text-white' : 'text-white/40 italic'}`}>
                          {cleanName || `Top ${rank} Empty`}
                        </p>
                        <p className="text-[11px] font-mono-tabular text-white/50">Top {rank}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className="font-head text-base sm:text-lg font-mono-tabular block leading-none"
                        style={{color: board.color}}
                      >
                        {entry.value || '0'}
                      </span>
                      <span className="text-[10px] font-ui uppercase tracking-wider text-white/45">
                        {board.unitLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
