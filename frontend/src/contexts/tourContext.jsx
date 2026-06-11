/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import GuidedTour from '../components/avatar/GuidedTour';

// ── Fallback tour shown when no page registers its own steps ──────────────────
const SIDEBAR_STEPS = [
  {
    selector: 'a[href="/dashboard"]',
    title: 'Dashboard',
    description: 'Trang tổng quan: theo dõi tiến độ, xem lịch phỏng vấn và các gợi ý cá nhân hoá của bạn.',
    placement: 'right',
  },
  {
    selector: 'a[href="/learning-paths"]',
    title: 'Learning Paths',
    description: 'Khám phá lộ trình học được thiết kế bởi chuyên gia — từ lập trình đến quản trị kinh doanh.',
    placement: 'right',
  },
  {
    selector: 'a[href="/zen-interview/setup"]',
    title: 'Zen Interview',
    description: 'Phỏng vấn thực tế không có gợi ý. Kiểm tra kỹ năng của bạn trong điều kiện giống thật nhất.',
    placement: 'right',
  },
  {
    selector: 'a[href="/notes"]',
    title: 'Ghi chú',
    description: 'Lưu lại những điểm quan trọng trong quá trình học để ôn tập sau.',
    placement: 'right',
  },
  {
    selector: 'a[href="/forum"]',
    title: 'Diễn đàn',
    description: 'Thảo luận với cộng đồng, đặt câu hỏi và chia sẻ kinh nghiệm phỏng vấn.',
    placement: 'right',
  },
  {
    selector: 'a[href="/quiz"]',
    title: 'Quiz',
    description: 'Kiểm tra kiến thức nhanh với bộ câu hỏi trắc nghiệm theo chủ đề.',
    placement: 'right',
  },
  {
    selector: 'a[href="/subscription"]',
    title: 'Nâng cấp gói',
    description: 'Xem các gói dịch vụ để mở khoá thêm lượt luyện tập, bài giảng và phỏng vấn Zen mỗi tháng.',
    placement: 'right',
  },
  {
    selector: 'header input[type="text"]',
    title: 'Tìm kiếm',
    description: 'Tìm kiếm lộ trình, bài học hoặc chủ đề bạn quan tâm một cách nhanh chóng.',
    placement: 'bottom',
  },
  {
    selector: 'header button[title="Thông báo"]',
    title: 'Thông báo',
    description: 'Nhận các thông báo mới nhất từ hệ thống — cập nhật tính năng, sự kiện và tin tức quan trọng.',
    placement: 'bottom',
  },
];

const TourContext = createContext(null);

export function TourProvider({ children }) {
  const [pageSteps, setPageSteps] = useState([]);
  const [active, setActive] = useState(false);

  const activeSteps = pageSteps.length > 0 ? pageSteps : SIDEBAR_STEPS;

  const registerSteps = useCallback((steps) => {
    setPageSteps(Array.isArray(steps) ? steps : []);
  }, []);

  const startTour = useCallback(() => {
    if (activeSteps.length > 0) setActive(true);
  }, [activeSteps]);

  const endTour = useCallback(() => setActive(false), []);

  return (
    <TourContext.Provider value={{ registerSteps, startTour, endTour, hasSteps: activeSteps.length > 0 }}>
      {children}
      {active && <GuidedTour steps={activeSteps} onClose={endTour} />}
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error('useTour must be used inside TourProvider');
  return ctx;
}

/**
 * Call this hook inside any page component to register page-specific tour steps.
 * Steps are automatically cleared when the component unmounts.
 *
 * @param {Array} steps - Array of { selector, title, description, placement } objects
 */
export function useRegisterTour(steps) {
  const { registerSteps } = useTour();
  useEffect(() => {
    registerSteps(steps);
    return () => registerSteps([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
