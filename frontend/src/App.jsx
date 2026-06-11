import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/authContext';
import { SubscriptionProvider } from './contexts/subscriptionContext';
import { ThemeProvider } from './contexts/themeContext.jsx';
import { I18nProvider } from './contexts/i18nContext.jsx';
import { TourProvider } from './contexts/tourContext.jsx';

// ── Legacy Pages (editorial style) ──────────────────────────────────────────
import AuthPage from './pages/AuthPageEditorial';
import HomePage from './pages/HomePageEditorial';
import LearningPathsPage from './pages/LearningPathsPage';
import CourseDetailPage from './pages/CourseDetailPage';
import LearningPathLessonPage from './pages/LearningPathLessonPage';
import LessonPracticePage from './pages/LessonPracticePage';
import BlogPage from './pages/BlogPageEditorial';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';

// ── Avatar Pages (new UI) ────────────────────────────────────────────────────
import MainLayout from './components/avatar/MainLayout';
import ContentLayout from './components/avatar/ContentLayout';
import AvatarDashboard from './pages/avatar/Dashboard';
import AvatarPracticeSession from './pages/avatar/PracticeSession';
import AvatarExperienceDetail from './pages/avatar/ExperienceDetail';
import AvatarPreparePractice from './pages/avatar/PreparePractice';
import AvatarZenSetup from './pages/avatar/ZenSetup';
import AvatarZenSession from './pages/avatar/ZenSession';
import AvatarZenReport from './pages/avatar/ZenReport';
import AvatarZenMeetPage from './pages/avatar/ZenMeetPage';
import AvatarZenTextPage from './pages/avatar/ZenTextPage';
import AvatarUpgrade from './pages/avatar/Upgrade';
import AvatarProfile from './pages/avatar/Profile';
import SearchPage from './pages/avatar/Search';
import NotesPage from './pages/avatar/Notes';
import ForumPage from './pages/avatar/Forum';
import QuizPage from './pages/avatar/Quiz';

import './styles/global.css';
import './styles/avatar.css';

// ── Route Guards ─────────────────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 32, height: 32, borderRadius: '50%', border: '3px solid var(--primary)', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }} />
    </div>
  );
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

// ── App Routes ───────────────────────────────────────────────────────────────
function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* ── Public ─────────────────────────────────────────────────────── */}
      <Route path="/" element={<HomePage />} />
      <Route path="/blog" element={<BlogPage />} />
      <Route path="/auth" element={user ? <Navigate to="/dashboard" /> : <AuthPage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      {/* ── Avatar Layout (sidebar) ─────────────────────────────────────── */}
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<ProtectedRoute><AvatarDashboard /></ProtectedRoute>} />
        <Route path="/explore" element={<ProtectedRoute><Navigate to="/learning-paths" replace /></ProtectedRoute>} />
        <Route path="/learning-paths" element={<ProtectedRoute><LearningPathsPage useShell={false} /></ProtectedRoute>} />
        <Route path="/course/:pathId" element={<ProtectedRoute><CourseDetailPage /></ProtectedRoute>} />
<Route path="/search" element={<ProtectedRoute><SearchPage /></ProtectedRoute>} />
        <Route path="/notes" element={<ProtectedRoute><NotesPage /></ProtectedRoute>} />
        <Route path="/forum" element={<ProtectedRoute><ForumPage /></ProtectedRoute>} />
        <Route path="/quiz" element={<ProtectedRoute><QuizPage /></ProtectedRoute>} />
        <Route path="/subscription" element={<ProtectedRoute><AvatarUpgrade /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><AvatarProfile /></ProtectedRoute>} />
      </Route>

      {/* ── Full-screen Lesson Page (no layout wrapper) ────────────────── */}
      <Route path="/learning-paths/:pathId/lesson/:lessonId/practice/:stage" element={<ProtectedRoute><LessonPracticePage /></ProtectedRoute>} />
      <Route path="/learning-paths/:pathId/lesson/:lessonId" element={<ProtectedRoute><LearningPathLessonPage /></ProtectedRoute>} />

      {/* ── Avatar Content Layout (no sidebar) ──────────────────────────── */}
      <Route element={<ContentLayout />}>
        <Route path="/experience/:id" element={<ProtectedRoute><AvatarExperienceDetail /></ProtectedRoute>} />
        <Route path="/experience/:id/prepare" element={<ProtectedRoute><AvatarPreparePractice /></ProtectedRoute>} />
        <Route path="/practice/session" element={<ProtectedRoute><AvatarPracticeSession /></ProtectedRoute>} />
        <Route path="/zen-interview/setup" element={<ProtectedRoute><AvatarZenSetup /></ProtectedRoute>} />
        <Route path="/zen-interview/session" element={<ProtectedRoute><AvatarZenSession /></ProtectedRoute>} />
        <Route path="/zen-meet-interview/:sessionId" element={<ProtectedRoute><AvatarZenMeetPage /></ProtectedRoute>} />
        <Route path="/zen-text-interview/:sessionId" element={<ProtectedRoute><AvatarZenTextPage /></ProtectedRoute>} />
        <Route path="/zen-interview/report" element={<ProtectedRoute><AvatarZenReport /></ProtectedRoute>} />
        <Route path="/upgrade" element={<ProtectedRoute><AvatarUpgrade /></ProtectedRoute>} />
      </Route>

      {/* ── Catch-all ─────────────────────────────────────────────────── */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <BrowserRouter>
          <AuthProvider>
            <SubscriptionProvider>
              <TourProvider>
                <AppRoutes />
              </TourProvider>
            </SubscriptionProvider>
          </AuthProvider>
        </BrowserRouter>
      </I18nProvider>
    </ThemeProvider>
  );
}
