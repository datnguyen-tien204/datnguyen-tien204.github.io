/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createMomoPayment, getMomoPaymentStatus, getMomoQrImageUrl, getMySubscription, getToken } from '../../services/api';
import { PLAN_LIMITS, isWithinLimit } from '../../utils/planLimits';

export { PLAN_LIMITS, isWithinLimit };

const PLANS = [
  {
    id: 'free',
    label: 'Free',
    price: 0,
    color: '#94a3b8',
    bg: 'linear-gradient(135deg, #64748b 0%, #94a3b8 100%)',
    practiceLimit: 5,
    lessonLimit: 5,
    zenLimit: 5,
    isFree: true,
    features: [
      '5 lượt luyện tập / tháng',
      '5 bài giảng mở khoá',
      '5 Zen Interview / tháng',
      'Trải nghiệm cơ bản',
    ],
  },
  {
    id: 'basic',
    label: 'Basic',
    price: 99000,
    color: '#64748b',
    bg: 'linear-gradient(135deg, #475569 0%, #64748b 100%)',
    practiceLimit: 15,
    lessonLimit: 15,
    zenLimit: 15,
    features: [
      '15 lượt luyện tập / tháng',
      '15 bài giảng mở khoá',
      '15 Zen Interview / tháng',
      'Phản hồi chi tiết',
      'Cải thiện cơ bản',
    ],
  },
  {
    id: 'pro',
    label: 'Pro',
    price: 249000,
    color: '#1a4a6e',
    bg: 'linear-gradient(135deg, #0c2340 0%, #1a4a6e 60%, #2d8a9e 100%)',
    practiceLimit: 35,
    lessonLimit: 35,
    zenLimit: 35,
    featured: true,
    features: [
      '35 lượt luyện tập / tháng',
      '35 bài giảng mở khoá',
      '35 Zen Interview / tháng',
      'Phản hồi chi tiết',
      'Gợi ý cải thiện chuyên sâu',
    ],
  },
  {
    id: 'ultra',
    label: 'Ultra',
    price: 399000,
    color: '#0e7490',
    bg: 'linear-gradient(135deg, #155e75 0%, #0e7490 100%)',
    practiceLimit: 75,
    lessonLimit: 75,
    zenLimit: 75,
    features: [
      '75 lượt luyện tập / tháng',
      '75 bài giảng mở khoá',
      '75 Zen Interview / tháng',
      'Phản hồi chi tiết',
      'Gợi ý cải thiện chuyên sâu',
    ],
  },
  {
    id: 'max',
    label: 'Max',
    price: 540000,
    color: '#7c3aed',
    bg: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 100%)',
    practiceLimit: null,
    lessonLimit: null,
    zenLimit: null,
    features: [
      'Không giới hạn luyện tập',
      'Không giới hạn bài giảng',
      'Không giới hạn Zen Interview',
      'Phản hồi chi tiết',
      'Gợi ý cải thiện chuyên sâu',
    ],
  },
];

const BILLING = [
  { id: 'monthly',   label: 'Hàng tháng', months: 1,  discount: 0  },
  { id: 'quarterly', label: '3 tháng',    months: 3,  discount: 10 },
  { id: 'biannual',  label: '6 tháng',    months: 6,  discount: 20 },
  { id: 'annual',    label: 'Hàng năm',   months: 12, discount: 40 },
];

const COMPARE_ROWS = [
  { feature: 'Lượt luyện tập / tháng',    free: '5', basic: '15', pro: '35', ultra: '75', max: '∞' },
  { feature: 'Bài giảng mở khoá',         free: '5', basic: '15', pro: '35', ultra: '75', max: '∞' },
  { feature: 'Zen Interview / tháng',     free: '5', basic: '15', pro: '35', ultra: '75', max: '∞' },
  { feature: 'Phản hồi chi tiết',         free: false, basic: true,     pro: true,  ultra: true, max: true },
  { feature: 'Gợi ý cải thiện chuyên sâu', free: false, basic: 'Cơ bản', pro: true,  ultra: true, max: true },
  { feature: 'Ưu tiên hỗ trợ',            free: false, basic: false,    pro: true,  ultra: true, max: true },
];

