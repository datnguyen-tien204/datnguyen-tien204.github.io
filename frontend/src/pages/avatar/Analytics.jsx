import { useState, useEffect } from 'react';
import { getDailyAnalytics } from '../../services/api';

const SESSIONS = [
  { icon: 'architecture', iconBg: 'bg-primary-container', iconText: 'text-on-primary-container', title: 'System Design', date: 'Today', score: '92/100' },
  { icon: 'forum', iconBg: 'bg-tertiary-container', iconText: 'text-on-tertiary-container', title: 'Behavioral', date: 'Oct 24', score: '88/100' },
  { icon: 'code', iconBg: 'bg-[#6cf8bb]', iconText: 'text-[#00714d]', title: 'Algorithms', date: 'Oct 21', score: '78/100' },
];

const STAR_METRICS = [
  { label: 'SITUATION', growth: '12%', start: 45, current: 75 },
  { label: 'TASK', growth: '8%', start: 60, current: 82 },
  { label: 'ACTION', growth: '24%', start: 40, current: 88 },
  { label: 'RESULT', growth: '18%', start: 55, current: 85 },
];

export default function Analytics() {
  const [range, setRange] = useState('30D');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getDailyAnalytics();
        setAnalyticsData(data);
      } catch {
        setAnalyticsData(null);
      }
      setLoading(false);
    };
    load();
  }, []);

  return (
    <>
      {/* Header */}
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-h1 font-heading font-semibold text-on-surface mb-2">Performance & Growth</h1>
          <p className="text-body-lg text-on-surface-variant max-w-2xl">
            Track your historical improvement and deep dive into your skill progression over time.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="flex items-center bg-surface-container-low p-1 rounded-lg border border-outline-variant shadow-soft">
            {['7D', '30D', 'All Time'].map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-4 py-1.5 rounded-md text-body-sm transition-colors ${
                  range === r
                    ? 'bg-surface-container-lowest text-on-surface font-medium shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">
        {/* Chart */}
        <div className="lg:col-span-12 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-soft flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-h3 font-heading font-semibold text-on-surface text-xl mb-1">Interview Readiness Score</h2>
              <p className="text-body-sm text-on-surface-variant">30-Day moving average progression</p>
            </div>
            <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-full border border-primary-fixed-dim">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-label-caps font-semibold text-primary text-[12px] tracking-wider uppercase">Trending Up</span>
            </div>
          </div>

          {/* Chart Area */}
          <div className="w-full h-[300px] relative flex items-end pt-4 pb-8 border-b border-outline-variant border-dashed">
            <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-on-surface-variant text-[12px] pb-8">
              <span>100</span><span>80</span><span>60</span><span>40</span><span>20</span>
            </div>

            <div className="ml-8 w-full h-full relative overflow-hidden flex items-end">
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-8">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="w-full border-t border-outline-variant/30" />
                ))}
              </div>
              <svg className="absolute inset-0 w-full h-full pb-8" preserveAspectRatio="none" viewBox="0 0 1000 100">
                <defs>
                  <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0,80 Q100,75 200,60 T400,50 T600,30 T800,20 T1000,10 L1000,100 L0,100 Z" fill="url(#chartGradient)" />
                <path d="M0,80 Q100,75 200,60 T400,50 T600,30 T800,20 T1000,10" fill="none" stroke="#2563eb" strokeLinecap="round" strokeWidth="3" />
                <circle cx="200" cy="60" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2" />
                <circle cx="600" cy="30" fill="#ffffff" r="4" stroke="#2563eb" strokeWidth="2" />
                <circle cx="1000" cy="10" fill="#2563eb" r="5" />
              </svg>
            </div>

            <div className="absolute bottom-0 left-8 right-0 flex justify-between text-on-surface-variant text-[12px] pt-2">
              <span>Oct 1</span><span>Oct 8</span><span>Oct 15</span><span>Oct 22</span><span>Today</span>
            </div>
          </div>
        </div>

        {/* STAR Methodology */}
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-soft flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <span className="material-symbols-outlined text-primary">star</span>
            <h2 className="text-h3 font-heading font-semibold text-on-surface text-xl">S.T.A.R. Methodology Growth</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
            {STAR_METRICS.map((metric) => (
              <div key={metric.label} className="p-4 rounded-lg bg-surface-container-low border border-surface-container-highest flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-label-caps font-semibold uppercase text-on-surface-variant text-[12px] tracking-wider">{metric.label}</span>
                  <span className="bg-[#6cf8bb] text-[#00714d] text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">arrow_upward</span> {metric.growth}
                  </span>
                </div>
                <div className="flex items-end gap-4 mt-auto">
                  <div className="flex-1">
                    <div className="text-xs text-on-surface-variant mb-1">Start</div>
                    <div className="h-2 bg-outline-variant/30 rounded-full overflow-hidden">
                      <div className="h-full bg-outline-variant" style={{ width: `${metric.start}%` }} />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-primary font-medium mb-1">Current</div>
                    <div className="h-2 bg-outline-variant/30 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${metric.current}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl border border-outline-variant p-6 shadow-soft flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-h3 font-heading font-semibold text-on-surface text-xl">Recent Sessions</h2>
            <button className="text-on-surface-variant hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-[20px]">history</span>
            </button>
          </div>
          <div className="flex flex-col gap-3">
            {SESSIONS.map((session) => (
              <div key={session.title} className="flex items-center justify-between p-3 rounded-lg border border-surface-container-highest bg-surface-container-low hover:border-primary-fixed-dim transition-colors cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded ${session.iconBg} ${session.iconText} flex items-center justify-center shrink-0`}>
                    <span className="material-symbols-outlined text-[18px]">{session.icon}</span>
                  </div>
                  <div>
                    <h3 className="text-body-sm font-medium text-on-surface leading-tight">{session.title}</h3>
                    <p className="text-[12px] text-on-surface-variant mt-0.5">{session.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-body-sm font-bold text-primary">{session.score}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-20" />
    </>
  );
}
