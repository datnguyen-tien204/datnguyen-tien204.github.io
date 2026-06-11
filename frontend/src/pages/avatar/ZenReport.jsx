import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getReport, getSession } from '../../services/dashboard/api_dashboard';
import {
  Play,
  LayoutDashboard,
  Printer,
} from 'lucide-react';
import ZenReportViewer from '../../components/avatar/ZenReportViewer';

export default function ZenInterviewReport() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');

  const [report, setReport] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) { setError('No session ID provided'); setLoading(false); return; }
    let active = true;
    let retries = 0;
    const fetch = async () => {
      try {
        const [rep, sess] = await Promise.all([
          getReport(sessionId).catch(() => null),
          getSession(sessionId).catch(() => null),
        ]);
        if (!active) return;
        if (!rep && sess && sess.status !== 'COMPLETED' && retries < 3) {
          retries++;
          setTimeout(fetch, 2000);
          return;
        }
        setReport(rep); setSession(sess); setLoading(false);
      } catch (e) {
        if (!active) return;
        setError(e.message || 'Cannot load report.');
        setLoading(false);
      }
    };
    fetch();
    return () => { active = false; };
  }, [sessionId]);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-secondary)' }}>
      <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
        <div style={{ width: 40, height: 40, border: '4px solid var(--ocean)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
        <p style={{ fontWeight: 600 }}>Đang chuẩn bị báo cáo...</p>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error && !report) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-secondary)' }}>
      <div style={{ textAlign: 'center', color: 'var(--error)', maxWidth: 400, padding: 32 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <h2 style={{ color: 'var(--text-primary)', marginBottom: 8 }}>Không thể tải báo cáo</h2>
        <p style={{ marginBottom: 24, color: 'var(--text-secondary)' }}>{error}</p>
        <button onClick={() => navigate('/zen-interview/setup')} style={{ padding: '12px 24px', borderRadius: 10, background: 'var(--ocean)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700 }}>Thử lại</button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)', padding: '40px 20px' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <ZenReportViewer report={report} session={session} />
        
        {/* Navigation Actions */}
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 40, paddingBottom: 60 }} className="no-print">
          <button 
            onClick={() => navigate('/zen-interview/setup')} 
            style={{ 
              padding: '12px 24px', borderRadius: 12,
              background: 'var(--gradient-deep)', color: 'var(--text-inverse)',
              border: 'none', cursor: 'pointer', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 10,
              boxShadow: 'var(--shadow-elevated)'
            }}
          >
            <Play size={18} /> Phỏng vấn phiên mới
          </button>
          <button 
            onClick={() => navigate('/dashboard')} 
            style={{ 
              padding: '12px 24px', borderRadius: 12,
              background: 'var(--bg-card)', color: 'var(--text-secondary)',
              border: '1px solid var(--border-light)', cursor: 'pointer', fontWeight: 700,
              display: 'flex', alignItems: 'center', gap: 10,
              boxShadow: 'var(--shadow-soft)'
            }}
          >
            <LayoutDashboard size={18} /> Bảng điều khiển
          </button>
        </div>
      </div>

      <style>{`
        @media print {
          html, body, #root, .flex-col, .overflow-y-auto, .flex-1 {
            height: auto !important;
            overflow: visible !important;
            position: static !important;
            display: block !important;
          }
          .no-print { display: none !important; }
          body { background: white !important; }
          main { padding: 0 !important; margin: 0 !important; }
        }
      `}</style>
    </div>
  );
}
