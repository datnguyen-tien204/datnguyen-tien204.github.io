import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Play, Clock, BarChart3, BookOpen, CheckCircle, XCircle, X, TrendingUp } from 'lucide-react';
import {
  getQuizBanks,
  getQuizHistory,
  getQuizStats,
  startQuizAttempt,
  submitQuizAnswer,
  submitQuizAttempt,
  getQuizAttemptReview,
} from '../../services/api';

const MOCK_QUIZ_BANKS = [
  {
    id: '1',
    name: 'React Fundamentals',
    description: 'Test your knowledge of React basics, hooks, and best practices.',
    question_count: 25,
    time_limit: 15,
    difficulty: 'intermediate',
    category: 'Frontend',
    attempts: 3,
    best_score: 85,
    icon: 'code',
  },
  {
    id: '2',
    name: 'System Design Basics',
    description: 'Essential system design concepts for interview preparation.',
    question_count: 20,
    time_limit: 20,
    difficulty: 'advanced',
    category: 'System Design',
    attempts: 2,
    best_score: 72,
    icon: 'architecture',
  },
  {
    id: '3',
    name: 'JavaScript Patterns',
    description: 'Common JavaScript design patterns and their use cases.',
    question_count: 15,
    time_limit: 10,
    difficulty: 'beginner',
    category: 'Frontend',
    attempts: 5,
    best_score: 95,
    icon: 'javascript',
  },
  {
    id: '4',
    name: 'Python Data Structures',
    description: 'Practice questions on Python lists, dicts, sets, and more.',
    question_count: 30,
    time_limit: 25,
    difficulty: 'intermediate',
    category: 'Backend',
    attempts: 1,
    best_score: 68,
    icon: 'code',
  },
];

const MOCK_STATS = {
  total_quizzes: 12,
  average_score: 78,
  total_time_spent: 180,
  streaks: 5,
};

const MOCK_HISTORY = [
  { id: '1', bank_name: 'React Fundamentals', score: 85, total: 25, time_spent: 12, completed_at: '2024-01-15' },
  { id: '2', bank_name: 'JavaScript Patterns', score: 95, total: 15, time_spent: 8, completed_at: '2024-01-14' },
  { id: '3', bank_name: 'System Design Basics', score: 72, total: 20, time_spent: 18, completed_at: '2024-01-13' },
];

const cleanQuizTitle = (value = '') =>
  String(value).replace(/^curated-interview-quiz-v2\s*[·-]\s*/i, '');

const normalizeBank = (bank) => ({
  ...bank,
  id: bank.id ?? bank.bank_id,
  name: cleanQuizTitle(bank.name || bank.title || 'Quiz Bank'),
  time_limit: bank.time_limit ?? bank.time_limit_minutes ?? 0,
  difficulty: bank.difficulty || 'intermediate',
  category: bank.category || bank.quiz_type || 'Practice',
  attempts: bank.attempts ?? bank.attempt_count ?? 0,
  best_score: Math.round(bank.best_score || 0),
  icon: bank.icon || 'psychology',
});

const normalizeHistory = (item) => ({
  ...item,
  id: item.id || item.attempt_id,
  bank_name: cleanQuizTitle(item.bank_name || `Quiz #${item.bank_id}`),
  score: Math.round(item.score ?? item.percentage ?? 0),
  percentage: Math.round(item.percentage ?? item.score ?? 0),
  total: Math.round(item.max_score || item.total || 0),
  points: Math.round(item.score || 0),
  time_spent: item.time_spent ?? Math.round((item.time_spent_seconds || 0) / 60),
  completed_at: item.completed_at || item.submitted_at || item.started_at,
});

