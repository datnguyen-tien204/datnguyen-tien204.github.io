import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Users, BookOpen, GraduationCap, TrendingUp,
  Loader, Star, Award, CheckCircle, AlertTriangle,
  ChevronUp, ChevronDown, UserPlus, Shield,
} from 'lucide-react';
import AppShell from '../../components/AppShell';
import { getAdminOverview, getAdminPaths, getAdminUsers, promoteToInstructor, getAdminNotifications, createAdminNotification, deleteAdminNotification } from '../../services/api';

function getInitials(value) {
  return (value || '?')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', marginBottom: '8px' }}>
            {title}
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color }}>
            {value ?? '—'}
          </div>
          {subtitle && (
            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
              {subtitle}
            </div>
          )}
        </div>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '12px',
          background: `${color}20`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Icon size={24} color={color} />
        </div>
      </div>
    </div>
  );
}

function TopInstructorsTable({ instructors }) {
  if (!instructors || instructors.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
        Chưa có dữ liệu giảng viên.
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
            <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Giảng viên</th>
            <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Khóa học</th>
            <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Học viên</th>
            <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Đánh giá</th>
          </tr>
        </thead>
        <tbody>
          {instructors.slice(0, 5).map((inst, idx) => (
            <tr key={inst.user_id || idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'var(--gradient-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'white',
                    flexShrink: 0,
                  }}>
                    {inst.avatar_url ? (
                      <img src={inst.avatar_url} alt={inst.name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      getInitials(inst.name)
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {inst.name}
                    </div>
                    {inst.title && (
                      <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                        {inst.title}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
                {inst.courses_count ?? 0}
              </td>
              <td style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
                {inst.students_count ?? 0}
              </td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Star size={14} color="#f59e0b" fill="#f59e0b" />
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {inst.rating ? inst.rating.toFixed(1) : '—'}
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UserManagementTable({ users, onPromote }) {
  const [promoting, setPromoting] = useState(null);

  if (!users || users.length === 0) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
        Chưa có dữ liệu người dùng.
      </div>
    );
  }

  const handlePromote = async (userId) => {
    setPromoting(userId);
    try {
      await promoteToInstructor(userId);
      onPromote(userId);
    } catch (err) {
      alert(err.message || 'Failed to promote user');
    } finally {
      setPromoting(null);
    }
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
            <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Người dùng</th>
            <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Vai trò</th>
            <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user, idx) => (
            <tr key={user.id || idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
              <td style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: 'var(--gradient-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'white',
                    flexShrink: 0,
                  }}>
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                      getInitials(user.full_name || user.email)
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {user.full_name || '—'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      {user.email}
                    </div>
                  </div>
                </div>
              </td>
              <td style={{ padding: '12px' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {user.is_admin && (
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '99px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}>
                      Admin
                    </span>
                  )}
                  {user.is_instructor && (
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '99px',
                      background: 'rgba(99, 102, 241, 0.1)',
                      color: 'var(--primary)',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}>
                      Giảng viên
                    </span>
                  )}
                  {!user.is_admin && !user.is_instructor && (
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: '99px',
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-tertiary)',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}>
                      Học viên
                    </span>
                  )}
                </div>
              </td>
              <td style={{ padding: '12px', textAlign: 'center' }}>
                {!user.is_admin && !user.is_instructor && (
                  <button
                    className="btn btn-secondary"
                    onClick={() => handlePromote(user.id)}
                    disabled={promoting === user.id}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    {promoting === user.id ? (
                      <Loader size={12} className="spin" />
                    ) : (
                      <>
                        <UserPlus size={12} />
                        <span style={{ marginLeft: '4px' }}>Nâng cấp</span>
                      </>
                    )}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [paths, setPaths] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  // Notifications state
  const [notifList, setNotifList] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'info' });
  const [notifSending, setNotifSending] = useState(false);
  const [notifError, setNotifError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeTab === 'notifications') loadNotifications();
  }, [activeTab]);

  const loadNotifications = async () => {
    setNotifLoading(true);
    try {
      const data = await getAdminNotifications();
      setNotifList(Array.isArray(data) ? data : []);
    } catch {
      setNotifList([]);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleCreateNotif = async () => {
    if (!notifForm.title.trim() || !notifForm.message.trim()) {
      setNotifError('Vui lòng điền tiêu đề và nội dung.');
      return;
    }
    setNotifSending(true);
    setNotifError('');
    try {
      const created = await createAdminNotification(notifForm);
      setNotifList((prev) => [created, ...prev]);
      setNotifForm({ title: '', message: '', type: 'info' });
    } catch {
      setNotifError('Gửi thông báo thất bại. Thử lại.');
    } finally {
      setNotifSending(false);
    }
  };

  const handleDeleteNotif = async (id) => {
    if (!window.confirm('Xoá thông báo này?')) return;
    await deleteAdminNotification(id).catch(() => {});
    setNotifList((prev) => prev.filter((n) => n.notification_id !== id));
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewData, pathsData, usersData] = await Promise.all([
        getAdminOverview().catch(() => null),
        getAdminPaths().catch(() => []),
        getAdminUsers().catch(() => []),
      ]);
      setOverview(overviewData);
      setPaths(Array.isArray(pathsData) ? pathsData : (pathsData.paths || []));
      setUsers(Array.isArray(usersData) ? usersData : (usersData.users || []));
    } catch (err) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handlePromoteSuccess = (userId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, is_instructor: true } : u
      )
    );
  };

  const tabs = [
    { id: 'overview', label: 'Tổng quan' },
    { id: 'paths', label: 'Learning Paths' },
    { id: 'users', label: 'Người dùng' },
    { id: 'notifications', label: 'Thông báo' },
  ];

  return (
    <AppShell active="admin" topEyebrow="Admin Dashboard">
      <div style={{ marginBottom: '20px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={16} />
          <span>Dashboard</span>
        </button>
      </div>

      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 800, margin: '0 0 8px', color: 'var(--text-primary)' }}>
          Admin Dashboard
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
          Quản lý và theo dõi hoạt động của nền tảng.
        </p>
      </div>

      {error && (
        <div className="badge badge-error" style={{ display: 'block', padding: '12px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '40vh' }}>
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Loader size={18} className="spin" />
            <span>Đang tải dữ liệu admin...</span>
          </div>
        </div>
      ) : (
        <>
          <div style={{
            display: 'flex',
            gap: '6px',
            marginBottom: '24px',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '0',
          }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '10px 20px',
                  border: 'none',
                  background: 'none',
                  color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
                  marginBottom: '-1px',
                  transition: 'all 0.2s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}>
                <StatCard
                  title="Tổng người dùng"
                  value={overview?.total_users ?? overview?.users_count}
                  icon={Users}
                  color="#1a4a6e"
                />
                <StatCard
                  title="Tổng khóa học"
                  value={overview?.total_courses ?? overview?.courses_count}
                  icon={BookOpen}
                  color="#ec4899"
                />
                <StatCard
                  title="Tổng Learning Paths"
                  value={overview?.total_paths ?? overview?.paths_count}
                  icon={GraduationCap}
                  color="#10b981"
                />
                <StatCard
                  title="Tổng đăng ký"
                  value={overview?.total_enrollments ?? overview?.enrollments_count}
                  icon={TrendingUp}
                  color="#f59e0b"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                <div className="card" style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 16px' }}>
                    Giảng viên hàng đầu
                  </h3>
                  <TopInstructorsTable instructors={overview?.top_instructors || []} />
                </div>

                <div className="card" style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 16px' }}>
                    Thống kê nhanh
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                      { label: 'Học viên hoạt động', value: overview?.active_students, icon: Users, color: '#1a4a6e' },
                      { label: 'Tỷ lệ hoàn thành TB', value: overview?.avg_completion_rate != null ? `${Math.round(overview.avg_completion_rate)}%` : null, icon: TrendingUp, color: '#10b981' },
                      { label: 'Đánh giá TB', value: overview?.avg_rating != null ? overview.avg_rating.toFixed(1) : null, icon: Star, color: '#f59e0b' },
                      { label: 'Chứng chỉ đã cấp', value: overview?.certificates_issued, icon: Award, color: '#ec4899' },
                    ].map((item, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px',
                        background: 'var(--bg-secondary)',
                        borderRadius: '8px',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <item.icon size={18} color={item.color} />
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{item.label}</span>
                        </div>
                        <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {item.value ?? '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'paths' && (
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 16px' }}>
                Learning Paths
              </h3>
              {paths.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                        <th style={{ padding: '12px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Path</th>
                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Bài học</th>
                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Người dùng</th>
                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Hoàn thành</th>
                        <th style={{ padding: '12px', textAlign: 'center', fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)' }}>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paths.slice(0, 10).map((path, idx) => (
                        <tr key={path.path_id || idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '12px' }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {path.name || path.path_name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                              {path.category}
                            </div>
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
                            {path.total_lessons ?? path.lessons_count ?? 0}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
                            {path.users_count ?? 0}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
                            {path.completed_count ?? 0}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center' }}>
                            <button
                              className="btn btn-secondary"
                              onClick={() => navigate(`/learning-paths/${path.path_id}`)}
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                            >
                              Xem
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                  Chưa có Learning Paths nào.
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Quản lý người dùng
                </h3>
                <div style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>
                  Tổng: {users.length} người dùng
                </div>
              </div>
              <UserManagementTable users={users} onPromote={handlePromoteSuccess} />
            </div>
          )}

          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Create form */}
              <div className="card" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: '#1a4a6e' }}>add_alert</span>
                  Tạo thông báo mới
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: 6 }}>
                        Tiêu đề
                      </label>
                      <input
                        type="text"
                        value={notifForm.title}
                        onChange={(e) => setNotifForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="Nhập tiêu đề thông báo..."
                        style={{
                          width: '100%', padding: '10px 14px', borderRadius: 10,
                          border: '1.5px solid var(--border-light)', fontSize: 14,
                          color: 'var(--text-primary)', outline: 'none',
                          fontFamily: 'inherit', background: 'var(--bg-secondary)',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                    <div style={{ width: 140 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: 6 }}>
                        Loại
                      </label>
                      <select
                        value={notifForm.type}
                        onChange={(e) => setNotifForm((f) => ({ ...f, type: e.target.value }))}
                        style={{
                          width: '100%', padding: '10px 14px', borderRadius: 10,
                          border: '1.5px solid var(--border-light)', fontSize: 14,
                          color: 'var(--text-primary)', background: 'var(--bg-secondary)',
                          fontFamily: 'inherit', outline: 'none',
                        }}
                      >
                        <option value="info">Info</option>
                        <option value="success">Success</option>
                        <option value="warning">Warning</option>
                        <option value="error">Error</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: 6 }}>
                      Nội dung
                    </label>
                    <textarea
                      value={notifForm.message}
                      onChange={(e) => setNotifForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="Nhập nội dung thông báo..."
                      rows={3}
                      style={{
                        width: '100%', padding: '10px 14px', borderRadius: 10,
                        border: '1.5px solid var(--border-light)', fontSize: 14,
                        color: 'var(--text-primary)', outline: 'none', resize: 'vertical',
                        fontFamily: 'inherit', background: 'var(--bg-secondary)',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                  {notifError && (
                    <div style={{ fontSize: 13, color: '#ef4444', padding: '8px 12px', background: '#fef2f2', borderRadius: 8 }}>
                      {notifError}
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      onClick={handleCreateNotif}
                      disabled={notifSending}
                      style={{
                        padding: '10px 24px', borderRadius: 10, border: 'none',
                        background: notifSending ? '#94a3b8' : 'linear-gradient(135deg,#1a4a6e,#2d8a9e)',
                        color: 'white', fontSize: 14, fontWeight: 700,
                        cursor: notifSending ? 'not-allowed' : 'pointer',
                        display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit',
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>send</span>
                      {notifSending ? 'Đang gửi...' : 'Gửi thông báo'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Notifications list */}
              <div className="card" style={{ padding: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    Thông báo đã gửi ({notifList.length})
                  </h3>
                  <button
                    onClick={loadNotifications}
                    style={{
                      fontSize: 13, color: '#1a4a6e', background: 'none', border: 'none',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontFamily: 'inherit', fontWeight: 600,
                    }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span>
                    Làm mới
                  </button>
                </div>

                {notifLoading && (
                  <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                    Đang tải...
                  </div>
                )}

                {!notifLoading && notifList.length === 0 && (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 40, display: 'block', marginBottom: 10, opacity: 0.4 }}>notifications_off</span>
                    Chưa có thông báo nào
                  </div>
                )}

                {!notifLoading && notifList.map((n) => {
                  const typeColors = { info: '#1d4ed8', success: '#15803d', warning: '#b45309', error: '#b91c1c' };
                  const typeBg = { info: '#eff6ff', success: '#f0fdf4', warning: '#fffbeb', error: '#fef2f2' };
                  const color = typeColors[n.type] ?? typeColors.info;
                  const bg = typeBg[n.type] ?? typeBg.info;
                  return (
                    <div key={n.notification_id} style={{
                      display: 'flex', alignItems: 'flex-start', gap: '12px',
                      padding: '14px 0', borderBottom: '1px solid var(--border-light)',
                    }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%', background: color,
                        flexShrink: 0, marginTop: 6,
                      }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <span style={{
                            fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99,
                            background: bg, color,
                            textTransform: 'uppercase', letterSpacing: '0.3px',
                          }}>{n.type}</span>
                          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</span>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{n.message}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>
                          {n.created_at ? new Date(n.created_at).toLocaleString('vi-VN') : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteNotif(n.notification_id)}
                        style={{
                          padding: '6px', borderRadius: 8, border: 'none',
                          background: 'none', cursor: 'pointer', color: '#94a3b8',
                          flexShrink: 0,
                        }}
                        title="Xoá thông báo"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
