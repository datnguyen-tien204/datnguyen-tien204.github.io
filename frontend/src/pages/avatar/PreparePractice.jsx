import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getLearningPath } from '../../services/api';

export default function PreparePractice() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [path, setPath] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getLearningPath(id);
        setPath(data);
      } catch {
        setPath({ title: 'Learning Path', category: 'General' });
      }
    };
    load();
  }, [id]);

  const objectives = [
    { title: 'Understanding Core Concepts', desc: 'Master the fundamental principles of the topic through structured lessons and examples.' },
    { title: 'Practical Application', desc: 'Apply your knowledge through real interview scenarios and hands-on exercises.' },
    { title: 'Interview Preparation', desc: 'Develop the skills and confidence needed to excel in your interview.' },
  ];

  return (
    <main className="flex-grow flex justify-center items-start pt-12 md:pt-16 px-4 pb-16">
      <div className="w-full max-w-[760px] flex flex-col gap-10 md:gap-12">
        {/* Header Section */}
        <div className="flex flex-col gap-2 text-center pt-4 md:pt-6">
          <p className="text-label-caps font-semibold text-primary uppercase tracking-[0.1em] mb-1">Practice Session</p>
          <h1 className="text-[36px] md:text-h1 font-heading text-on-surface font-extrabold tracking-tight mb-1">{path?.title || 'Loading...'}</h1>
          <p className="text-body-lg text-on-surface-variant max-w-[540px] mx-auto mt-2 leading-relaxed">
            Prepare to demonstrate your knowledge and skills in this mock interview session.
          </p>
        </div>

        {/* Objectives */}
        <div className="flex flex-col gap-4 md:gap-6">
          {/* Main Objective Card */}
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 p-6 md:p-10 shadow-sm hover:shadow-md transition-shadow duration-300">
            <div className="flex items-center gap-4 mb-10 pb-4 border-b border-outline-variant/30">
              <div className="w-12 h-12 rounded-xl bg-primary-container/30 flex items-center justify-center text-primary border border-primary/10">
                <span className="material-symbols-outlined text-[24px]">flag</span>
              </div>
              <h2 className="text-[22px] font-heading text-on-surface font-semibold tracking-tight">Key Learning Objectives</h2>
            </div>
            <ul className="flex flex-col gap-6">
              {objectives.map((obj, i) => (
                <li key={i} className="flex items-start gap-4 group">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1 shrink-0 group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <span className="material-symbols-outlined text-[18px]">check</span>
                  </div>
                  <div className="pt-1">
                    <p className="text-[17px] text-on-surface font-semibold mb-1">{obj.title}</p>
                    <p className="text-[15px] text-on-surface-variant leading-relaxed">{obj.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Achievement Note Card */}
          <div className="bg-primary/5 rounded-xl border-2 border-primary/20 p-6 md:p-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-[#6cf8bb]/50 flex items-center justify-center text-[#00714d] border border-[#006c49]/10">
              <span className="material-symbols-outlined text-[28px]">emoji_events</span>
            </div>
            <div>
              <h3 className="text-[20px] font-heading text-on-surface font-semibold tracking-tight mb-1">What you should achieve</h3>
              <p className="text-[16px] text-on-surface-variant leading-relaxed">
                By the end of this session, you should be able to articulate your knowledge clearly and demonstrate competence in the topic area.
              </p>
            </div>
          </div>
        </div>

        {/* Action */}
        <div className="flex justify-center mt-4 md:mt-6 mb-10">
          <button
            onClick={() => navigate('/practice/session')}
            className="bg-primary text-on-primary hover:bg-primary/90 text-[16px] font-semibold py-3.5 px-12 rounded-xl transition-all flex items-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
          >
            Next: Start Practice
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </main>
  );
}