export default function QuizPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('browse');
  const [quizBanks, setQuizBanks] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startingQuizId, setStartingQuizId] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [shortAnswer, setShortAnswer] = useState('');
  const [quizResult, setQuizResult] = useState(null);
  const [quizError, setQuizError] = useState('');
  const [review, setReview] = useState(null);
  const [reviewLoadingId, setReviewLoadingId] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [banksData, historyData, statsData] = await Promise.all([
        getQuizBanks().catch(() => MOCK_QUIZ_BANKS),
        getQuizHistory().catch(() => MOCK_HISTORY),
        getQuizStats().catch(() => MOCK_STATS),
      ]);
      setQuizBanks((Array.isArray(banksData) ? banksData : MOCK_QUIZ_BANKS).map(normalizeBank));
      setHistory((Array.isArray(historyData) ? historyData : MOCK_HISTORY).map(normalizeHistory));
      setStats(statsData || MOCK_STATS);
    } catch {
      setQuizBanks(MOCK_QUIZ_BANKS.map(normalizeBank));
      setHistory(MOCK_HISTORY.map(normalizeHistory));
      setStats(MOCK_STATS);
    }
    setLoading(false);
  };

  const categories = ['All', ...new Set(quizBanks.map(b => b.category))];
  const difficulties = ['All', 'beginner', 'intermediate', 'advanced'];

  const filteredBanks = quizBanks.filter(bank => {
    const matchesCategory = selectedCategory === 'All' || bank.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'All' || bank.difficulty === selectedDifficulty;
    return matchesCategory && matchesDifficulty;
  });

  const handleStartQuiz = async (bank) => {
    setQuizError('');
    setStartingQuizId(bank.id);
    try {
      const started = await startQuizAttempt(bank.id);
      setAttempt({ ...started, bank });
      setCurrentQuestionIndex(0);
      setSelectedAnswers([]);
      setShortAnswer('');
      setQuizResult(null);
    } catch (err) {
      setQuizError(err?.message || 'Could not start quiz.');
    } finally {
      setStartingQuizId(null);
    }
  };

  const currentQuestion = attempt?.questions?.[currentQuestionIndex] || null;

  const toggleAnswer = (answerId, questionType) => {
    setSelectedAnswers((current) => {
      if (questionType === 'multi_choice') {
        return current.includes(answerId)
          ? current.filter((id) => id !== answerId)
          : [...current, answerId];
      }
      return [answerId];
    });
  };

  const handleSubmitCurrentQuestion = async () => {
    if (!attempt || !currentQuestion) return;
    const isShort = currentQuestion.question_type === 'short_answer';
    if (!isShort && selectedAnswers.length === 0) return;
    if (isShort && !shortAnswer.trim()) return;

    try {
      await submitQuizAnswer(
        attempt.attempt_id,
        currentQuestion.question_id,
        isShort ? [] : selectedAnswers,
        shortAnswer
      );
    } catch (err) {
      if (!String(err?.message || '').includes('already')) {
        setQuizError(err?.message || 'Could not submit answer.');
        return;
      }
    }

    const nextIndex = currentQuestionIndex + 1;
    setSelectedAnswers([]);
    setShortAnswer('');
    if (nextIndex < attempt.questions.length) {
      setCurrentQuestionIndex(nextIndex);
      return;
    }

    try {
      const result = await submitQuizAttempt(attempt.attempt_id);
      setQuizResult(result);
      await loadData();
    } catch (err) {
      setQuizError(err?.message || 'Could not finish quiz.');
    }
  };

  const openReview = async (attemptId) => {
    setReviewLoadingId(attemptId);
    try {
      setReview(await getQuizAttemptReview(attemptId));
    } catch (err) {
      setQuizError(err?.message || 'Could not load quiz review.');
    } finally {
      setReviewLoadingId(null);
    }
  };

  const formatTime = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const getDifficultyColor = (difficulty) => {
    const colors = {
      beginner: 'bg-green-100 text-green-700',
      intermediate: 'bg-yellow-100 text-yellow-700',
      advanced: 'bg-red-100 text-red-700',
    };
    return colors[difficulty] || colors.intermediate;
  };

  if (attempt) {
    const totalQuestions = attempt.questions?.length || 0;
    const progress = totalQuestions ? ((currentQuestionIndex + 1) / totalQuestions) * 100 : 0;
    const answerColors = [
      'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-950',
      'border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-950',
      'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-950',
      'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-950',
      'border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-950',
      'border-cyan-200 bg-cyan-50 hover:bg-cyan-100 text-cyan-950',
    ];
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];

    return (
      <div className="min-h-[calc(100vh-96px)] bg-white text-slate-950 -mx-6 -my-12 px-4 py-4 sm:px-8 sm:py-6">
        <div className="mx-auto flex min-h-[calc(100vh-144px)] max-w-6xl flex-col">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-500">
                Question {currentQuestionIndex + 1} of {totalQuestions}
              </p>
              <h1 className="truncate text-lg font-bold sm:text-2xl">
                {attempt.bank?.name || attempt.bank?.title || 'Quiz'}
              </h1>
            </div>
            <button
              className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              onClick={() => setAttempt(null)}
            >
              Exit
            </button>
          </div>

          <div className="mb-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>

          {quizResult ? (
            <div className="flex flex-1 items-center justify-center">
              <div className="w-full max-w-2xl rounded-2xl bg-white p-8 text-center text-slate-950 shadow-2xl">
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#00c985]/15">
                  <CheckCircle size={42} className="text-[#008a5b]" />
                </div>
                <h2 className="mb-2 text-3xl font-black">Quiz completed</h2>
                <p className="mb-6 text-lg text-slate-600">
                  Score <span className="font-black text-slate-950">{Math.round(quizResult.percentage || 0)}%</span>
                  {' '}({quizResult.score}/{quizResult.max_score})
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                  <button
                    className="rounded-xl bg-[#46178f] px-6 py-3 font-bold text-white hover:bg-[#35116d]"
                    onClick={() => setAttempt(null)}
                  >
                    Back to quizzes
                  </button>
                  <button
                    className="rounded-xl border border-slate-200 px-6 py-3 font-bold text-slate-800 hover:bg-slate-50"
                    onClick={() => handleStartQuiz(attempt.bank)}
                  >
                    Retake
                  </button>
                </div>
              </div>
            </div>
          ) : currentQuestion ? (
            <>
              <div className="mb-6 flex flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center text-slate-950 shadow-sm sm:p-10">
                <p className="max-w-4xl text-2xl font-black leading-tight sm:text-4xl">
                  {currentQuestion.question_text}
                </p>
              </div>

              {currentQuestion.question_type === 'short_answer' ? (
                <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <textarea
                    value={shortAnswer}
                    onChange={(e) => setShortAnswer(e.target.value)}
                    rows={6}
                    className="w-full resize-none rounded-xl border-2 border-slate-200 p-4 text-lg font-semibold text-slate-950 outline-none focus:border-[#46178f]"
                    placeholder="Type your answer..."
                  />
                </div>
              ) : (
                <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(currentQuestion.options || []).map((option, index) => {
                    const selected = selectedAnswers.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        onClick={() => toggleAnswer(option.id, currentQuestion.question_type)}
                        className={`min-h-[92px] rounded-2xl border-2 p-4 text-left shadow-sm transition-all active:scale-[0.99] ${
                          answerColors[index % answerColors.length]
                        } ${selected ? 'ring-4 ring-primary/25 border-primary' : ''}`}
                      >
                        <div className="flex items-center gap-4">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/70 text-lg font-black">
                            {labels[index] || index + 1}
                          </span>
                          <span className="text-lg font-black leading-snug sm:text-xl">{option.answer_text}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold text-slate-600">
                  {currentQuestion.question_type === 'multi_choice' ? 'Select one or more answers' : 'Choose the best answer'}
                  {quizError && <span className="ml-3 text-red-600">{quizError}</span>}
                </div>
                <button
                  onClick={handleSubmitCurrentQuestion}
                  disabled={currentQuestion.question_type === 'short_answer' ? !shortAnswer.trim() : selectedAnswers.length === 0}
                  className="rounded-xl bg-primary px-7 py-3 text-base font-black text-white shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {currentQuestionIndex + 1 === totalQuestions ? 'Finish quiz' : 'Next'}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      {/* Header */}
      <header className="mb-10">
        <h1 className="text-h1 font-heading font-bold text-on-surface mb-2">Quiz</h1>
        <p className="text-body-lg text-on-surface-variant">
          Test your knowledge with interactive quizzes and track your progress.
        </p>
      </header>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
          <div className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Brain size={20} className="text-primary" />
              </div>
            </div>
            <p className="text-h2 font-bold text-on-surface">{stats.total_quizzes}</p>
            <p className="text-body-xs text-on-surface-variant">Quizzes Taken</p>
          </div>
          <div className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                <TrendingUp size={20} className="text-green-600" />
              </div>
            </div>
            <p className="text-h2 font-bold text-on-surface">{stats.average_score}%</p>
            <p className="text-body-xs text-on-surface-variant">Avg Score</p>
          </div>
          <div className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Clock size={20} className="text-blue-600" />
              </div>
            </div>
            <p className="text-h2 font-bold text-on-surface">{formatTime(stats.total_time_spent)}</p>
            <p className="text-body-xs text-on-surface-variant">Time Spent</p>
          </div>
          <div className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <BarChart3 size={20} className="text-orange-600" />
              </div>
            </div>
            <p className="text-h2 font-bold text-on-surface">{stats.streaks}</p>
            <p className="text-body-xs text-on-surface-variant">Day Streak</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-surface-container-lowest rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('browse')}
          className={`px-5 py-2.5 rounded-lg text-body-sm font-medium transition-all flex items-center gap-2 ${
            activeTab === 'browse'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <BookOpen size={16} />
          Browse
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-5 py-2.5 rounded-lg text-body-sm font-medium transition-all flex items-center gap-2 ${
            activeTab === 'history'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
          }`}
        >
          <Clock size={16} />
          History
        </button>
      </div>

      {/* Browse Tab */}
      {activeTab === 'browse' && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex gap-2 ml-auto">
              {difficulties.map(diff => (
                <button
                  key={diff}
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`px-3 py-1.5 rounded-lg text-body-sm font-medium transition-colors ${
                    selectedDifficulty === diff
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {diff === 'All' ? 'All Levels' : diff.charAt(0).toUpperCase() + diff.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Quiz Banks Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-48 bg-surface-container-lowest rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredBanks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBanks.map(bank => (
                <div
                  key={bank.id}
                  className="p-5 bg-surface-container-lowest border border-outline-variant rounded-xl hover:border-primary/30 transition-all group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-2xl text-primary">{bank.icon}</span>
                    </div>
                    <span className={`px-2 py-1 rounded text-body-xs font-medium ${getDifficultyColor(bank.difficulty)}`}>
                      {bank.difficulty}
                    </span>
                  </div>
                  <h3 className="text-body-md font-semibold text-on-surface mb-1 group-hover:text-primary transition-colors">
                    {bank.name}
                  </h3>
                  <p className="text-body-sm text-on-surface-variant mb-4 line-clamp-2">
                    {bank.description}
                  </p>
                  <div className="flex items-center gap-4 text-body-xs text-on-surface-variant mb-4">
                    <span className="flex items-center gap-1">
                      <Brain size={14} />
                      {bank.question_count} Qs
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} />
                      {bank.time_limit} min
                    </span>
                    {bank.attempts > 0 && (
                      <span className="flex items-center gap-1 text-primary">
                        <CheckCircle size={14} />
                        Best: {bank.best_score}%
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleStartQuiz(bank)}
                    className="w-full py-2.5 bg-primary text-on-primary rounded-lg text-body-sm font-medium hover:bg-on-primary-fixed-variant transition-colors flex items-center justify-center gap-2"
                  >
                    {bank.attempts > 0 ? 'Retake Quiz' : 'Start Quiz'}
                    <Play size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Brain size={48} className="text-on-surface-variant mx-auto mb-4" />
              <h3 className="text-h3 font-heading text-on-surface mb-2">No quizzes found</h3>
              <p className="text-body-sm text-on-surface-variant">
                Try adjusting your filters.
              </p>
            </div>
          )}
        </>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div>
          {history.length > 0 ? (
            <div className="space-y-3">
              {history.map(item => (
                <div
                  key={item.id}
                  className="p-4 bg-surface-container-lowest border border-outline-variant rounded-xl flex items-center gap-4"
                >
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
                    item.percentage >= 80 ? 'bg-green-500/10' :
                    item.percentage >= 60 ? 'bg-yellow-500/10' : 'bg-red-500/10'
                  }`}>
                    <span className={`text-h3 font-bold ${
                      item.percentage >= 80 ? 'text-green-600' :
                      item.percentage >= 60 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {item.percentage}%
                    </span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-body-md font-semibold text-on-surface">{item.bank_name}</h4>
                    <p className="text-body-xs text-on-surface-variant">
                      {item.points}/{item.total || '?'} pts • {item.time_spent} min
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-body-xs text-on-surface-variant">
                      {new Date(item.completed_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                      })}
                    </p>
                    <button
                      className="text-body-xs text-primary hover:underline disabled:opacity-60"
                      disabled={reviewLoadingId === item.id}
                      onClick={() => openReview(item.id)}
                    >
                      {reviewLoadingId === item.id ? 'Loading...' : 'Review'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Clock size={48} className="text-on-surface-variant mx-auto mb-4" />
              <h3 className="text-h3 font-heading text-on-surface mb-2">No quiz history</h3>
              <p className="text-body-sm text-on-surface-variant">
                Complete a quiz to see your history here.
              </p>
            </div>
          )}
        </div>
      )}

      {review && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setReview(null)}>
          <div className="max-h-[86vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <p className="text-body-xs font-semibold uppercase tracking-wide text-primary">Quiz review</p>
                <h2 className="text-h3 font-heading font-bold text-on-surface">{cleanQuizTitle(review.bank_title || 'Quiz')}</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Score {Math.round(review.percentage || 0)}% · {review.score}/{review.max_score} pts
                </p>
              </div>
              <button className="rounded-full p-2 text-slate-500 hover:bg-slate-100" onClick={() => setReview(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="max-h-[68vh] overflow-y-auto p-5">
              <div className="space-y-4">
                {(review.questions || []).map((q, idx) => (
                  <div key={q.question_id || idx} className="rounded-xl border border-slate-200 p-4">
                    <div className="mb-3 flex items-start gap-3">
                      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        q.is_correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {q.is_correct ? <CheckCircle size={16} /> : <XCircle size={16} />}
                      </span>
                      <div>
                        <h3 className="text-body-md font-semibold text-on-surface">
                          {idx + 1}. {q.question_text}
                        </h3>
                        <p className="text-body-xs text-on-surface-variant">
                          {q.points_earned || 0}/{q.max_points || 1} pts
                        </p>
                      </div>
                    </div>
                    <div className="grid gap-2">
                      {(q.options || []).map((option) => {
                        const selected = Boolean(option.is_selected);
                        const correct = Boolean(option.is_correct);
                        return (
                          <div
                            key={option.id}
                            className={`rounded-lg border px-3 py-2 text-body-sm ${
                              correct
                                ? 'border-green-300 bg-green-50 text-green-900'
                                : selected
                                  ? 'border-red-300 bg-red-50 text-red-900'
                                  : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span>{option.answer_text}</span>
                              <span className="text-[11px] font-bold uppercase">
                                {correct ? 'Correct' : selected ? 'Your answer' : ''}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <div className="mt-3 rounded-lg bg-blue-50 p-3 text-body-sm text-blue-950">
                        <strong>Explanation:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="h-20" />
    </div>
  );
}
