import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle,
  ChevronRight,
  Clock,
  Compass,
  Loader,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { globalSearch, getSearchSuggestions } from '../../services/api';
import {
  enrollLearningPath,
  getLearningPathCatalog,
  getLearningPathRecommendations,
  getLearningPaths,
} from '../../services/learning_path/api_learning_path';

const CATEGORY_COLORS = {
  behavioral: '#1a4a6e',
  technical: '#ec4899',
  situational: '#f59e0b',
  communication: '#10b981',
  leadership: '#2d8a9e',
  culture_fit: '#06b6d4',
  system_design: '#14b8a6',
  custom: '#1a4a6e',
  career: '#f97316',
  general: '#0f766e',
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' },
  { id: 'system_design', label: 'System Design' },
  { id: 'communication', label: 'Communication' },
];

const SORTS = [
  { id: 'relevance', label: 'Relevant' },
  { id: 'popular', label: 'Popular' },
  { id: 'newest', label: 'Newest' },
  { id: 'duration', label: 'Shortest' },
  { id: 'rating', label: 'Top rated' },
];

const DEFAULT_SUGGESTIONS = [
  'Backend system design',
  'Frontend interview',
  'Behavioral questions',
  'Communication practice',
  'React JavaScript',
  'Data structures',
];

const HERO_LINES = [
  'Search curated courses, practice topics, and role-focused interview prep.',
  'Find the right path for behavioral, technical, and system design interviews.',
  'Build interview confidence with focused lessons, practice, and feedback.',
  'Explore learning paths matched to your goals, role, and next interview.',
];

function normalizePathItem(pathDetail) {
  const path = pathDetail?.path || pathDetail || {};
  return {
    type: 'learning_path',
    id: path.path_id || path.id,
    title: path.name || path.title || 'Learning path',
    description: path.description || '',
    category: path.category || 'general',
    difficulty: path.difficulty || 'intermediate',
    rating: path.rating || pathDetail?.rating || 0,
    estimated_hours: path.estimated_hours || 0,
    meta: {
      total_lessons: pathDetail?.total_lessons || path.total_lessons || 0,
      enrollment_count: pathDetail?.enrollment_count || 0,
      label: 'Learning Path',
    },
    url: `/course/${path.path_id || path.id}`,
    pathDetail,
  };
}

function normalizeSearchItem(item) {
  return {
    ...item,
    id: item.id,
    title: item.title || item.name || 'Untitled',
    description: item.description || '',
    category: item.category || item.industry || 'general',
    difficulty: item.difficulty || item.level || '',
    rating: item.rating || 0,
    estimated_hours: item.estimated_hours || 0,
    meta: item.meta || {},
  };
}

function typeLabel(type) {
  if (type === 'course') return 'Course';
  if (type === 'practice_topic') return 'Practice';
  return 'Learning Path';
}

function formatCategory(value) {
  return String(value || 'General').replace(/_/g, ' ');
}

function ResultCard({ item, enrolled, enrolling, onEnroll, onOpen }) {
  const color = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.general;
  const canEnroll = item.type === 'learning_path';
  return (
    <article className="mk-result-card" onClick={() => onOpen(item)}>
      <div className="mk-result-top">
        <span className="mk-type-pill" style={{ background: `${color}17`, color }}>
          {typeLabel(item.type)}
        </span>
        {item.rating > 0 && (
          <span className="mk-rating"><Star size={13} fill="currentColor" /> {Number(item.rating).toFixed(1)}</span>
        )}
      </div>
      <h3>{item.title}</h3>
      <p>{item.description || 'No description yet.'}</p>
      <div className="mk-meta-row">
        <span><BookOpen size={14} /> {item.meta?.total_lessons || item.meta?.label || typeLabel(item.type)}</span>
        {item.estimated_hours ? <span><Clock size={14} /> {item.estimated_hours}h</span> : null}
        {item.difficulty ? <span>{item.difficulty}</span> : null}
      </div>
      <div className="mk-result-footer">
        <span className="mk-category">{formatCategory(item.category)}</span>
        <button
          className="mk-primary-btn"
          disabled={canEnroll && (enrolled || enrolling)}
          onClick={(event) => {
            event.stopPropagation();
            if (canEnroll) onEnroll(item);
            else onOpen(item);
          }}
        >
          {canEnroll
            ? enrolling ? 'Enrolling...' : enrolled ? 'Enrolled' : 'Enroll'
            : 'View'}
        </button>
      </div>
    </article>
  );
}

