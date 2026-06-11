import { useState, useEffect } from 'react';
import { X, History, ChevronRight, Calendar, Award, ArrowLeft } from 'lucide-react';
import { getProgressSessions, getReport, getSession } from '../../services/dashboard/api_dashboard';
import ZenReportViewer from './ZenReportViewer';

export default function ZenReportHistoryModal({ onClose }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedSessionMeta, setSelectedSessionMeta] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    async function fetchHistory() {
      try {
        const data = await getProgressSessions(20, 0);
        // Only show mock sessions (Zen)
        const zenSessions = data.filter(s => s.mode === 'mock');
        setSessions(zenSessions);
      } catch (error) {
        console.error('Failed to fetch zen history:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchHistory();
  }, []);

  const handleSelectSession = async (sessionId) => {
    setReportLoading(true);
    setSelectedSessionId(sessionId);
    try {
      const [report, sessionMeta] = await Promise.all([
        getReport(sessionId),
        getSession(sessionId)
      ]);
      setSelectedReport(report);
      setSelectedSessionMeta(sessionMeta);
    } catch (error) {
      console.error('Failed to fetch report:', error);
    } finally {
      setReportLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedSessionId(null);
    setSelectedReport(null);
    setSelectedSessionMeta(null);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 20
    }}>
      <div style={{
        width: '100%', maxWidth: 850, maxHeight: '90vh',
        background: '#ffffff', borderRadius: 32,
        border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 32px', borderBottom: '1px solid #f1f5f9',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#ffffff'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {selectedSessionId ? (
              <button 
                onClick={handleBack} 
                style={{ 
                  background: '#f1f5f9', border: 'none', color: '#64748b', 
                  cursor: 'pointer', display: 'flex', padding: 8, borderRadius: 12,
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#e2e8f0'}
                onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
              >
                <ArrowLeft size={20} />
              </button>
            ) : (
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <History size={22} color="#6366f1" />
              </div>
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
                {selectedSessionId ? 'Chi tiết báo cáo' : 'Lịch sử phỏng vấn Zen'}
              </h2>
              {!selectedSessionId && <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>Xem lại các buổi luyện tập trước đây</p>}
            </div>
          </div>
          <button 
            onClick={onClose} 
            style={{ 
              background: '#f1f5f9', border: 'none', color: '#64748b', 
              cursor: 'pointer', padding: 8, borderRadius: 12,
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
            onMouseLeave={e => e.currentTarget.style.background = '#f1f5f9'}
          >
            <X size={22} />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px', background: '#f8fafc' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
              <div style={{ width: 40, height: 40, border: '4px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }} />
              <p style={{ fontWeight: 600 }}>Đang tải lịch sử...</p>
            </div>
          ) : selectedSessionId ? (
            reportLoading ? (
              <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
                <div style={{ width: 40, height: 40, border: '4px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }} />
                <p style={{ fontWeight: 600 }}>Đang chuẩn bị báo cáo...</p>
              </div>
            ) : (
              <ZenReportViewer report={selectedReport} session={selectedSessionMeta} />
            )
          ) : sessions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: '#64748b' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)' }}>
                <History size={40} style={{ opacity: 0.3 }} />
              </div>
              <h3 style={{ color: '#0f172a', marginBottom: 8, fontSize: 18 }}>Chưa có dữ liệu</h3>
              <p style={{ maxWidth: 300, margin: '0 auto 20px' }}>Bạn chưa có phiên phỏng vấn Zen nào để hiển thị lịch sử.</p>
              <button 
                onClick={onClose} 
                style={{ 
                  padding: '12px 24px', borderRadius: 12, background: '#6366f1', color: '#fff', 
                  border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 14,
                  boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)'
                }}
              >Bắt đầu ngay</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {sessions.map(s => (
                <div 
                  key={s.session_id} 
                  onClick={() => handleSelectSession(s.session_id)}
                  style={{
                    background: '#ffffff', padding: '20px 24px', borderRadius: 20,
                    border: '1px solid #e2e8f0', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                  }}
                  onMouseEnter={e => { 
                    e.currentTarget.style.borderColor = '#6366f1'; 
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(0, 0, 0, 0.1)';
                  }}
                  onMouseLeave={e => { 
                    e.currentTarget.style.borderColor = '#e2e8f0'; 
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05)';
                  }}
                >
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                    <div style={{ 
                      width: 52, height: 52, borderRadius: 16, background: 'rgba(99,102,241,0.08)', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6366f1' 
                    }}>
                      <Award size={26} />
                    </div>
                    <div>
                      <h4 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 800, color: '#0f172a' }}>{s.target_role}</h4>
                      <div style={{ display: 'flex', gap: 16, color: '#64748b', fontSize: 13, fontWeight: 500 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={14} /> {new Date(s.created_at).toLocaleDateString('vi-VN')}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>Score: <span style={{ color: '#10b981', fontWeight: 800 }}>{s.overall_score?.toFixed(1) || '—'}</span></span>
                      </div>
                    </div>
                  </div>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ChevronRight size={20} color="#64748b" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
