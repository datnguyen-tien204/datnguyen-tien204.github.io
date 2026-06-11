import { useState, useEffect } from 'react';
import AIInterviewer from '../../components/avatar/interview/AIInterviewer';
import ControlPanel from '../../components/avatar/interview/ControlPanel';
import HintsPanel from '../../components/avatar/interview/HintsPanel';

export default function PracticeSession() {
  const [question, setQuestion] = useState("Can you describe a challenging project you've worked on recently? I'm particularly interested in how you managed tight deadlines and shifting requirements.");
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions] = useState(5);
  const [elapsed, setElapsed] = useState('00:00');

  useEffect(() => {
    let interval;
    const parse = (s) => {
      const [m, sec] = s.split(':').map(Number);
      return m * 60 + sec;
    };
    let total = parse(elapsed);
    interval = setInterval(() => {
      total += 1;
      const mm = String(Math.floor(total / 60)).padStart(2, '0');
      const ss = String(total % 60).padStart(2, '0');
      setElapsed(`${mm}:${ss}`);
    }, 1000);
    return () => clearInterval(interval);
  }, [elapsed]);

  const handleNext = () => {
    if (questionNumber < totalQuestions) {
      setQuestionNumber(n => n + 1);
      setQuestion("Tell me about a time you had to lead a project with a tight deadline and limited resources. How did you prioritize and what was the outcome?");
      setElapsed('00:00');
    }
  };

  return (
    <div className="flex-grow p-4 md:p-6 lg:p-10 w-full max-w-[1280px] mx-auto pb-24 md:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
        {/* Left Panel: AI Interviewer */}
        <div className="col-span-1 lg:col-span-7 xl:col-span-8">
          <AIInterviewer
            question={question}
            questionNumber={questionNumber}
            totalQuestions={totalQuestions}
            elapsed={elapsed}
          />
        </div>

        {/* Right Panel: Controls + Hints */}
        <div className="col-span-1 lg:col-span-5 xl:col-span-4 flex flex-col gap-6">
          <ControlPanel showHintToggle={true} />
          <HintsPanel />
        </div>
      </div>
    </div>
  );
}
