import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TrackCard from '../../components/avatar/ui/TrackCard';
import RoleCard from '../../components/avatar/ui/RoleCard';

const ROLES = [
  { icon: 'code_blocks', title: 'Frontend Dev', description: 'React, System Design, CSS' },
  { icon: 'account_tree', title: 'Product Manager', description: 'Strategy, Metrics, Execution' },
  { icon: 'query_stats', title: 'Data Scientist', description: 'ML, Stats, Python' },
  { icon: 'cloud', title: 'Backend Dev', description: 'APIs, Databases, Scaling' },
];

const DIFFICULTIES = ['Junior', 'Mid-level', 'Senior'];

export default function PracticeHub() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('tracks');
  const [selectedRole, setSelectedRole] = useState(0);
  const [selectedDifficulty, setSelectedDifficulty] = useState(1);
  const [selectedMode, setSelectedMode] = useState('voice');
  const [tracks, setTracks] = useState([]);

  useEffect(() => {
    const loadTracks = async () => {
      try {
        const { getPracticeTopics } = await import('../../services/api');
        const topics = await getPracticeTopics();
        setTracks(topics.slice(0, 6).map(t => ({
          icon: 'psychology',
          iconBg: 'bg-surface-container-low',
          title: t.name || t.title || 'Practice',
          description: t.description || '',
          progress: Math.round((t.completed_count || 0) / Math.max(t.total_count || 1, 1) * 5),
          total: 5,
          status: t.completed_count > 0 ? (t.completed_count >= t.total_count ? 'completed' : 'in-progress') : 'not-started',
          onAction: () => navigate('/learning-paths'),
        })));
      } catch {
        // fallback to demo tracks
      }
    };
    loadTracks();
  }, [navigate]);

  const handleStartPractice = () => {
    const role = ROLES[selectedRole]?.title || 'Frontend Dev';
    const difficulty = DIFFICULTIES[selectedDifficulty];
    navigate('/practice/session', { state: { role, difficulty, mode: selectedMode } });
  };

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-h1 font-heading font-bold text-on-surface mb-2">Practice</h1>
        <p className="text-body-lg text-on-surface-variant max-w-2xl">
          Choose between structured learning tracks or jump into a real-time practice interview.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-surface-container-low p-1 rounded-xl border border-outline-variant/30 mb-10 w-fit">
        <button
          onClick={() => setActiveTab('tracks')}
          className={`px-6 py-2.5 rounded-lg text-body-sm font-semibold transition-all ${
            activeTab === 'tracks'
              ? 'bg-white text-on-surface shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] align-middle mr-1.5">school</span>
          Track Mode
        </button>
        <button
          onClick={() => setActiveTab('setup')}
          className={`px-6 py-2.5 rounded-lg text-body-sm font-semibold transition-all ${
            activeTab === 'setup'
              ? 'bg-white text-on-surface shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] align-middle mr-1.5">exercise</span>
          Real Practice
        </button>
      </div>

      {/* Tab Content: Track Mode */}
      {activeTab === 'tracks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tracks.length > 0
            ? tracks.map((track) => <TrackCard key={track.title} {...track} />)
            : (
              <>
                <TrackCard icon="psychology" iconBg="bg-surface-container-low" title="Behavioral Mastery" description="Master the STAR method to structure your responses effectively for behavioral and situational questions." progress={3} total={10} status="in-progress" onAction={() => navigate('/learning-paths')} />
                <TrackCard icon="data_object" iconBg="bg-surface-container-low" title="Technical Fundamentals" description="Review core data structures and algorithms essential for software engineering interviews." progress={0} total={15} status="not-started" onAction={() => navigate('/learning-paths')} />
                <TrackCard icon="architecture" iconBg="bg-surface-container-low" title="System Design: Scalability" description="Learn principles of designing large-scale distributed systems and handling scalability challenges." progress={0} total={8} status="locked" />
              </>
            )
          }
        </div>
      )}

      {/* Tab Content: Real Practice Setup */}
      {activeTab === 'setup' && (
        <div className="max-w-4xl space-y-10">
          {/* Role Selection */}
          <section>
            <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">Select Role</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ROLES.map((role, i) => (
                <RoleCard
                  key={role.title}
                  {...role}
                  selected={selectedRole === i}
                  onClick={() => setSelectedRole(i)}
                />
              ))}
            </div>
          </section>

          {/* Difficulty */}
          <section>
            <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">Difficulty Level</h2>
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-1 inline-flex w-full sm:w-auto shadow-sm">
              {DIFFICULTIES.map((level, i) => (
                <button
                  key={level}
                  onClick={() => setSelectedDifficulty(i)}
                  className={`flex-1 sm:w-32 py-2 px-4 rounded-lg text-body-sm font-medium transition-colors ${
                    selectedDifficulty === i
                      ? 'bg-primary text-on-primary shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </section>

          {/* Mode Toggle */}
          <section>
            <h2 className="text-h3 font-heading font-semibold text-on-surface mb-4">Interview Mode</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setSelectedMode('voice')}
                className={`bg-surface-container-lowest rounded-xl p-4 flex items-center gap-4 cursor-pointer relative ${
                  selectedMode === 'voice'
                    ? 'border-2 border-primary shadow-soft'
                    : 'border border-outline-variant hover:border-outline hover:shadow-sm'
                } transition-all`}
              >
                {selectedMode === 'voice' && (
                  <div className="absolute top-2 right-2 text-primary">
                    <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>radio_button_checked</span>
                  </div>
                )}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${selectedMode === 'voice' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  <span className="material-symbols-outlined">mic</span>
                </div>
                <div>
                  <h4 className="text-body-md font-semibold text-on-surface">Voice Interview</h4>
                  <p className="text-body-sm text-on-surface-variant text-xs mt-1">Realistic spoken interaction</p>
                </div>
              </div>
              <div
                onClick={() => setSelectedMode('text')}
                className={`bg-surface-container-lowest rounded-xl p-4 flex items-center gap-4 cursor-pointer relative ${
                  selectedMode === 'text'
                    ? 'border-2 border-primary shadow-soft'
                    : 'border border-outline-variant hover:border-outline hover:shadow-sm'
                } transition-all group`}
              >
                {selectedMode === 'text' && (
                  <div className="absolute top-2 right-2 text-primary">
                    <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>radio_button_checked</span>
                  </div>
                )}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${selectedMode === 'text' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant group-hover:text-primary'} transition-colors`}>
                  <span className="material-symbols-outlined">keyboard</span>
                </div>
                <div>
                  <h4 className="text-body-md font-medium text-on-surface group-hover:text-primary transition-colors">Text-based Practice</h4>
                  <p className="text-body-sm text-on-surface-variant text-xs mt-1">Chat-based Q&A style</p>
                </div>
              </div>
            </div>
          </section>

          {/* Start Button */}
          <div className="pt-6 mt-4 border-t border-outline-variant/30 flex justify-end">
            <button
              onClick={handleStartPractice}
              className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary text-body-lg px-8 py-4 rounded-xl shadow-sm transition-colors duration-200 flex items-center gap-2 font-medium"
            >
              Start Practice
              <span className="material-symbols-outlined text-xl">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      <div className="h-20" />
    </>
  );
}
