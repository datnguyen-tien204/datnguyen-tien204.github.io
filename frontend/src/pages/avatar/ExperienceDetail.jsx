import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getLearningPath } from '../../services/api';

const AUTHOR_IMG = 'https://lh3.googleusercontent.com/aida-public/AB6AXuCtwqbXU_XNDeLQgvRSCp_jGlkVPBd-K27XS3G4xdr1rd5ZfZaktQURZSkVgj9CoKyCeoVsPXq8oYAiIhxEcXfkmXS-oz8NUNUOr_L9heoYfdHbs_CqURPJ2jfbXFOatIUYGZLuY0MsIJ21pO21yP8Z1y-BY6xARmdBESIKta7cOTSpfp0vQIWpeEDQYeCrULlq0vf1tYzeMOt0F8r8Gypl9kZysON8u6e4tHEYYjYaeO1gMZOtgVEfp-jbpUGi9QKauMTtMmYuhQEL';

export default function ExperienceDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [path, setPath] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getLearningPath(id);
        setPath(data);
      } catch {
        // use fallback
        setPath({
          title: 'Scaling to 1M Users',
          category: 'System Design',
          description: 'A comprehensive walkthrough of scaling a monolith to microservices.',
          instructor: 'David Chen',
          instructor_title: 'Staff Engineer at TechCorp',
          estimated_hours: 10,
          lessons: [],
        });
      }
      setLoading(false);
    };
    load();
  }, [id]);

  const handlePracticeNow = () => {
    navigate(`/experience/${id}/prepare`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="relative">
      <main className="flex-1 max-w-[900px] mx-auto w-full px-6 py-12 lg:py-16">
        <article className="w-full mx-auto">
          {/* Meta Info */}
          <div className="flex items-center gap-4 mb-6">
            <span className="bg-primary text-white px-3 py-1 rounded-full text-label-sm font-semibold">{path?.category || 'Learning'}</span>
            <span className="text-on-surface-variant text-body-sm flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span> {path?.estimated_hours || 10} hours
            </span>
          </div>

          {/* Title */}
          <h1 className="text-h1 font-heading font-extrabold text-on-surface mb-8">{path?.title || 'Learning Path'}</h1>

          {/* Author Profile */}
          <div className="flex items-center gap-4 mb-12 pb-8 border-b border-slate-200/60">
            <img
              alt={path?.instructor || 'Instructor'}
              className="w-12 h-12 rounded-full object-cover border border-outline-variant/30"
              src={AUTHOR_IMG}
            />
            <div>
              <div className="text-body-md font-bold text-on-surface">{path?.instructor || 'Instructor'}</div>
              <div className="text-body-sm text-on-surface-variant">{path?.instructor_title || ''}</div>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-blue max-w-none mb-16">
            <p className="text-body-lg text-on-surface mb-8 leading-relaxed">
              {path?.description || 'A comprehensive learning path designed to help you master the skills needed for your interview preparation.'}
            </p>

            <div className="bg-white p-8 rounded-xl ambient-shadow border border-slate-100 mb-8">
              <h2 className="text-h2 font-heading font-extrabold text-on-surface mb-4">What you'll learn</h2>
              <p className="text-body-md text-on-surface-variant">
                This path covers essential concepts, practical exercises, and real-world scenarios to help you prepare effectively for your interview.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white p-8 rounded-xl ambient-shadow border border-slate-100">
                <h3 className="text-h3 font-heading font-extrabold text-on-surface mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>database</span>
                  Core Concepts
                </h3>
                <p className="text-body-md text-on-surface-variant">
                  Learn the fundamental principles and build a solid foundation for your interview preparation.
                </p>
              </div>
              <div className="bg-white p-8 rounded-xl ambient-shadow border border-slate-100">
                <h3 className="text-h3 font-heading font-extrabold text-on-surface mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>dns</span>
                  Practical Application
                </h3>
                <p className="text-body-md text-on-surface-variant">
                  Apply what you learn with hands-on exercises and real interview scenarios.
                </p>
              </div>
            </div>
          </div>

          {/* Call to Action */}
          <div className="bg-blue-50/50 p-10 rounded-2xl border border-blue-100/50 text-center ambient-shadow">
            <h2 className="text-h2 font-heading font-extrabold text-on-surface mb-3">Ready to test your knowledge?</h2>
            <p className="text-body-md text-on-surface-variant mb-8">Start an AI-guided mock interview based on this learning path.</p>
            <button
              onClick={handlePracticeNow}
              className="bg-primary-container text-white text-label-md font-semibold py-3 px-8 rounded-xl hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2 mx-auto"
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
              Practice Now
            </button>
          </div>
        </article>
      </main>

      {/* Mobile sticky CTA */}
      <div className="sticky bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-slate-200/60 p-4 lg:hidden z-20 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <button
          onClick={handlePracticeNow}
          className="w-full bg-primary-container text-white font-semibold py-3 px-6 rounded-xl hover:opacity-90 transition-all shadow-sm flex items-center justify-center gap-2 text-label-md"
        >
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
          Practice Now
        </button>
      </div>
    </div>
  );
}
