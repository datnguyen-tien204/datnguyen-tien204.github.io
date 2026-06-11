import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap, Award, Download, CheckCircle2,
  Loader, Star, Trophy, ArrowLeft, Search, AlertTriangle,
  Eye, X, ExternalLink,
} from 'lucide-react';
import {
  getGamificationCertificates,
  getGamificationEarnedBadges,
  generateGamificationCertificate,
} from '../../services/api';

const MASTERY_CONFIG = {
  bronze: { color: '#1a4a6e', bg: 'rgba(26,74,110,0.08)', icon: Star, label: 'Bronze' },
  silver: { color: '#2d8a9e', bg: 'rgba(45,138,158,0.08)', icon: Star, label: 'Silver' },
  gold: { color: '#1f5f7a', bg: 'rgba(31,95,122,0.1)', icon: Trophy, label: 'Gold' },
  master: { color: '#0c2340', bg: 'rgba(12,35,64,0.1)', icon: Award, label: 'Master' },
};

const BADGE_ACCENTS = {
  default: '#1a4a6e',
  streak: '#2d8a9e',
  progress: '#1f5f7a',
  success: '#166534',
  alert: '#b45309',
};

const MOCK_CERTIFICATES = [
  {
    cert_id: 'cert-001-2024',
    path_name: 'Frontend Developer Fundamentals',
    path_category: 'Web Development',
    mastery_level: 'gold',
    score_achieved: 95,
    total_sessions: 12,
    completion_time_minutes: 480,
    issued_at: '2024-03-15T10:30:00Z',
    completion_percent: 100,
    user_name: 'Nguyen Tien Dat',
    user_email: 'user@example.com',
  },
  {
    cert_id: 'cert-002-2024',
    path_name: 'System Design Mastery',
    path_category: 'Architecture',
    mastery_level: 'silver',
    score_achieved: 82,
    total_sessions: 8,
    completion_time_minutes: 360,
    issued_at: '2024-02-20T14:45:00Z',
    completion_percent: 100,
    user_name: 'Nguyen Tien Dat',
    user_email: 'user@example.com',
  },
  {
    cert_id: 'cert-003-2024',
    path_name: 'Behavioral Interview Pro',
    path_category: 'Soft Skills',
    mastery_level: 'bronze',
    score_achieved: 78,
    total_sessions: 5,
    completion_time_minutes: 210,
    issued_at: '2024-01-10T09:00:00Z',
    completion_percent: 100,
    user_name: 'Nguyen Tien Dat',
    user_email: 'user@example.com',
  },
];

const MOCK_BADGES = [
  { badge_id: 'badge-001', name: 'First Interview', description: 'Complete your first interview session', icon: 'star', earned: true, earned_at: '2024-01-05', color: BADGE_ACCENTS.default, criteria: 'Complete 1 interview' },
  { badge_id: 'badge-002', name: 'Week Warrior', description: 'Maintain a 7-day practice streak', icon: 'flame', earned: true, earned_at: '2024-01-12', color: BADGE_ACCENTS.streak, criteria: '7 day streak' },
  { badge_id: 'badge-003', name: 'Century Club', description: 'Complete 100 practice questions', icon: 'trophy', earned: true, earned_at: '2024-02-01', color: BADGE_ACCENTS.progress, criteria: 'Answer 100 questions' },
  { badge_id: 'badge-004', name: 'Speed Demon', description: 'Complete 10 interviews with average response time under 15s', icon: 'zap', earned: false, color: BADGE_ACCENTS.success, criteria: '10 fast interviews' },
  { badge_id: 'badge-005', name: 'Perfect Score', description: 'Achieve 100% on any assessment', icon: 'target', earned: false, color: BADGE_ACCENTS.alert, criteria: 'Score 100%' },
  { badge_id: 'badge-006', name: 'Knowledge Seeker', description: 'Complete 5 different learning paths', icon: 'book', earned: false, color: BADGE_ACCENTS.streak, criteria: '5 learning paths' },
];