function StatCard({ icon, value, label, color }) {
  const RenderIcon = icon;
  return (
    <div className="mk-stat-card">
      <div className="mk-stat-icon" style={{ background: `${color}16`, color }}><RenderIcon size={20} /></div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function Rail({ title, icon, items, totalCount, enrolledIds, enrollingIds, onEnroll, onOpen, onShowAll }) {
  const RenderIcon = icon;
  if (!items.length) return null;
  return (
    <section className="mk-section">
      <div className="mk-section-header">
        <h2><RenderIcon size={20} /> {title}</h2>
        <button type="button" className="mk-show-all-btn" onClick={onShowAll}>
          <span>Show all</span>
          <strong>{totalCount || items.length}</strong>
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="mk-rail">
        {items.map((item) => (
          <ResultCard
            key={`${item.type}-${item.id}`}
            item={item}
            enrolled={enrolledIds.has(String(item.id))}
            enrolling={enrollingIds.has(String(item.id))}
            onEnroll={onEnroll}
            onOpen={onOpen}
          />
        ))}
      </div>
    </section>
  );
}

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const [activeFilter, setActiveFilter] = useState(() => searchParams.get('category') || 'all');
  const [sort, setSort] = useState(() => searchParams.get('sort') || 'relevance');
  const [difficulty, setDifficulty] = useState(() => searchParams.get('difficulty') || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchItems, setSearchItems] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [overview, setOverview] = useState(null);
  const [enrollingIds, setEnrollingIds] = useState(new Set());
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [activeCollection, setActiveCollection] = useState(null);
  const [heroLineIndex, setHeroLineIndex] = useState(0);
  const [heroText, setHeroText] = useState('');
  const [heroDeleting, setHeroDeleting] = useState(false);
  const searchRef = useRef(null);

  const isSearching = Boolean(debouncedQuery.trim() || activeFilter !== 'all' || difficulty || sort !== 'relevance');

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    const currentLine = HERO_LINES[heroLineIndex];
    const finishedTyping = !heroDeleting && heroText === currentLine;
    const finishedDeleting = heroDeleting && heroText.length === 0;
    const delay = finishedTyping ? 1300 : heroDeleting ? 28 : 42;

    const timeout = setTimeout(() => {
      if (finishedTyping) {
        setHeroDeleting(true);
        return;
      }
      if (finishedDeleting) {
        setHeroDeleting(false);
        setHeroLineIndex((prev) => (prev + 1) % HERO_LINES.length);
        return;
      }
      setHeroText((prev) => (
        heroDeleting
          ? currentLine.slice(0, Math.max(prev.length - 1, 0))
          : currentLine.slice(0, prev.length + 1)
      ));
    }, delay);

    return () => clearTimeout(timeout);
  }, [heroDeleting, heroLineIndex, heroText]);

  useEffect(() => {
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (activeFilter !== 'all') next.category = activeFilter;
    if (difficulty) next.difficulty = difficulty;
    if (sort !== 'relevance') next.sort = sort;
    setSearchParams(next, { replace: true });
  }, [activeFilter, difficulty, query, setSearchParams, sort]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [catalogResult, recsResult, overviewResult] = await Promise.allSettled([
          getLearningPathCatalog({ limit: 24, recent_days: 30, trending_days: 21 }, { timeoutMs: 30000 }),
          getLearningPathRecommendations({ timeoutMs: 30000 }),
          getLearningPaths({ timeoutMs: 30000 }),
        ]);

        const overviewData = overviewResult.status === 'fulfilled' ? overviewResult.value : null;
        setCatalog(catalogResult.status === 'fulfilled' ? catalogResult.value : null);
        setRecommendations(recsResult.status === 'fulfilled' ? recsResult.value?.recommendations || [] : []);
        setOverview(overviewData);

        const enrolled = new Set(
          (overviewData?.paths || [])
            .filter((p) => p?.progress?.status && p.progress.status !== 'not_started')
            .map((p) => String(p?.path?.path_id))
            .filter(Boolean)
        );
        setEnrolledIds(enrolled);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    let active = true;
    const loadSuggestions = async () => {
      try {
        const data = await getSearchSuggestions(query.trim());
        if (active) setSuggestions(Array.isArray(data) && data.length ? data : DEFAULT_SUGGESTIONS);
      } catch {
        if (active) setSuggestions(DEFAULT_SUGGESTIONS);
      }
    };
    if (showSuggestions) loadSuggestions();
    return () => { active = false; };
  }, [query, showSuggestions]);

  useEffect(() => {
    let active = true;
    const runSearch = async () => {
      if (!isSearching) {
        setSearchItems([]);
        setSearchError('');
        return;
      }
      setSearchLoading(true);
      setSearchError('');
      try {
        const data = await globalSearch({
          q: debouncedQuery,
          category: activeFilter === 'all' ? '' : activeFilter,
          difficulty,
          sort,
          page: 1,
          page_size: 24,
        });
        const items = Array.isArray(data?.items)
          ? data.items
          : [
              ...(data?.results?.learning_paths || []),
              ...(data?.results?.courses || []),
              ...(data?.results?.practice_topics || []),
            ];
        if (active) setSearchItems(items.map(normalizeSearchItem));
      } catch (err) {
        console.error('Search error:', err);
        if (active) {
          setSearchError(err?.message || 'Could not search right now.');
          const fallback = [
            ...(catalog?.recommendations || recommendations || []),
            ...(catalog?.popular || []),
            ...(catalog?.recent || []),
          ].map(normalizePathItem);
          setSearchItems(fallback.filter((item) => {
            const needle = debouncedQuery.toLowerCase();
            const matchesText = !needle || `${item.title} ${item.description}`.toLowerCase().includes(needle);
            const matchesCategory = activeFilter === 'all' || item.category === activeFilter;
            return matchesText && matchesCategory;
          }).slice(0, 12));
        }
      } finally {
        if (active) setSearchLoading(false);
      }
    };
    runSearch();
    return () => { active = false; };
  }, [activeFilter, catalog, debouncedQuery, difficulty, isSearching, recommendations, sort]);

  const enrolledPathIds = useMemo(() => new Set([
    ...Array.from(enrolledIds),
    ...(overview?.paths || [])
      .filter((p) => p?.progress?.status && p.progress.status !== 'not_started')
      .map((p) => String(p?.path?.path_id))
      .filter(Boolean),
  ]), [enrolledIds, overview?.paths]);

  const fullRails = useMemo(() => ({
    recommendations: (catalog?.recommendations || recommendations || []).map(normalizePathItem).filter((p) => !enrolledPathIds.has(String(p.id))),
    recent: (catalog?.recent || []).map(normalizePathItem).filter((p) => !enrolledPathIds.has(String(p.id))),
    trending: (catalog?.trending || []).map(normalizePathItem).filter((p) => !enrolledPathIds.has(String(p.id))),
    popular: (catalog?.popular || []).map(normalizePathItem).filter((p) => !enrolledPathIds.has(String(p.id))),
  }), [catalog, enrolledPathIds, recommendations]);

  const rails = useMemo(() => ({
    recommendations: fullRails.recommendations.slice(0, 8),
    recent: fullRails.recent.slice(0, 8),
    trending: fullRails.trending.slice(0, 8),
    popular: fullRails.popular.slice(0, 8),
  }), [fullRails]);

  const collections = useMemo(() => ({
    recommendations: { title: 'Recommended for you', icon: Compass, items: fullRails.recommendations, note: 'Role-aware paths selected from your interview profile and learning activity.' },
    recent: { title: 'Recently added', icon: Sparkles, items: fullRails.recent, note: 'Freshly published paths and newly refreshed interview-prep tracks.' },
    trending: { title: 'Trending now', icon: TrendingUp, items: fullRails.trending, note: 'Paths getting the most learner attention right now.' },
    popular: { title: 'Popular paths', icon: Users, items: fullRails.popular, note: 'Reliable tracks with broad appeal across interview goals.' },
  }), [fullRails]);

  const openCollection = useCallback((key) => {
    setActiveCollection(collections[key] ? key : null);
  }, [collections]);

  const closeCollection = useCallback(() => setActiveCollection(null), []);

  const handleEnroll = useCallback(async (item) => {
    if (!item?.id || item.type !== 'learning_path') return;
    const pathId = String(item.id);
    if (enrollingIds.has(pathId)) return;
    setEnrollingIds((prev) => new Set([...prev, pathId]));
    try {
      await enrollLearningPath(pathId);
      setEnrolledIds((prev) => new Set([...prev, pathId]));
    } catch (err) {
      console.error('Enroll error:', err);
    } finally {
      setEnrollingIds((prev) => {
        const next = new Set(prev);
        next.delete(pathId);
        return next;
      });
    }
  }, [enrollingIds]);

  const openItem = useCallback((item) => {
    if (item.type === 'learning_path') {
      navigate(`/course/${item.id}`);
    } else if (item.type === 'practice_topic') {
      navigate('/practice/session');
    } else {
      navigate('/learning-paths');
    }
  }, [navigate]);

  const clearSearch = () => {
    setQuery('');
    setActiveFilter('all');
    setDifficulty('');
    setSort('relevance');
    setShowSuggestions(false);
  };

  if (loading) {
    return (
      <div className="mk-page mk-loading">
        <Loader size={36} className="animate-spin" />
        <p>Loading marketplace...</p>
      </div>
    );
  }

  return (
    <div className="mk-page">
      <main className="mk-main">
        <section className="mk-hero">
          <h1>Discover interview learning paths</h1>
          <p className="mk-typewriter" aria-live="polite">
            <span>{heroText}</span>
            <i aria-hidden="true" />
          </p>

          <div className="mk-search" ref={searchRef}>
            <div className="mk-search-box">
              <Search size={20} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Search backend, React, behavioral, system design..."
              />
              {query && (
                <button type="button" className="mk-icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
              <button type="button" className="mk-search-submit" onClick={() => setDebouncedQuery(query.trim())} aria-label="Search">
                <Search size={18} />
              </button>
            </div>

            {showSuggestions && (
              <div className="mk-suggestions">
                <span>Suggestions</span>
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setQuery(suggestion);
                      setDebouncedQuery(suggestion);
                      setShowSuggestions(false);
                    }}
                  >
                    <Search size={14} />
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mk-filter-row">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`mk-chip ${activeFilter === filter.id ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Difficulty">
              <option value="">All levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort">
              {SORTS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </div>
        </section>

        <section className="mk-stats">
          <StatCard icon={Award} value={overview?.paths?.filter((p) => p?.progress?.status !== 'not_started').length || 0} label="Enrolled" color="#1a4a6e" />
          <StatCard icon={Clock} value={`${Math.round((overview?.paths?.reduce((sum, p) => sum + (p?.path?.estimated_hours || 0), 0) || 0) * 0.6)}h`} label="Learning time" color="#ec4899" />
          <StatCard icon={TrendingUp} value={rails.trending.length} label="Trending" color="#f59e0b" />
          <StatCard icon={Sparkles} value={rails.recent.length} label="New" color="#10b981" />
        </section>

        {isSearching && (
          <section className="mk-section">
            <div className="mk-section-header">
              <h2><Compass size={20} /> Search results</h2>
              <span>{searchLoading ? 'Searching...' : `${searchItems.length} results`}</span>
            </div>
            {searchError && <div className="mk-alert">{searchError} Showing available catalog matches.</div>}
            {searchLoading ? (
              <div className="mk-result-grid">
                {[1, 2, 3, 4].map((item) => <div key={item} className="mk-skeleton" />)}
              </div>
            ) : searchItems.length ? (
              <div className="mk-result-grid">
                {searchItems.map((item) => (
                  <ResultCard
                    key={`${item.type}-${item.id}`}
                    item={item}
                    enrolled={enrolledPathIds.has(String(item.id))}
                    enrolling={enrollingIds.has(String(item.id))}
                    onEnroll={handleEnroll}
                    onOpen={openItem}
                  />
                ))}
              </div>
            ) : (
              <div className="mk-empty">
                <Search size={34} />
                <h3>No matching courses yet</h3>
                <p>Try a broader term like “backend”, “behavioral”, or clear filters.</p>
                <div>
                  {DEFAULT_SUGGESTIONS.slice(0, 4).map((suggestion) => (
                    <button key={suggestion} type="button" onClick={() => setQuery(suggestion)}>{suggestion}</button>
                  ))}
                </div>
                <button type="button" className="mk-primary-btn" onClick={clearSearch}>Clear filters</button>
              </div>
            )}
          </section>
        )}

        {!isSearching && (
          <>
            <Rail title="Recommended for you" icon={Compass} items={rails.recommendations} totalCount={fullRails.recommendations.length} enrolledIds={enrolledPathIds} enrollingIds={enrollingIds} onEnroll={handleEnroll} onOpen={openItem} onShowAll={() => openCollection('recommendations')} />
            <Rail title="Recently added" icon={Sparkles} items={rails.recent} totalCount={fullRails.recent.length} enrolledIds={enrolledPathIds} enrollingIds={enrollingIds} onEnroll={handleEnroll} onOpen={openItem} onShowAll={() => openCollection('recent')} />
            <Rail title="Trending now" icon={TrendingUp} items={rails.trending} totalCount={fullRails.trending.length} enrolledIds={enrolledPathIds} enrollingIds={enrollingIds} onEnroll={handleEnroll} onOpen={openItem} onShowAll={() => openCollection('trending')} />
            <Rail title="Popular paths" icon={Users} items={rails.popular} totalCount={fullRails.popular.length} enrolledIds={enrolledPathIds} enrollingIds={enrollingIds} onEnroll={handleEnroll} onOpen={openItem} onShowAll={() => openCollection('popular')} />
          </>
        )}
      </main>

      {activeCollection && collections[activeCollection] && (
        <div className="mk-modal-backdrop" onClick={closeCollection}>
          <section className="mk-collection-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={collections[activeCollection].title}>
            <div className="mk-modal-header">
              <div className="mk-modal-title">
                {(() => {
                  const ModalIcon = collections[activeCollection].icon;
                  return <span className="mk-modal-icon"><ModalIcon size={22} /></span>;
                })()}
                <div>
                  <p>{collections[activeCollection].items.length} learning paths</p>
                  <h2>{collections[activeCollection].title}</h2>
                </div>
              </div>
              <button type="button" className="mk-modal-close" onClick={closeCollection} aria-label="Close collection">
                <X size={18} />
              </button>
            </div>
            <p className="mk-modal-note">{collections[activeCollection].note}</p>
            <div className="mk-modal-grid">
              {collections[activeCollection].items.map((item) => (
                <ResultCard
                  key={`${activeCollection}-${item.type}-${item.id}`}
                  item={item}
                  enrolled={enrolledPathIds.has(String(item.id))}
                  enrolling={enrollingIds.has(String(item.id))}
                  onEnroll={handleEnroll}
                  onOpen={openItem}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      <style>{`
        .mk-page {
          min-height: calc(100vh - 72px);
          margin: -32px;
          padding: 32px;
          background: #f8fafc;
        }
        .mk-main {
          max-width: 1180px;
          margin: 0 auto;
        }
        .mk-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: #475569;
        }
        .mk-hero {
          padding: 42px 0 28px;
          text-align: center;
        }
        .mk-hero h1 {
          margin: 0 0 10px;
          color: #0f172a;
          font-size: 36px;
          font-weight: 800;
          letter-spacing: 0;
        }
        .mk-hero p {
          margin: 0 0 28px;
          color: #64748b;
          font-size: 16px;
        }
        .mk-typewriter {
          min-height: 24px;
        }
        .mk-typewriter span {
          display: inline;
        }
        .mk-typewriter i {
          display: inline-block;
          width: 2px;
          height: 18px;
          margin-left: 3px;
          transform: translateY(3px);
          border-radius: 999px;
          background: #0056d2;
          animation: mkCaret 0.9s steps(1) infinite;
        }
        @keyframes mkCaret {
          0%, 48% { opacity: 1; }
          49%, 100% { opacity: 0; }
        }
        .mk-search {
          position: relative;
          max-width: 760px;
          margin: 0 auto;
        }
        .mk-search-box {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 60px;
          padding: 0 8px 0 22px;
          border: 1px solid #dbe3ef;
          border-radius: 999px;
          background: #fff;
          box-shadow: 0 8px 26px rgba(15, 23, 42, 0.08);
        }
        .mk-search-box > svg {
          color: #64748b;
          flex-shrink: 0;
        }
        .mk-search-box input {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: 0;
          font-size: 16px;
          color: #0f172a;
          background: transparent;
        }
        .mk-icon-btn,
        .mk-search-submit {
          border: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .mk-icon-btn {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #eef2f7;
          color: #475569;
        }
        .mk-search-submit {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          color: #fff;
          background: #0056d2;
        }
        .mk-suggestions {
          position: absolute;
          z-index: 20;
          top: calc(100% + 8px);
          left: 0;
          right: 0;
          overflow: hidden;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          background: #fff;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
          text-align: left;
        }
        .mk-suggestions span {
          display: block;
          padding: 12px 18px 6px;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .mk-suggestions button {
          width: 100%;
          border: 0;
          background: #fff;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 18px;
          color: #1e293b;
          cursor: pointer;
          text-align: left;
        }
        .mk-suggestions button:hover {
          background: #f8fafc;
        }
        .mk-filter-row {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 18px;
        }
        .mk-chip,
        .mk-filter-row select {
          min-height: 36px;
          border: 1px solid #dbe3ef;
          border-radius: 999px;
          background: #fff;
          color: #334155;
          padding: 0 14px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .mk-chip.active {
          border-color: #0056d2;
          background: #0056d2;
          color: #fff;
        }
        .mk-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin: 14px 0 34px;
        }
        .mk-stat-card {
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #fff;
          padding: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .mk-stat-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mk-stat-card strong {
          color: #0f172a;
          font-size: 24px;
          line-height: 1;
        }
        .mk-stat-card span {
          color: #64748b;
          font-size: 12px;
        }
        .mk-section {
          margin-bottom: 38px;
        }
        .mk-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 14px;
        }
        .mk-section-header h2 {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0;
          color: #0f172a;
          font-size: 20px;
          font-weight: 800;
        }
        .mk-section-header span {
          color: #64748b;
          font-size: 13px;
        }
        .mk-show-all-btn {
          border: 1px solid #dbe3ef;
          border-radius: 999px;
          background: #fff;
          color: #0f172a;
          min-height: 36px;
          padding: 0 8px 0 14px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);
          transition: border-color 0.18s ease, color 0.18s ease, transform 0.18s ease;
        }
        .mk-show-all-btn:hover {
          transform: translateY(-1px);
          border-color: #93c5fd;
          color: #0056d2;
        }
        .mk-show-all-btn strong {
          min-width: 24px;
          height: 24px;
          border-radius: 999px;
          background: #eff6ff;
          color: #0056d2;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
        }
        .mk-rail {
          display: flex;
          gap: 16px;
          overflow-x: auto;
          padding: 3px 3px 14px;
          scrollbar-width: none;
        }
        .mk-rail::-webkit-scrollbar { display: none; }
        .mk-rail .mk-result-card {
          min-width: 285px;
          max-width: 285px;
        }
        .mk-result-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 16px;
        }
        .mk-result-card {
          min-height: 245px;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #fff;
          padding: 18px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          transition: box-shadow 0.18s ease, transform 0.18s ease, border-color 0.18s ease;
        }
        .mk-result-card:hover {
          transform: translateY(-3px);
          border-color: #bfdbfe;
          box-shadow: 0 14px 30px rgba(15, 23, 42, 0.1);
        }
        .mk-result-top,
        .mk-result-footer,
        .mk-meta-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .mk-result-top,
        .mk-result-footer {
          justify-content: space-between;
        }
        .mk-type-pill,
        .mk-category {
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          text-transform: capitalize;
        }
        .mk-type-pill {
          padding: 5px 9px;
        }
        .mk-category {
          color: #475569;
        }
        .mk-rating {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          color: #ca8a04;
          font-size: 12px;
          font-weight: 700;
        }
        .mk-result-card h3 {
          margin: 14px 0 8px;
          color: #0f172a;
          font-size: 16px;
          line-height: 1.35;
          font-weight: 800;
        }
        .mk-result-card p {
          color: #64748b;
          font-size: 13px;
          line-height: 1.5;
          margin: 0 0 14px;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .mk-meta-row {
          flex-wrap: wrap;
          margin-top: auto;
          color: #64748b;
          font-size: 12px;
        }
        .mk-meta-row span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .mk-result-footer {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid #eef2f7;
        }
        .mk-primary-btn {
          min-height: 36px;
          border: 0;
          border-radius: 9px;
          background: #0056d2;
          color: #fff;
          padding: 0 14px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        }
        .mk-primary-btn:disabled {
          opacity: 0.62;
          cursor: not-allowed;
        }
        .mk-alert {
          margin-bottom: 14px;
          border: 1px solid #fde68a;
          background: #fffbeb;
          color: #92400e;
          border-radius: 10px;
          padding: 10px 12px;
          font-size: 13px;
        }
        .mk-skeleton {
          min-height: 245px;
          border-radius: 14px;
          background: linear-gradient(90deg, #eef2f7, #f8fafc, #eef2f7);
          background-size: 220% 100%;
          animation: mkPulse 1.2s ease-in-out infinite;
        }
        @keyframes mkPulse {
          0% { background-position: 0 0; }
          100% { background-position: -220% 0; }
        }
        .mk-empty {
          border: 1px dashed #cbd5e1;
          border-radius: 16px;
          background: #fff;
          padding: 34px;
          text-align: center;
          color: #64748b;
        }
        .mk-empty h3 {
          margin: 12px 0 6px;
          color: #0f172a;
          font-size: 20px;
        }
        .mk-empty div {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px;
          margin: 18px 0;
        }
        .mk-empty div button {
          border: 1px solid #dbe3ef;
          border-radius: 999px;
          background: #f8fafc;
          color: #334155;
          padding: 8px 12px;
          cursor: pointer;
        }
        .mk-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 80;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 28px;
          background: rgba(15, 23, 42, 0.48);
          backdrop-filter: blur(8px);
        }
        .mk-collection-modal {
          width: min(1120px, 100%);
          max-height: min(86vh, 820px);
          overflow: hidden;
          border: 1px solid rgba(226, 232, 240, 0.9);
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 30px 80px rgba(15, 23, 42, 0.28);
          display: flex;
          flex-direction: column;
        }
        .mk-modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 22px 24px 14px;
          border-bottom: 1px solid #eef2f7;
        }
        .mk-modal-title {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }
        .mk-modal-icon {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          background: #eff6ff;
          color: #0056d2;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .mk-modal-title p {
          margin: 0 0 3px;
          color: #64748b;
          font-size: 12px;
          font-weight: 800;
          text-transform: uppercase;
        }
        .mk-modal-title h2 {
          margin: 0;
          color: #0f172a;
          font-size: 22px;
          font-weight: 900;
        }
        .mk-modal-close {
          width: 38px;
          height: 38px;
          border: 1px solid #dbe3ef;
          border-radius: 12px;
          background: #fff;
          color: #475569;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .mk-modal-close:hover {
          border-color: #bfdbfe;
          color: #0056d2;
        }
        .mk-modal-note {
          margin: 0;
          padding: 14px 24px;
          color: #475569;
          font-size: 14px;
          line-height: 1.55;
          background: #f8fafc;
        }
        .mk-modal-grid {
          overflow-y: auto;
          padding: 20px 24px 24px;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 16px;
        }
        @media (max-width: 760px) {
          .mk-page {
            margin: -20px;
            padding: 20px;
          }
          .mk-hero h1 {
            font-size: 28px;
          }
          .mk-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .mk-search-box {
            min-height: 54px;
            padding-left: 16px;
          }
          .mk-search-submit {
            width: 42px;
            height: 42px;
          }
          .mk-section-header {
            align-items: flex-start;
            flex-direction: column;
          }
          .mk-show-all-btn {
            align-self: flex-start;
          }
          .mk-modal-backdrop {
            padding: 12px;
            align-items: stretch;
          }
          .mk-collection-modal {
            max-height: calc(100vh - 24px);
          }
          .mk-modal-header {
            padding: 18px 18px 12px;
          }
          .mk-modal-note {
            padding: 12px 18px;
          }
          .mk-modal-grid {
            padding: 16px 18px 18px;
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