function fmt(n) { return 'đ' + n.toLocaleString('vi-VN'); }
function totalFor(plan, billing) { return Math.round(plan.price * billing.months * (100 - billing.discount) / 100); }
function tierLabel(tier) { return PLANS.find(p => p.id === tier)?.label || (tier ? tier.charAt(0).toUpperCase() + tier.slice(1) : 'Free'); }
function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function limitText(n) { return n === null ? 'Không giới hạn' : String(n); }

// ── Step 1: Plan Selection ───────────────────────────────────────────────────
function PlanSelection({ onSelect }) {
  const [selectedPlan, setSelectedPlan] = useState('pro');
  const [selectedBilling, setSelectedBilling] = useState('monthly');
  const plan = PLANS.find(p => p.id === selectedPlan) || PLANS[1];
  const billing = BILLING.find(b => b.id === selectedBilling) || BILLING[0];

  return (
    <div style={{ fontFamily: "'Be Vietnam Pro', sans-serif", background: 'var(--bg-primary)', minHeight: '100vh' }}>

      {/* ── Hero ── */}
      <div style={{
        background: 'linear-gradient(135deg, #0c2340 0%, #1a4a6e 55%, #2d8a9e 100%)',
        padding: '60px 24px 80px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: '-80px', right: '-80px', width: '400px', height: '400px',
          background: 'radial-gradient(circle, rgba(45,138,158,0.35) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute', bottom: '-60px', left: '20%', width: '320px', height: '320px',
          background: 'radial-gradient(circle, rgba(26,74,110,0.5) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '640px', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '99px', padding: '6px 16px', marginBottom: '20px',
            color: 'rgba(255,255,255,0.9)', fontSize: '11px', fontWeight: 700,
            letterSpacing: '0.8px', textTransform: 'uppercase',
          }}>
            <span className="material-symbols-outlined" style={{ fontSize: '15px' }}>workspace_premium</span>
            Nâng cấp tài khoản
          </div>
          <h1 style={{
            fontSize: '36px', fontWeight: 800, color: 'white',
            lineHeight: 1.2, marginBottom: '16px', letterSpacing: '-0.5px',
          }}>
            Chọn gói phù hợp<br />với hành trình của bạn
          </h1>
          <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.72)', lineHeight: 1.6 }}>
            Luyện tập mỗi ngày với lộ trình cá nhân hóa — giới hạn rõ ràng theo từng gói.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '0 24px 80px' }}>

        {/* ── Billing Toggle ── */}
        <div style={{
          display: 'flex', justifyContent: 'center', marginTop: '-22px', marginBottom: '40px',
          position: 'relative', zIndex: 2,
        }}>
          <div style={{
            display: 'inline-flex', background: 'var(--bg-card)', borderRadius: '16px',
            padding: '6px', boxShadow: '0 8px 32px rgba(12,35,64,0.12)',
            border: '1px solid var(--border-light)', gap: '4px',
          }}>
            {BILLING.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBilling(b.id)}
                style={{
                  padding: '10px 18px', borderRadius: '10px', border: 'none', cursor: 'pointer',
                  fontSize: '13px', fontWeight: 700, transition: 'all 0.2s ease',
                  display: 'flex', alignItems: 'center', gap: '6px',
                  background: selectedBilling === b.id ? '#1a4a6e' : 'transparent',
                  color: selectedBilling === b.id ? 'white' : 'var(--text-secondary)',
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                }}
              >
                {b.label}
                {b.discount > 0 && (
                  <span style={{
                    background: selectedBilling === b.id ? 'rgba(255,255,255,0.2)' : 'rgba(16,185,129,0.12)',
                    color: selectedBilling === b.id ? 'white' : '#059669',
                    fontSize: '10px', fontWeight: 800, padding: '2px 6px',
                    borderRadius: '99px',
                  }}>-{b.discount}%</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Plan Cards ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '14px',
          marginBottom: '56px',
        }}>
          {PLANS.map(item => {
            const isSelected = selectedPlan === item.id;
            const total = item.isFree ? 0 : totalFor(item, billing);
            const perMonth = (!item.isFree && billing.months > 1) ? Math.round(total / billing.months) : total;

            return (
              <div
                key={item.id}
                onClick={() => !item.isFree && setSelectedPlan(item.id)}
                style={{
                  borderRadius: '20px', overflow: 'hidden',
                  cursor: item.isFree ? 'default' : 'pointer',
                  border: isSelected ? `2px solid ${item.color}` : '2px solid var(--border-light)',
                  background: 'var(--bg-card)',
                  boxShadow: isSelected
                    ? `0 16px 40px ${item.color}25`
                    : '0 4px 16px rgba(12,35,64,0.06)',
                  transform: isSelected ? 'translateY(-6px)' : 'none',
                  transition: 'all 0.25s ease',
                  position: 'relative',
                  opacity: item.isFree ? 0.82 : 1,
                }}
              >
                {item.featured && (
                  <div style={{
                    position: 'absolute', top: '16px', right: '16px', zIndex: 2,
                    background: 'white', color: item.color, fontSize: '10px', fontWeight: 800,
                    padding: '3px 10px', borderRadius: '99px', letterSpacing: '0.4px',
                    textTransform: 'uppercase', boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                  }}>
                    Phổ biến
                  </div>
                )}

                {/* Gradient header */}
                <div style={{
                  background: item.bg, padding: '24px 20px 20px',
                  position: 'relative', overflow: 'hidden',
                }}>
                  <div style={{
                    position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px',
                    background: 'rgba(255,255,255,0.08)', borderRadius: '50%',
                    pointerEvents: 'none',
                  }} />
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {item.label}
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: 'white', lineHeight: 1, marginBottom: '4px' }}>
                    {item.isFree ? 'Miễn phí' : fmt(perMonth)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>
                    {item.isFree ? 'Mãi mãi' : (billing.months > 1 ? `/ tháng (tổng ${fmt(total)})` : '/ tháng')}
                  </div>
                  {!item.isFree && billing.discount > 0 && (
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', textDecoration: 'line-through', marginTop: '2px' }}>
                      {fmt(item.price * billing.months)}
                    </div>
                  )}
                </div>

                {/* Feature list */}
                <div style={{ padding: '20px' }}>
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontWeight: 600, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                      Quyền lợi
                    </div>
                    {item.features.map((f, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                        <div style={{
                          width: '18px', height: '18px', borderRadius: '50%', flexShrink: 0,
                          background: `${item.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          marginTop: '1px',
                        }}>
                          <span className="material-symbols-outlined" style={{ fontSize: '11px', color: item.color, fontVariationSettings: "'FILL' 1" }}>check</span>
                        </div>
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{f}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    style={{
                      width: '100%', padding: '11px', borderRadius: '10px',
                      border: item.isFree ? `1.5px solid ${item.color}40` : (isSelected ? 'none' : `1.5px solid ${item.color}40`),
                      background: item.isFree ? `${item.color}12` : (isSelected ? item.color : 'transparent'),
                      color: item.isFree ? item.color : (isSelected ? 'white' : item.color),
                      fontSize: '13px', fontWeight: 700,
                      cursor: item.isFree ? 'default' : 'pointer',
                      transition: 'all 0.2s', fontFamily: "'Be Vietnam Pro', sans-serif",
                    }}
                    disabled={item.isFree}
                  >
                    {item.isFree ? 'Gói hiện tại (miễn phí)' : (isSelected ? 'Đã chọn' : 'Chọn gói này')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── CTA ── */}
        <div style={{ textAlign: 'center', marginBottom: '56px' }}>
          {!plan.isFree && (
          <button
            onClick={() => onSelect({ ...plan, billing, total: totalFor(plan, billing) })}
            style={{
              background: 'linear-gradient(135deg, #1a4a6e 0%, #2d8a9e 100%)',
              color: 'white', border: 'none', borderRadius: '16px',
              padding: '16px 48px', fontSize: '16px', fontWeight: 800,
              cursor: 'pointer', boxShadow: '0 8px 28px rgba(26,74,110,0.35)',
              transition: 'all 0.2s', fontFamily: "'Be Vietnam Pro', sans-serif",
              display: 'inline-flex', alignItems: 'center', gap: '10px',
            }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>payments</span>
            Thanh toán bằng MoMo — {fmt(totalFor(plan, billing))}
          </button>
          )}
          <div style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '16px', color: '#059669' }}>verified_user</span>
            Bảo đảm hoàn tiền trong 7 ngày
          </div>
        </div>

        {/* ── Guarantee ── */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '64px',
        }}>
          {[
            { icon: 'shield', title: 'Hoàn tiền 7 ngày', desc: 'Không hài lòng? Chúng tôi hoàn lại toàn bộ, không câu hỏi.', color: '#059669' },
            { icon: 'lock', title: 'Thanh toán an toàn', desc: 'Mọi giao dịch qua MoMo được mã hoá và bảo mật tuyệt đối.', color: '#1a4a6e' },
            { icon: 'devices', title: '1 thiết bị / tài khoản', desc: 'Tài khoản chỉ đăng nhập trên một thiết bị tại một thời điểm.', color: '#7c3aed' },
          ].map(g => (
            <div key={g.title} style={{
              background: 'var(--bg-card)', border: '1px solid var(--border-light)',
              borderRadius: '16px', padding: '24px', display: 'flex', gap: '16px', alignItems: 'flex-start',
            }}>
              <div style={{
                width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                background: `${g.color}12`, display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span className="material-symbols-outlined" style={{ color: g.color, fontSize: '22px', fontVariationSettings: "'FILL' 1" }}>{g.icon}</span>
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{g.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{g.desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Comparison Table ── */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'center', marginBottom: '32px' }}>
            So sánh các gói
          </h2>
          <div style={{ background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-light)', overflow: 'hidden', boxShadow: '0 4px 24px rgba(12,35,64,0.07)' }}>
            {/* Header row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr repeat(5, 1fr)', background: 'var(--bg-secondary)' }}>
              <div style={{ padding: '18px 24px', fontSize: '12px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tính năng</div>
              {PLANS.map(p => ({ label: p.label, color: p.color })).map(col => (
                <div key={col.label} style={{ padding: '18px 12px', textAlign: 'center' }}>
                  <div style={{
                    display: 'inline-block', fontSize: '11px', fontWeight: 800,
                    color: col.color, textTransform: 'uppercase', letterSpacing: '0.5px',
                    borderBottom: `2px solid ${col.color}40`, paddingBottom: '2px',
                  }}>
                    {col.label}
                  </div>
                </div>
              ))}
            </div>

            {COMPARE_ROWS.map((row, i) => (
              <div
                key={i}
                style={{
                  display: 'grid', gridTemplateColumns: '1.6fr repeat(5, 1fr)',
                  borderTop: '1px solid var(--border-light)',
                  background: i % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-secondary)',
                }}
              >
                <div style={{ padding: '16px 24px', fontSize: '14px', color: 'var(--text-primary)', fontWeight: 500 }}>{row.feature}</div>
                {['free', 'basic', 'pro', 'ultra', 'max'].map((key, ki) => {
                  const val = row[key];
                  const planColor = key === 'free' ? '#94a3b8' : PLANS.find(p => p.id === key)?.color;
                  return (
                    <div key={key} style={{ padding: '16px 12px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {val === true ? (
                        <span className="material-symbols-outlined" style={{ fontSize: '18px', color: planColor, fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      ) : val === false ? (
                        <span style={{ color: 'var(--text-tertiary)', fontSize: '18px', lineHeight: 1 }}>—</span>
                      ) : (
                        <span style={{ fontSize: '13px', fontWeight: 700, color: val === '∞' ? planColor : 'var(--text-primary)' }}>{val}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step 2: Checkout ─────────────────────────────────────────────────────────
function CheckoutPage({ plan, onBack, onSuccess }) {
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [momoPayment, setMomoPayment] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('');
  const [phone, setPhone] = useState('');

  const total = plan.total - (promoApplied ? Math.round(plan.total * 0.05) : 0);
  const discount = promoApplied ? Math.round(plan.total * 0.05) : 0;
  const qrImageUrl = momoPayment?.order_id ? getMomoQrImageUrl(momoPayment.order_id, getToken()) : '';

  useEffect(() => {
    if (!momoPayment?.order_id) return undefined;
    let cancelled = false;
    let attempts = 0;
    const poll = async () => {
      try {
        const tx = await getMomoPaymentStatus(momoPayment.order_id);
        if (cancelled) return;
        setPaymentStatus(tx?.status || 'pending');
        if (tx?.status === 'paid') { onSuccess(plan); return; }
        if (tx?.status === 'failed') { setPaymentError('Giao dịch MoMo không thành công. Vui lòng tạo lại.'); return; }
      } catch { if (!cancelled) setPaymentStatus('pending'); }
      attempts += 1;
      if (!cancelled && attempts < 120) window.setTimeout(poll, 2000);
    };
    setPaymentStatus('pending');
    const timer = window.setTimeout(poll, 800);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [momoPayment?.order_id, onSuccess, plan]);

  const handlePromo = async () => {
    if (!promoCode.trim()) return;
    setPromoLoading(true); setPromoError('');
    await new Promise(r => setTimeout(r, 900));
    promoCode.toUpperCase() === 'DEMO2025' ? setPromoApplied(true) : setPromoError('Mã giảm giá không hợp lệ hoặc đã hết hạn.');
    setPromoLoading(false);
  };

  const handlePay = async () => {
    setIsProcessing(true); setPaymentError('');
    try {
      const payment = await createMomoPayment({ tier: plan.id, billing_cycle: plan.billing.id });
      if (payment?.momo_enabled) { setMomoPayment(payment); setPaymentStatus('pending'); return; }
      throw new Error('MoMo chưa khả dụng. Vui lòng thử lại sau.');
    } catch (err) {
      setPaymentError(err.message || 'Không tạo được giao dịch MoMo.');
    } finally { setIsProcessing(false); }
  };

  const planData = PLANS.find(p => p.id === plan.id) || PLANS[1];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      {/* Left - Order summary */}
      <div style={{ width: '42%', background: 'var(--bg-secondary)', padding: '40px', display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-light)' }}>
        <button
          onClick={onBack}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600, marginBottom: '32px', fontFamily: "'Be Vietnam Pro', sans-serif" }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_back</span> Quay lại
        </button>

        <div style={{ background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-light)', padding: '28px', boxShadow: '0 4px 24px rgba(12,35,64,0.07)', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
            <img style={{ width: '40px', height: '40px', borderRadius: '12px', objectFit: 'contain', border: '1px solid var(--border-light)' }} src="/InterviewAI_Logo.png" alt="InterviewAI" />
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>InterviewAI</div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>Thanh toán an toàn qua MoMo</div>
            </div>
          </div>

          {/* Plan badge */}
          <div style={{ background: planData.bg, borderRadius: '14px', padding: '18px', marginBottom: '20px' }}>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>Gói đăng ký</div>
            <div style={{ fontSize: '22px', fontWeight: 800, color: 'white' }}>InterviewAI {plan.label}</div>
            <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', marginTop: '4px' }}>Thanh toán {plan.billing.label.toLowerCase()}</div>
          </div>

          {/* Line items */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'var(--bg-secondary)', borderRadius: '10px', marginBottom: '8px' }}>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>Gói {plan.label}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>{limitText(planData.practiceLimit)} lượt / tháng</div>
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{fmt(plan.total)}</div>
          </div>

          {promoApplied && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'rgba(5,150,105,0.07)', border: '1px solid rgba(5,150,105,0.2)', borderRadius: '10px', marginBottom: '8px' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#059669' }}>Mã DEMO2025</div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '2px' }}>Giảm 5%</div>
              </div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: '#059669' }}>-{fmt(discount)}</div>
            </div>
          )}

          {/* Promo code */}
          <div style={{ background: 'var(--bg-secondary)', borderRadius: '12px', padding: '12px', marginTop: '8px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                value={promoCode}
                onChange={e => { setPromoCode(e.target.value); setPromoError(''); }}
                placeholder="Nhập mã giảm giá"
                disabled={promoApplied}
                style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', color: 'var(--text-primary)', outline: 'none', fontFamily: "'Be Vietnam Pro', sans-serif" }}
              />
              <button
                onClick={handlePromo}
                disabled={promoApplied || promoLoading}
                style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', background: promoApplied ? '#059669' : 'var(--text-primary)', color: 'white', fontSize: '13px', fontWeight: 700, cursor: promoApplied ? 'default' : 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif", whiteSpace: 'nowrap' }}
              >
                {promoApplied ? '✓' : promoLoading ? '...' : 'Áp dụng'}
              </button>
            </div>
            {promoError && <p style={{ marginTop: '8px', fontSize: '12px', color: '#dc2626' }}>{promoError}</p>}
            {!promoApplied && !promoError && <p style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-tertiary)' }}>Mã thử: DEMO2025</p>}
          </div>

          {/* Total */}
          <div style={{ borderTop: '1px solid var(--border-light)', marginTop: '20px', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>Tổng thanh toán</span>
            <span style={{ fontSize: '28px', fontWeight: 800, color: planData.color }}>{fmt(total)}</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-light)', padding: '16px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          <span className="material-symbols-outlined" style={{ color: '#059669', fontSize: '20px', marginTop: '1px', fontVariationSettings: "'FILL' 1" }}>verified_user</span>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Gói của bạn được kích hoạt ngay sau khi MoMo xác nhận thanh toán. Trang này tự động cập nhật sau mỗi 2 giây.
          </p>
        </div>
      </div>

      {/* Right - MoMo Payment */}
      <div style={{ flex: 1, background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
        <div style={{ width: '100%', maxWidth: '380px' }}>
          <div style={{ background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-light)', padding: '32px', boxShadow: '0 8px 32px rgba(12,35,64,0.08)' }}>
            {!momoPayment ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: '#ae2070', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                    <span className="material-symbols-outlined" style={{ color: 'white', fontSize: '28px', fontVariationSettings: "'FILL' 1" }}>payments</span>
                  </div>
                  <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Thanh toán MoMo</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>Tạo giao dịch để quét QR hoặc mở ứng dụng MoMo.</p>
                </div>
                <div style={{ display: 'flex', border: '2px solid #ae2070', borderRadius: '12px', overflow: 'hidden', marginBottom: '16px' }}>
                  <div style={{ padding: '12px 14px', background: 'rgba(174,32,112,0.06)', borderRight: '1px solid rgba(174,32,112,0.2)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>🇻🇳</span>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>+84</span>
                  </div>
                  <input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="0912 345 678"
                    style={{ flex: 1, padding: '12px 14px', fontSize: '14px', color: 'var(--text-primary)', background: 'transparent', border: 'none', outline: 'none', fontFamily: "'Be Vietnam Pro', sans-serif" }}
                  />
                </div>
                <button
                  onClick={handlePay}
                  disabled={isProcessing}
                  style={{ width: '100%', padding: '14px', background: '#ae2070', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: 800, cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: isProcessing ? 0.7 : 1, fontFamily: "'Be Vietnam Pro', sans-serif", marginBottom: '12px' }}
                >
                  {isProcessing ? 'Đang tạo giao dịch...' : `Tạo QR MoMo — ${fmt(total)}`}
                </button>
                {paymentError && <p style={{ textAlign: 'center', fontSize: '13px', color: '#dc2626' }}>{paymentError}</p>}
              </>
            ) : (
              <div>
                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: '40px', color: '#ae2070' }}>qr_code_2</span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '10px 0 6px' }}>Quét QR MoMo</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Mở MoMo, quét mã và xác nhận thanh toán. Trang tự động cập nhật.</p>
                </div>
                {momoPayment.qr_code_url ? (
                  <div style={{ margin: '0 auto 16px', width: '220px', background: 'white', borderRadius: '16px', border: '1px solid var(--border-light)', padding: '12px' }}>
                    <img style={{ width: '100%', borderRadius: '8px' }} src={qrImageUrl} alt="MoMo QR" />
                  </div>
                ) : (
                  <div style={{ background: 'var(--bg-secondary)', borderRadius: '12px', padding: '16px', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    Dùng nút bên dưới để mở cổng thanh toán MoMo.
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'rgba(174,32,112,0.06)', border: '1px solid rgba(174,32,112,0.15)', borderRadius: '99px', padding: '8px 16px', marginBottom: '16px', fontSize: '13px', fontWeight: 700, color: '#ae2070' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ae2070', animation: 'pulse 1.5s infinite' }} />
                  {paymentStatus === 'paid' ? 'Đã thanh toán' : 'Đang chờ xác nhận MoMo...'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {momoPayment.deeplink && (
                    <a href={momoPayment.deeplink} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: '#ae2070', color: 'white', borderRadius: '12px', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>open_in_new</span>Mở app MoMo
                    </a>
                  )}
                  {momoPayment.pay_url && (
                    <a href={momoPayment.pay_url} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: 'transparent', border: '1px solid var(--border-medium)', color: 'var(--text-primary)', borderRadius: '12px', fontSize: '14px', fontWeight: 700, textDecoration: 'none' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>payments</span>Mở trang MoMo
                    </a>
                  )}
                  <button onClick={() => setMomoPayment(null)} style={{ padding: '12px', background: 'transparent', border: '1px solid var(--border-light)', borderRadius: '12px', fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
                    Tạo giao dịch mới
                  </button>
                </div>
                <div style={{ marginTop: '16px', background: 'var(--bg-secondary)', borderRadius: '12px', padding: '14px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span>Mã giao dịch</span><strong style={{ color: 'var(--text-primary)', wordBreak: 'break-all', textAlign: 'right', maxWidth: '60%' }}>{momoPayment.order_id}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Số tiền</span><strong style={{ color: 'var(--text-primary)' }}>{fmt(momoPayment.amount || total)}</strong>
                  </div>
                  {paymentError && <div style={{ marginTop: '10px', color: '#dc2626' }}>{paymentError}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step 3: Success ──────────────────────────────────────────────────────────
function SuccessPage({ plan, onRestart }) {
  const planData = PLANS.find(p => p.id === plan?.id) || PLANS[1];
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      <div style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(5,150,105,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', boxShadow: '0 0 0 12px rgba(5,150,105,0.06)' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '40px', color: '#059669', fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        </div>
        <h1 style={{ fontSize: '30px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>Đăng ký thành công!</h1>
        <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '32px' }}>
          Chào mừng bạn gia nhập InterviewAI <strong>{plan?.label}</strong>. Quyền hạn mức được kích hoạt ngay lập tức.
        </p>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '20px', padding: '24px', marginBottom: '32px', textAlign: 'left' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: planData.color, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '16px' }}>Giới hạn gói của bạn</div>
          {[
            { icon: 'fitness_center', label: 'Luyện tập / tháng', value: limitText(planData.practiceLimit) },
            { icon: 'menu_book', label: 'Bài giảng / tháng', value: limitText(planData.lessonLimit) },
            { icon: 'psychology', label: 'Zen Interview / tháng', value: limitText(planData.zenLimit) },
          ].map(row => (
            <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'var(--bg-secondary)', borderRadius: '10px', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="material-symbols-outlined" style={{ fontSize: '18px', color: planData.color }}>{row.icon}</span>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{row.label}</span>
              </div>
              <strong style={{ fontSize: '15px', color: planData.color }}>{row.value}</strong>
            </div>
          ))}
        </div>
        <button
          onClick={onRestart}
          style={{ background: planData.bg, color: 'white', border: 'none', borderRadius: '14px', padding: '16px 40px', fontSize: '16px', fontWeight: 800, cursor: 'pointer', boxShadow: `0 8px 24px ${planData.color}30`, fontFamily: "'Be Vietnam Pro', sans-serif" }}
        >
          Bắt đầu luyện tập ngay →
        </button>
      </div>
    </div>
  );
}

// ── Current Subscription ─────────────────────────────────────────────────────
function CurrentSubscriptionPage({ subscription, onUpgrade }) {
  const currentTier = subscription?.tier || 'free';
  const planData = PLANS.find(p => p.id === currentTier);
  const billingLabel = BILLING.find(b => b.id === subscription?.billing_cycle)?.label || subscription?.billing_cycle || 'Miễn phí';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      {/* Header */}
      <div style={{ background: planData?.bg || 'linear-gradient(135deg, #0c2340, #1a4a6e)', padding: '48px 40px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '-60px', right: '-60px', width: '340px', height: '340px', background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: '900px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '99px', padding: '5px 14px', marginBottom: '16px', fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px', fontVariationSettings: "'FILL' 1" }}>verified</span>
            Gói đang hoạt động
          </div>
          <h1 style={{ fontSize: '34px', fontWeight: 800, color: 'white', marginBottom: '8px' }}>InterviewAI {tierLabel(currentTier)}</h1>
          <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.7)' }}>Quản lý gói hiện tại, hạn sử dụng và quyền lợi đi kèm.</p>
        </div>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 40px 60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '24px' }}>
          {/* Plan details */}
          <div style={{ background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-light)', padding: '28px', boxShadow: '0 4px 24px rgba(12,35,64,0.07)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-light)', paddingBottom: '20px', marginBottom: '20px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>Gói hiện tại</div>
                <div style={{ fontSize: '36px', fontWeight: 800, color: planData?.color || 'var(--text-primary)' }}>{tierLabel(currentTier)}</div>
              </div>
              <div style={{ background: subscription?.status === 'active' ? 'rgba(5,150,105,0.1)' : 'var(--bg-secondary)', borderRadius: '12px', padding: '10px 16px', textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '2px' }}>Trạng thái</div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: subscription?.status === 'active' ? '#059669' : 'var(--text-secondary)' }}>
                  {subscription?.status === 'active' ? 'Đang hoạt động' : 'Không hoạt động'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', borderBottom: '1px solid var(--border-light)', paddingBottom: '20px', marginBottom: '20px' }}>
              {[
                { label: 'Chu kỳ thanh toán', value: billingLabel },
                { label: 'Ngày hết hạn', value: formatDate(subscription?.expires_at) },
                { label: 'Số tiền đã thanh toán', value: fmt(Number(subscription?.price_paid || 0)) },
              ].map(item => (
                <div key={item.label}>
                  <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>{item.label}</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{item.value}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>Giới hạn sử dụng</div>
            {[
              { label: 'Lượt luyện tập / tháng', value: limitText(planData?.practiceLimit ?? 0) },
              { label: 'Bài giảng mở khoá', value: limitText(planData?.lessonLimit ?? 0) },
              { label: 'Zen Interview / tháng', value: limitText(planData?.zenLimit ?? 0) },
            ].map(row => (
              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: '10px', marginBottom: '8px' }}>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{row.label}</span>
                <strong style={{ fontSize: '15px', color: planData?.color || 'var(--text-primary)' }}>{row.value}</strong>
              </div>
            ))}
          </div>

          {/* Upgrade prompt */}
          <div style={{ background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-light)', padding: '28px', boxShadow: '0 4px 24px rgba(12,35,64,0.07)', display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>Nâng cấp thêm</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '24px', flex: 1 }}>
              Chuyển lên Ultra hoặc Max khi cần thêm lượt luyện tập và bài giảng. Gói mới kích hoạt ngay sau khi MoMo xác nhận thanh toán.
            </p>
            {PLANS.filter(p => p.id !== currentTier).map(p => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'var(--bg-secondary)', borderRadius: '10px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: p.bg }} />
                  <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{p.label}</span>
                </div>
                <span style={{ fontSize: '13px', color: p.color, fontWeight: 700 }}>{limitText(p.practiceLimit)} lượt</span>
              </div>
            ))}
            <button
              onClick={onUpgrade}
              style={{ marginTop: '16px', width: '100%', padding: '14px', background: 'linear-gradient(135deg, #1a4a6e, #2d8a9e)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '14px', fontWeight: 800, cursor: 'pointer', fontFamily: "'Be Vietnam Pro', sans-serif" }}
            >
              Xem gói cao hơn →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
export default function Upgrade() {
  const navigate = useNavigate();
  const [step, setStep] = useState('plans');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getMySubscription()
      .then(data => { if (!cancelled) setSubscription(data); })
      .catch(() => { if (!cancelled) setSubscription(null); })
      .finally(() => { if (!cancelled) setLoadingSubscription(false); });
    return () => { cancelled = true; };
  }, []);

  if (loadingSubscription) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', border: '3px solid #1a4a6e', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (step === 'plans' && subscription?.status === 'active' && subscription?.tier && subscription.tier !== 'free') {
    return <CurrentSubscriptionPage subscription={subscription} onUpgrade={() => setStep('catalog')} />;
  }
  if (step === 'plans' || step === 'catalog') {
    return <PlanSelection onSelect={plan => { setSelectedPlan(plan); setStep('checkout'); }} />;
  }
  if (step === 'checkout') {
    return <CheckoutPage plan={selectedPlan} onBack={() => setStep('plans')} onSuccess={plan => { setSelectedPlan(plan); setStep('success'); }} />;
  }
  return <SuccessPage plan={selectedPlan} onRestart={() => navigate('/subscription')} />;
}