function CertificatePreviewModal({ cert, onClose }) {
  const cfg = MASTERY_CONFIG[cert.mastery_level] || MASTERY_CONFIG.bronze;

  const handleDownloadPDF = () => {
    const userName = cert.user_name || 'Valued Learner';
    const pathName = cert.path_name || 'Learning Path';
    const score = cert.score_achieved?.toFixed(0) || 100;
    const sessions = cert.total_sessions || 0;
    const duration = cert.completion_time_minutes ? Math.round(cert.completion_time_minutes / 60) + 'h' : '-';
    const issueDate = new Date(cert.issued_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const sealEmoji = cfg.label === 'Gold' ? '🏆' : cfg.label === 'Silver' ? '🥈' : cfg.label === 'Bronze' ? '🥉' : '⭐';

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Certificate - ${pathName}</title>
          <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Inter', sans-serif; }
            .cert-container {
              width: 800px;
              padding: 40px;
              background: linear-gradient(135deg, #fefefe 0%, #f8f9fa 100%);
              border: 3px solid ${cfg.color};
              position: relative;
              page-break-after: always;
            }
            .cert-container::before {
              content: '';
              position: absolute;
              top: 8px; left: 8px; right: 8px; bottom: 8px;
              border: 1px solid ${cfg.color}40;
              pointer-events: none;
            }
            .cert-header {
              text-align: center;
              padding-bottom: 20px;
              border-bottom: 2px solid ${cfg.color}30;
            }
            .cert-logo {
              font-size: 14px;
              color: #1a4a6e;
              font-weight: 600;
              letter-spacing: 3px;
              text-transform: uppercase;
              margin-bottom: 8px;
            }
            .cert-title {
              font-family: 'Playfair Display', serif;
              font-size: 36px;
              font-weight: 700;
              color: #1e293b;
              margin-bottom: 8px;
            }
            .cert-subtitle {
              font-size: 14px;
              color: #64748b;
              font-style: italic;
            }
            .cert-body {
              text-align: center;
              padding: 40px 20px;
            }
            .cert-presented {
              font-size: 14px;
              color: #64748b;
              margin-bottom: 12px;
            }
            .cert-name {
              font-family: 'Playfair Display', serif;
              font-size: 32px;
              font-weight: 600;
              color: ${cfg.color};
              margin-bottom: 16px;
            }
            .cert-desc {
              font-size: 16px;
              color: #475569;
              max-width: 500px;
              margin: 0 auto 24px;
              line-height: 1.6;
            }
            .cert-path {
              display: inline-block;
              background: ${cfg.bg};
              border: 1px solid ${cfg.color}40;
              padding: 12px 32px;
              border-radius: 50px;
              margin-bottom: 32px;
            }
            .cert-path-title {
              font-size: 18px;
              font-weight: 600;
              color: #1e293b;
            }
            .cert-path-level {
              font-size: 12px;
              color: ${cfg.color};
              font-weight: 500;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .cert-stats {
              display: flex;
              justify-content: center;
              gap: 40px;
              margin-bottom: 32px;
            }
            .cert-stat {
              text-align: center;
            }
            .cert-stat-value {
              font-size: 24px;
              font-weight: 700;
              color: #1e293b;
            }
            .cert-stat-label {
              font-size: 11px;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .cert-footer {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              padding-top: 24px;
              border-top: 1px solid #e2e8f0;
            }
            .cert-date {
              text-align: left;
            }
            .cert-date-label {
              font-size: 10px;
              color: #94a3b8;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .cert-date-value {
              font-size: 14px;
              color: #475569;
            }
            .cert-id {
              text-align: right;
            }
            .cert-id-label {
              font-size: 10px;
              color: #94a3b8;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .cert-id-value {
              font-size: 12px;
              color: #1a4a6e;
              font-family: monospace;
            }
            .cert-seal {
              position: absolute;
              bottom: 60px;
              right: 40px;
              width: 100px;
              height: 100px;
              border-radius: 50%;
              background: ${cfg.bg};
              border: 3px solid ${cfg.color};
              display: flex;
              align-items: center;
              justify-content: center;
              flex-direction: column;
            }
            .cert-seal-text {
              font-size: 10px;
              font-weight: 600;
              color: ${cfg.color};
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .cert-seal-icon {
              font-size: 28px;
            }
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
              .cert-container { width: 100%; border: none; }
            }
          </style>
        </head>
        <body>
          <div class="cert-container">
            <div class="cert-header">
              <div class="cert-logo">AI Interview Platform</div>
              <div class="cert-title">Certificate of Completion</div>
              <div class="cert-subtitle">Excellence in Interview Preparation</div>
            </div>
            <div class="cert-body">
              <div class="cert-presented">This is to certify that</div>
              <div class="cert-name">${userName}</div>
              <div class="cert-desc">has successfully completed the <strong>${pathName}</strong> learning path, demonstrating exceptional dedication and skill mastery.</div>
              <div class="cert-path">
                <div class="cert-path-title">${pathName}</div>
                <div class="cert-path-level">${cfg.label} Level Achievement</div>
              </div>
              <div class="cert-stats">
                <div class="cert-stat">
                  <div class="cert-stat-value">${score}%</div>
                  <div class="cert-stat-label">Score</div>
                </div>
                <div class="cert-stat">
                  <div class="cert-stat-value">${sessions}</div>
                  <div class="cert-stat-label">Sessions</div>
                </div>
                <div class="cert-stat">
                  <div class="cert-stat-value">${duration}</div>
                  <div class="cert-stat-label">Duration</div>
                </div>
              </div>
            </div>
            <div class="cert-footer">
              <div class="cert-date">
                <div class="cert-date-label">Issue Date</div>
                <div class="cert-date-value">${issueDate}</div>
              </div>
              <div class="cert-id">
                <div class="cert-id-label">Certificate ID</div>
                <div class="cert-id-value">${cert.cert_id}</div>
              </div>
            </div>
            <div class="cert-seal">
              <div class="cert-seal-text">Verified</div>
              <div class="cert-seal-icon">${sealEmoji}</div>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-[rgba(12,35,64,0.3)] backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-background rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-auto border border-border-subtle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-background/95 border-b border-border-subtle px-6 py-4 flex items-center justify-between rounded-t-2xl backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-text-primary">Certificate Preview</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-primary/90 transition-colors"
            >
              <Download size={16} />
              Download PDF
            </button>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-text-secondary hover:bg-surface-container transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-8 bg-surface-container-low flex justify-center">
          <div
            style={{
              width: '700px',
              padding: '32px',
              background: 'linear-gradient(135deg, #fefefe 0%, #f8f9fa 100%)',
              border: `3px solid ${cfg.color}`,
              position: 'relative',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <div style={{
              position: 'absolute',
              top: '12px', left: '12px', right: '12px', bottom: '12px',
              border: `1px solid ${cfg.color}40`,
              pointerEvents: 'none',
            }} />

            <div style={{ textAlign: 'center', paddingBottom: '20px', borderBottom: `2px solid ${cfg.color}30` }}>
              <div style={{ fontSize: '12px', color: '#1a4a6e', fontWeight: 600, letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '8px' }}>
                AI Interview Platform
              </div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '32px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
                Certificate of Completion
              </div>
              <div style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic' }}>
                Excellence in Interview Preparation
              </div>
            </div>

            <div style={{ textAlign: 'center', padding: '32px 16px' }}>
              <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '10px' }}>
                This is to certify that
              </div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: '28px', fontWeight: 600, color: cfg.color, marginBottom: '14px' }}>
                {cert.user_name || 'Valued Learner'}
              </div>
              <div style={{ fontSize: '15px', color: '#475569', maxWidth: '450px', margin: '0 auto 20px', lineHeight: 1.6 }}>
                has successfully completed the <strong>{cert.path_name}</strong> learning path, demonstrating exceptional dedication and skill mastery.
              </div>

              <div style={{
                display: 'inline-block',
                background: cfg.bg,
                border: `1px solid ${cfg.color}40`,
                padding: '10px 28px',
                borderRadius: '50px',
                marginBottom: '28px',
              }}>
                <div style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b' }}>{cert.path_name}</div>
                <div style={{ fontSize: '11px', color: cfg.color, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>
                  {cfg.label} Level Achievement
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '36px', marginBottom: '28px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#1e293b' }}>{cert.score_achieved?.toFixed(0) || 100}%</div>
                  <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Score</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#1e293b' }}>{cert.total_sessions || 0}</div>
                  <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Sessions</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '22px', fontWeight: 700, color: '#1e293b' }}>{cert.completion_time_minutes ? `${Math.round(cert.completion_time_minutes / 60)}h` : '-'}</div>
                  <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '2px' }}>Duration</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '20px', borderTop: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Issue Date</div>
                <div style={{ fontSize: '13px', color: '#475569' }}>
                  {new Date(cert.issued_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Certificate ID</div>
                <div style={{ fontSize: '12px', color: '#1a4a6e', fontFamily: 'monospace' }}>{cert.cert_id}</div>
              </div>
            </div>

            <div style={{
              position: 'absolute',
              bottom: '50px',
              right: '36px',
              width: '90px',
              height: '90px',
              borderRadius: '50%',
              background: cfg.bg,
              border: `3px solid ${cfg.color}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
            }}>
              <span style={{ fontSize: '10px', fontWeight: 600, color: cfg.color, textTransform: 'uppercase', letterSpacing: '1px' }}>Verified</span>
              <span style={{ fontSize: '24px' }}>{cfg.label === 'Gold' ? '🏆' : cfg.label === 'Silver' ? '🥈' : cfg.label === 'Bronze' ? '🥉' : '⭐'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CertificateCard({ cert, onRefresh, onPreview }) {
  const cfg = MASTERY_CONFIG[cert.mastery_level] || MASTERY_CONFIG.bronze;
  const Icon = cfg.icon;
  const [downloading, setDownloading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const userName = cert.user_name || 'Valued Learner';
      const pathName = cert.path_name || 'Learning Path';
      const score = cert.score_achieved?.toFixed(0) || 100;
      const sessions = cert.total_sessions || 0;
      const duration = cert.completion_time_minutes ? Math.round(cert.completion_time_minutes / 60) + 'h' : '-';
      const issueDate = new Date(cert.issued_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      const sealEmoji = cfg.label === 'Gold' ? '🏆' : cfg.label === 'Silver' ? '🥈' : cfg.label === 'Bronze' ? '🥉' : '⭐';

      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Certificate - ${pathName}</title>
            <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
            <style>
              * { margin: 0; padding: 0; box-sizing: border-box; }
              body { font-family: 'Inter', sans-serif; }
              .cert-container {
                width: 800px;
                padding: 40px;
                background: linear-gradient(135deg, #fefefe 0%, #f8f9fa 100%);
                border: 3px solid ${cfg.color};
                position: relative;
                page-break-after: always;
              }
              .cert-container::before {
                content: '';
                position: absolute;
                top: 8px; left: 8px; right: 8px; bottom: 8px;
                border: 1px solid ${cfg.color}40;
                pointer-events: none;
              }
              .cert-header {
                text-align: center;
                padding-bottom: 20px;
                border-bottom: 2px solid ${cfg.color}30;
              }
              .cert-logo {
                font-size: 14px;
                color: #1a4a6e;
                font-weight: 600;
                letter-spacing: 3px;
                text-transform: uppercase;
                margin-bottom: 8px;
              }
              .cert-title {
                font-family: 'Playfair Display', serif;
                font-size: 36px;
                font-weight: 700;
                color: #1e293b;
                margin-bottom: 8px;
              }
              .cert-subtitle {
                font-size: 14px;
                color: #64748b;
                font-style: italic;
              }
              .cert-body {
                text-align: center;
                padding: 40px 20px;
              }
              .cert-presented {
                font-size: 14px;
                color: #64748b;
                margin-bottom: 12px;
              }
              .cert-name {
                font-family: 'Playfair Display', serif;
                font-size: 32px;
                font-weight: 600;
                color: ${cfg.color};
                margin-bottom: 16px;
              }
              .cert-desc {
                font-size: 16px;
                color: #475569;
                max-width: 500px;
                margin: 0 auto 24px;
                line-height: 1.6;
              }
              .cert-path {
                display: inline-block;
                background: ${cfg.bg};
                border: 1px solid ${cfg.color}40;
                padding: 12px 32px;
                border-radius: 50px;
                margin-bottom: 32px;
              }
              .cert-path-title {
                font-size: 18px;
                font-weight: 600;
                color: #1e293b;
              }
              .cert-path-level {
                font-size: 12px;
                color: ${cfg.color};
                font-weight: 500;
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              .cert-stats {
                display: flex;
                justify-content: center;
                gap: 40px;
                margin-bottom: 32px;
              }
              .cert-stat {
                text-align: center;
              }
              .cert-stat-value {
                font-size: 24px;
                font-weight: 700;
                color: #1e293b;
              }
              .cert-stat-label {
                font-size: 11px;
                color: #64748b;
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              .cert-footer {
                display: flex;
                justify-content: space-between;
                align-items: flex-end;
                padding-top: 24px;
                border-top: 1px solid #e2e8f0;
              }
              .cert-date {
                text-align: left;
              }
              .cert-date-label {
                font-size: 10px;
                color: #94a3b8;
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              .cert-date-value {
                font-size: 14px;
                color: #475569;
              }
              .cert-id {
                text-align: right;
              }
              .cert-id-label {
                font-size: 10px;
                color: #94a3b8;
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              .cert-id-value {
                font-size: 12px;
                color: #1a4a6e;
                font-family: monospace;
              }
              .cert-seal {
                position: absolute;
                bottom: 60px;
                right: 40px;
                width: 100px;
                height: 100px;
                border-radius: 50%;
                background: ${cfg.bg};
                border: 3px solid ${cfg.color};
                display: flex;
                align-items: center;
                justify-content: center;
                flex-direction: column;
              }
              .cert-seal-text {
                font-size: 10px;
                font-weight: 600;
                color: ${cfg.color};
                text-transform: uppercase;
                letter-spacing: 1px;
              }
              .cert-seal-icon {
                font-size: 28px;
              }
              @media print {
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .cert-container { width: 100%; border: none; }
              }
            </style>
          </head>
          <body>
            <div class="cert-container">
              <div class="cert-header">
                <div class="cert-logo">AI Interview Platform</div>
                <div class="cert-title">Certificate of Completion</div>
                <div class="cert-subtitle">Excellence in Interview Preparation</div>
              </div>
              <div class="cert-body">
                <div class="cert-presented">This is to certify that</div>
                <div class="cert-name">${userName}</div>
                <div class="cert-desc">has successfully completed the <strong>${pathName}</strong> learning path, demonstrating exceptional dedication and skill mastery.</div>
                <div class="cert-path">
                  <div class="cert-path-title">${pathName}</div>
                  <div class="cert-path-level">${cfg.label} Level Achievement</div>
                </div>
                <div class="cert-stats">
                  <div class="cert-stat">
                    <div class="cert-stat-value">${score}%</div>
                    <div class="cert-stat-label">Score</div>
                  </div>
                  <div class="cert-stat">
                    <div class="cert-stat-value">${sessions}</div>
                    <div class="cert-stat-label">Sessions</div>
                  </div>
                  <div class="cert-stat">
                    <div class="cert-stat-value">${duration}</div>
                    <div class="cert-stat-label">Duration</div>
                  </div>
                </div>
              </div>
              <div class="cert-footer">
                <div class="cert-date">
                  <div class="cert-date-label">Issue Date</div>
                  <div class="cert-date-value">${issueDate}</div>
                </div>
                <div class="cert-id">
                  <div class="cert-id-label">Certificate ID</div>
                  <div class="cert-id-value">${cert.cert_id}</div>
                </div>
              </div>
              <div class="cert-seal">
                <div class="cert-seal-text">Verified</div>
                <div class="cert-seal-icon">${sealEmoji}</div>
              </div>
            </div>
            <script>
              window.onload = function() {
                window.print();
                setTimeout(function() { window.close(); }, 500);
              };
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (e) {
      console.error('Download failed:', e);
      alert('Khong the tai xuong. Thu lai.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShareLinkedIn = () => {
    const text = encodeURIComponent(`I just completed "${cert.path_name}" on AI Interview Platform!`);
    const url = encodeURIComponent(`${window.location.origin}/certificates/${cert.cert_id}`);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}&text=${text}`, '_blank', 'noopener');
  };

  const handlePreview = () => {
    setShowPreview(true);
    if (onPreview) onPreview(cert);
  };

  return (
    <>
      {showPreview && <CertificatePreviewModal cert={cert} onClose={() => setShowPreview(false)} />}
      <div className="bg-background rounded-xl border border-border-subtle overflow-hidden transition-all hover:shadow-soft hover:border-primary/20 group">
        <div className="h-2" style={{ background: `linear-gradient(90deg, ${cfg.color} 0%, ${cfg.color}80 100%)` }} />
        <div className="p-5">
          <div className="flex items-start gap-4 mb-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm"
              style={{ backgroundColor: cfg.bg }}
            >
              <Icon size={28} color={cfg.color} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-body-lg font-semibold text-text-primary truncate" style={{ fontFamily: 'var(--font-display)' }}>
                {cert.path_name || 'Learning Path Certificate'}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                {cert.path_category && (
                  <span className="px-2 py-0.5 rounded-full bg-surface-container text-body-xs text-text-secondary capitalize">
                    {cert.path_category}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 rounded-full text-body-xs font-medium"
                  style={{ backgroundColor: cfg.bg, color: cfg.color }}
                >
                  {cfg.label}
                </span>
              </div>
            </div>
          </div>

          <div
            className="grid grid-cols-3 gap-3 mb-4 p-3 rounded-lg bg-gradient-to-br from-surface-container-low to-surface cursor-pointer hover:from-primary/5 hover:to-surface-container transition-all border border-transparent hover:border-primary/20"
            onClick={handlePreview}
          >
            <div className="text-center">
              <div className="text-h3 font-bold" style={{ color: cfg.color }}>
                {cert.score_achieved?.toFixed(0) || cert.completion_percent?.toFixed(0) || 100}%
              </div>
              <div className="text-[10px] text-text-secondary mt-0.5">Score</div>
            </div>
            <div className="text-center">
              <div className="text-h3 font-bold text-text-primary">
                {cert.total_sessions || 0}
              </div>
              <div className="text-[10px] text-text-secondary mt-0.5">Sessions</div>
            </div>
            <div className="text-center">
              <div className="text-body-sm font-semibold text-text-primary">
                {cert.completion_time_minutes ? `${Math.round(cert.completion_time_minutes / 60)}h` : '-'}
              </div>
              <div className="text-[10px] text-text-secondary mt-0.5">Duration</div>
            </div>
            <div className="col-span-3 text-center mt-1">
              <span className="text-[10px] text-primary flex items-center justify-center gap-1">
                <Eye size={10} /> Preview certificate
              </span>
            </div>
          </div>

          <div className="text-body-xs text-text-secondary mb-4 flex items-center gap-2">
            <CheckCircle2 size={14} className="text-success" />
            Issued on {new Date(cert.issued_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex-1 py-2.5 px-4 rounded-lg bg-primary text-on-primary text-body-sm font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {downloading ? <Loader size={14} className="animate-spin" /> : <Download size={14} />}
              Download PDF
            </button>
            <button
              onClick={handlePreview}
              className="py-2.5 px-3 rounded-lg border border-border-subtle text-text-primary flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
              title="Preview"
            >
              <Eye size={14} />
            </button>
            <button
              onClick={handleShareLinkedIn}
              className="py-2.5 px-3 rounded-lg border border-border-subtle text-text-primary flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
              title="Share on LinkedIn"
            >
              <ExternalLink size={14} />
            </button>
          </div>

          <div className="mt-3 px-3 py-2 rounded-lg bg-surface-container text-body-xs text-text-secondary flex items-center gap-2">
            <span className="material-symbols-outlined text-[14px] text-success">verified</span>
            Certificate ID: <span className="font-mono text-primary">{cert.cert_id}</span>
          </div>
        </div>
      </div>
    </>
  );
}

function BadgeCard({ badge }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`bg-background rounded-xl border overflow-hidden transition-all cursor-pointer ${
        badge.earned ? 'border-primary/30 hover:border-primary' : 'border-border-subtle opacity-60'
      }`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="p-4 flex items-center gap-4">
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center"
          style={{
            background: badge.earned ? `${badge.color || '#1a4a6e'}20` : 'var(--surface-container)',
            border: `2px solid ${badge.earned ? (badge.color || '#1a4a6e') : 'var(--border-light)'}`,
          }}
        >
          <Award size={20} color={badge.earned ? (badge.color || '#1a4a6e') : 'var(--text-tertiary)'} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-body-md font-medium text-on-surface truncate">{badge.name}</h4>
          <p className="text-body-xs text-text-secondary truncate">{badge.description}</p>
        </div>
        {badge.earned && (
          <span className="px-2 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
            EARNED
          </span>
        )}
        <span className="material-symbols-outlined text-text-secondary">
          {expanded ? 'expand_less' : 'expand_more'}
        </span>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-0">
          <div className="p-3 rounded-lg bg-surface-container text-body-sm text-text-secondary">
            {badge.criteria && <p><strong>Criteria:</strong> {badge.criteria}</p>}
            {badge.earned_at && <p className="mt-1"><strong>Earned:</strong> {new Date(badge.earned_at).toLocaleDateString()}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CertificatesPage() {
  const navigate = useNavigate();
  const [certs, setCerts] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('certificates');
  const [searchQuery, setSearchQuery] = useState('');
  const [showEligibleBanner, setShowEligibleBanner] = useState(false);
  const [generatingCert, setGeneratingCert] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [certRes, badgeRes] = await Promise.allSettled([
        getGamificationCertificates(),
        getGamificationEarnedBadges(),
      ]);
      
      if (certRes.status === 'fulfilled') {
        const certData = Array.isArray(certRes.value) ? certRes.value : [];
        if (certData.length > 0) {
          setCerts(certData);
        } else {
          setCerts(MOCK_CERTIFICATES);
        }
      } else {
        setCerts(MOCK_CERTIFICATES);
      }
      
      if (badgeRes.status === 'fulfilled') {
        const badgeData = Array.isArray(badgeRes.value) ? badgeRes.value : [];
        if (badgeData.length > 0) {
          setBadges(badgeData);
        } else {
          setBadges(MOCK_BADGES);
        }
      } else {
        setBadges(MOCK_BADGES);
      }

      const earnedBadges = MOCK_BADGES.filter(b => b.earned);
      if (MOCK_CERTIFICATES.length === 0 && earnedBadges.length > 0) {
        setShowEligibleBanner(true);
      }
    } catch (err) {
      console.error('Certificates load error:', err);
      setCerts(MOCK_CERTIFICATES);
      setBadges(MOCK_BADGES);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCertificate = async (badge) => {
    setGeneratingCert(true);
    try {
      await generateGamificationCertificate({ path_id: badge.path_id });
      await loadData();
      setShowEligibleBanner(false);
    } catch (e) {
      console.error('Failed to generate certificate:', e);
    } finally {
      setGeneratingCert(false);
    }
  };

  const filteredCerts = certs.filter(cert =>
    (cert.path_name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBadges = badges.filter(badge =>
    badge.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (badge.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const earnedBadges = filteredBadges.filter(b => b.earned);
  const lockedBadges = filteredBadges.filter(b => !b.earned);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-primary/20" />
            <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          </div>
          <span className="text-body-lg text-text-secondary">Loading your achievements...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {selectedCert && (
        <CertificatePreviewModal cert={selectedCert} onClose={() => setSelectedCert(null)} />
      )}
      <div className="min-h-screen bg-background">
        <header className="bg-surface border-b border-border-subtle sticky top-0 z-10 backdrop-blur-md bg-surface/80">
          <div className="max-w-6xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                >
                  <ArrowLeft size={20} />
                </button>
                <div>
                  <h1 className="text-h3 font-display font-bold text-on-surface">Certificates & Badges</h1>
                  <p className="text-body-sm text-text-secondary">
                    Your interview achievements and progress
                  </p>
                </div>
              </div>

              <div className="hidden md:flex items-center gap-6">
                <div className="relative">
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white">{certs.length}</span>
                  </div>
                  <div className="text-center">
                    <GraduationCap size={24} className="text-primary mx-auto mb-1" />
                    <div className="text-[10px] text-text-secondary uppercase tracking-wider">Certificates</div>
                  </div>
                </div>
                <div className="w-px h-10 bg-border-subtle" />
                <div className="relative">
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white">{earnedBadges.length}</span>
                  </div>
                  <div className="text-center">
                    <Award size={24} className="text-success mx-auto mb-1" />
                    <div className="text-[10px] text-text-secondary uppercase tracking-wider">Badges</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setTab('certificates')}
              className={`px-5 py-2.5 rounded-xl text-body-sm font-medium transition-all flex items-center gap-2 ${
                tab === 'certificates'
                  ? 'bg-primary text-on-primary shadow-sm shadow-primary/25'
                  : 'bg-surface-container text-text-secondary hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <GraduationCap size={16} />
              Certificates ({certs.length})
            </button>
            <button
              onClick={() => setTab('badges')}
              className={`px-5 py-2.5 rounded-xl text-body-sm font-medium transition-all flex items-center gap-2 ${
                tab === 'badges'
                  ? 'bg-primary text-on-primary shadow-sm shadow-primary/25'
                  : 'bg-surface-container text-text-secondary hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <Award size={16} />
              Badges ({earnedBadges.length}/{badges.length})
            </button>

            <div className="ml-auto relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2.5 bg-surface-container rounded-xl text-body-sm text-on-surface placeholder:text-text-secondary border border-transparent focus:border-primary focus:outline-none w-48 transition-colors"
              />
            </div>
          </div>

          {authError && (
            <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/30 flex items-center gap-4">
              <AlertTriangle size={24} className="text-error" />
              <div className="flex-1">
                <h3 className="text-body-md font-semibold text-on-surface">Authentication Required</h3>
                <p className="text-body-sm text-text-secondary">
                  Please log in to view your certificates and badges.
                </p>
              </div>
              <button
                onClick={() => navigate('/auth')}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-body-sm font-medium hover:bg-primary/90 transition-colors"
              >
                Log In
              </button>
            </div>
          )}

          {showEligibleBanner && tab === 'certificates' && (
            <div className="mb-6 p-4 rounded-xl bg-surface-container-low border border-primary/15 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <GraduationCap size={24} className="text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-body-md font-semibold text-on-surface">You're eligible for a certificate!</h3>
                <p className="text-body-sm text-text-secondary">
                  You've completed all requirements. Generate your certificate now.
                </p>
              </div>
              <button
                onClick={() => {
                  const badge = badges.find(b => b.earned);
                  if (badge) handleGenerateCertificate(badge);
                }}
                disabled={generatingCert}
                className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-body-sm font-medium flex items-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
              >
                {generatingCert ? <Loader size={14} className="animate-spin" /> : null}
                Generate Certificate
              </button>
            </div>
          )}

          {tab === 'certificates' && (
            <>
              {filteredCerts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredCerts.map(cert => (
                    <CertificateCard
                      key={cert.cert_id}
                      cert={cert}
                      onRefresh={loadData}
                      onPreview={() => setSelectedCert(cert)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 bg-surface-container-low rounded-xl">
                  <div className="w-20 h-20 rounded-full bg-surface-container mx-auto flex items-center justify-center mb-4">
                    <GraduationCap size={40} className="text-text-secondary" />
                  </div>
                  <h3 className="text-h3 font-display font-semibold text-on-surface mb-2">No certificates yet</h3>
                  <p className="text-body-md text-text-secondary max-w-md mx-auto mb-6">
                    Complete learning paths and pass assessments to earn your first certificate.
                  </p>
                  <button
                    onClick={() => navigate('/learning-paths')}
                    className="px-6 py-3 rounded-xl bg-primary text-on-primary font-medium hover:bg-primary/90 transition-colors inline-flex items-center gap-2 shadow-sm"
                  >
                    Explore Learning Paths
                    <span className="material-symbols-outlined">arrow_forward</span>
                  </button>
                </div>
              )}
            </>
          )}

          {tab === 'badges' && (
            <>
              {earnedBadges.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-body-sm font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Star size={14} className="text-warning" /> Earned ({earnedBadges.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {earnedBadges.map(badge => (
                      <BadgeCard key={badge.badge_id} badge={badge} />
                    ))}
                  </div>
                </div>
              )}

              {lockedBadges.length > 0 && (
                <div>
                  <h3 className="text-body-sm font-semibold text-text-secondary uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Trophy size={14} className="text-text-secondary" /> Locked ({lockedBadges.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {lockedBadges.map(badge => (
                      <BadgeCard key={badge.badge_id} badge={badge} />
                    ))}
                  </div>
                </div>
              )}

              {filteredBadges.length === 0 && (
                <div className="text-center py-20 bg-surface-container-low rounded-xl">
                  <div className="w-20 h-20 rounded-full bg-surface-container mx-auto flex items-center justify-center mb-4">
                    <Award size={40} className="text-text-secondary" />
                  </div>
                  <h3 className="text-h3 font-display font-semibold text-on-surface mb-2">No badges found</h3>
                  <p className="text-body-md text-text-secondary">
                    {searchQuery ? 'Try a different search term.' : 'Keep practicing to earn badges!'}
                  </p>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}
