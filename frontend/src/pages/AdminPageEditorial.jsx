import { createElement, useEffect, useMemo, useState } from 'react';
import { CalendarDays, FileText, Loader, Search, Shield, Sparkles, Users } from 'lucide-react';
import { getAdminUsers } from '../services/api';
import AppShell, { PageIntro } from '../components/PlainShell';

function getInitials(name) {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function Stat({ icon, label, value }) {
  return (
    <div className="paper-accent">
      {createElement(icon, { size: 18, color: 'var(--gold)' })}
      <div className="stat-stack__label" style={{ marginTop: 10 }}>{label}</div>
      <div className="stat-stack__value" style={{ fontSize: '2rem' }}>{value}</div>
    </div>
  );
}

export default function AdminPageEditorial() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    getAdminUsers()
      .then((data) => active && setUsers(Array.isArray(data) ? data : []))
      .catch((err) => active && setError(err.message || 'Không tải được danh sách người dùng'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((user) => user.is_admin).length;
    const cvUploaded = users.filter((user) => Boolean(user.cv_filename)).length;
    const withRole = users.filter((user) => Boolean(user.target_role)).length;
    return { total, admins, cvUploaded, withRole };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((user) =>
      [user.full_name, user.email, user.target_role, user.location]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle)),
    );
  }, [query, users]);

  return (
    <AppShell active="admin" searchPlaceholder="Tìm user, email hoặc target role...">
      <PageIntro
        eyebrow="Administrative Console"
        title="Quản lý người dùng"
        subtitle="Phần admin cũ đã được thay bằng một bảng điều khiển cùng visual system với toàn bộ app: nhẹ hơn, sáng hơn, nhưng vẫn giữ nguyên dữ liệu người dùng từ backend."
      />

      <section className="fade-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 24 }}>
        <Stat icon={Users} label="Tổng người dùng" value={stats.total} />
        <Stat icon={Shield} label="Admin" value={stats.admins} />
        <Stat icon={FileText} label="Đã upload CV" value={stats.cvUploaded} />
        <Stat icon={Sparkles} label="Có target role" value={stats.withRole} />
      </section>

      <section className="paper-accent fade-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
          <div>
            <span className="eyebrow">User Directory</span>
            <h3 style={{ margin: '0.45rem 0 0', fontFamily: 'var(--font-serif)', fontSize: '1.85rem' }}>
              {filteredUsers.length} / {users.length} tài khoản
            </h3>
          </div>
          <label className="app-search" style={{ minWidth: 320 }}>
            <Search size={16} color="var(--subtle)" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tên, email, role hoặc địa điểm" />
          </label>
        </div>

        {loading ? (
          <div className="paper-muted" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Loader size={16} className="spin" />
            <span>Đang tải dữ liệu MySQL...</span>
          </div>
        ) : error ? (
          <div className="tag tag-red">{error}</div>
        ) : filteredUsers.length === 0 ? (
          <div className="paper-muted">Không có người dùng phù hợp.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="editorial-table">
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Email</th>
                  <th>Vai trò</th>
                  <th>CV</th>
                  <th>Admin</th>
                  <th>Ngày tạo</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.user_id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--gold), var(--gold-strong))',
                            display: 'grid',
                            placeItems: 'center',
                            color: '#fff',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                          }}
                        >
                          {getInitials(user.full_name || user.email)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{user.full_name || 'Chưa đặt tên'}</div>
                          <div className="section-copy" style={{ marginTop: 4, fontSize: '0.9rem' }}>{user.location || 'Chưa có địa điểm'}</div>
                        </div>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>{user.target_role || '—'}</td>
                    <td>{user.cv_filename ? <span className="tag tag-green">{user.cv_filename}</span> : <span className="tag">Chưa upload</span>}</td>
                    <td>{user.is_admin ? <span className="tag tag-blue">Admin</span> : <span className="tag">User</span>}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CalendarDays size={14} color="var(--subtle)" />
                        <span>{formatDate(user.created_at)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
