import { useState, useEffect } from 'react';
import ExperienceCard from '../../components/avatar/ui/ExperienceCard';
import { getLearningPaths } from '../../services/api';

function normalizePaths(data) {
  const raw = Array.isArray(data) ? data : Array.isArray(data?.paths) ? data.paths : [];
  return raw.map((item) => {
    const p = item?.path || item;
    return {
      id: p?.path_id || p?.id,
      title: p?.name || p?.title || 'Learning Path',
      description: p?.description || '',
      category: p?.category || 'General',
      estimated_hours: p?.estimated_hours || 0,
      thumbnail_url: p?.thumbnail_url || null,
    };
  }).filter((x) => x.id);
}

export default function Explore() {
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [filters, setFilters] = useState(['All']);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getLearningPaths();
        const normalized = normalizePaths(data);
        setPaths(normalized);
        const categories = ['All', ...new Set(normalized.map(p => p.category || 'General'))];
        setFilters(categories);
      } catch {
        setPaths([]);
      }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = paths.filter(p => {
    const matchesSearch = !search ||
      p.title?.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = activeFilter === 'All' || p.category === activeFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <>
      {/* Header */}
      <header className="mb-10 max-w-3xl">
        <h1 className="text-h1 font-heading font-bold text-on-background mb-2">Explore Learning Paths</h1>
        <p className="text-body-lg text-on-surface-variant">
          Discover real-world interview scenarios, system design challenges, and behavioral experiences curated for professional growth.
        </p>
      </header>

      {/* Filters */}
      <div className="mb-10 flex flex-wrap items-center gap-4">
        <span className="text-label-sm font-semibold text-outline uppercase tracking-wider">Filter By:</span>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-2 rounded-full text-label-md font-semibold transition-colors whitespace-nowrap ${
                activeFilter === filter
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container-lowest border border-surface-variant text-on-surface hover:bg-surface-container'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
        <div className="ml-auto w-full md:w-auto relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full md:w-64 pl-10 pr-4 py-2 bg-surface-container-lowest border border-surface-variant rounded-full text-body-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary-container/20 transition-all text-on-surface placeholder:text-outline/70"
            placeholder="Search experiences..."
            type="text"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-surface-container-lowest rounded-xl ambient-shadow p-1 h-72 animate-pulse">
              <div className="h-32 bg-surface-container rounded-lg mb-4" />
              <div className="px-4 h-6 bg-surface-container rounded mb-2" />
              <div className="px-4 h-4 bg-surface-container rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((path) => (
            <ExperienceCard
              key={path.id}
              id={path.id}
              image={path.thumbnail_url || null}
              category={path.category || 'Learning'}
              categoryColor="text-primary"
              title={path.title}
              description={path.description || ''}
              duration={path.estimated_hours ? `${path.estimated_hours}h` : '—'}
              gradient={getCategoryGradient(path.category)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-surface-container-lowest rounded-xl p-12 text-center border border-outline-variant">
          <span className="material-symbols-outlined text-5xl text-outline mb-4 block">search_off</span>
          <h3 className="text-h3 font-heading text-on-surface mb-2">No results found</h3>
          <p className="text-body-sm text-on-surface-variant">Try adjusting your search or filters.</p>
        </div>
      )}

      <div className="h-20" />
    </>
  );
}

function getCategoryGradient(category) {
  const map = {
    'Frontend': 'bg-gradient-to-br from-blue-50 to-indigo-50',
    'Backend': 'bg-gradient-to-br from-emerald-50 to-teal-50',
    'System Design': 'bg-gradient-to-br from-purple-50 to-pink-50',
    'Behavioral': 'bg-gradient-to-br from-orange-50 to-yellow-50',
    'Algorithms': 'bg-gradient-to-br from-cyan-50 to-blue-50',
    'DevOps': 'bg-gradient-to-br from-slate-50 to-gray-50',
  };
  return map[category] || 'bg-gradient-to-br from-blue-50 to-indigo-50';
}
