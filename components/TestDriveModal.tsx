
import React, { useState } from 'react';
import { Job, Question, InterviewTranscriptEntry } from '../types';
import Card from './common/Card';
import Spinner from './common/Spinner';
import { analyzeCv, generateMcqs, generateCodingQuestion, evaluateCodingSolution } from '../services/geminiService';
import LiveInterview from './LiveInterview';
import DocumentTextIcon from './icons/DocumentTextIcon';
import ClipboardListIcon from './icons/ClipboardListIcon';
import CodeBracketIcon from './icons/CodeBracketIcon';
import ChatBubbleLeftRightIcon from './icons/ChatBubbleLeftRightIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import XCircleIcon from './icons/XCircleIcon';

interface TestDriveModalProps {
  job: Job;
  onClose: () => void;
}

type Stage = 'CV' | 'MCQ' | 'CODING' | 'LIVE';

const TestDriveModal: React.FC<TestDriveModalProps> = ({ job, onClose }) => {
  const [activeStage, setActiveStage] = useState<Stage>('CV');
  const [isLoading, setIsLoading] = useState(false);

  // -- Local Ephemeral State (Not saved to DB) --
  
  // CV State
  const [cvText, setCvText] = useState('');
  const [cvResult, setCvResult] = useState<{ isMatch: boolean; analysis: string } | null>(null);

  // MCQ State
  const [mcqQuestions, setMcqQuestions] = useState<Question[] | null>(null);
  const [mcqAnswers, setMcqAnswers] = useState<(string | undefined)[]>([]);
  const [mcqScore, setMcqScore] = useState<number | null>(null);

  // Coding State
  const [codingQuestion, setCodingQuestion] = useState<Question | null>(null);
  const [codingSolution, setCodingSolution] = useState('');
  const [codingResult, setCodingResult] = useState<{ isCorrect: boolean; feedback: string } | null>(null);

  // Live State
  const [transcript, setTranscript] = useState<InterviewTranscriptEntry[] | null>(null);

  // --- Handlers ---

  const handleTestCv = async () => {
    if (!cvText.trim()) return;
    setIsLoading(true);
    try {
      const result = await analyzeCv(cvText, job.description);
      setCvResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateMcq = async () => {
    setIsLoading(true);
    setMcqScore(null);
    try {
      const qs = await generateMcqs(job.description);
      setMcqQuestions(qs);
      setMcqAnswers(Array(qs.length).fill(undefined));
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitMcq = () => {
    if (!mcqQuestions) return;
    let score = 0;
    mcqQuestions.forEach((q, idx) => {
      if (q.answer === mcqAnswers[idx]) score++;
    });
    setMcqScore(score);
  };

  const handleGenerateCode = async () => {
    setIsLoading(true);
    setCodingResult(null);
    try {
      const q = await generateCodingQuestion(job.description);
      setCodingQuestion(q);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!codingQuestion || !codingSolution.trim()) return;
    setIsLoading(true);
    try {
      const result = await evaluateCodingSolution(codingQuestion.question, codingSolution);
      setCodingResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Render Helpers ---

  const NavButton = ({ stage, label, icon }: { stage: Stage; label: string; icon: React.ReactNode }) => (
    <button
      onClick={() => setActiveStage(stage)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
        activeStage === stage 
          ? 'bg-primary text-white shadow-md' 
          : 'text-slate-600 hover:bg-primary-50 hover:text-primary'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-6xl h-[90vh] flex overflow-hidden p-0">
        
        {/* Sidebar */}
        <div className="w-64 bg-slate-50 border-r border-slate-200 flex flex-col p-4 shrink-0">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-800">Test Drive</h2>
            <p className="text-xs text-slate-500 mt-1">{job.title}</p>
            <div className="mt-2 px-2 py-1 bg-accent/20 text-accent-800 text-xs rounded border border-accent/30 font-semibold text-center">
              Sandbox Mode (No Save)
            </div>
          </div>
          
          <nav className="space-y-2">
            <NavButton stage="CV" label="CV Analysis" icon={<DocumentTextIcon className="w-5 h-5"/>} />
            <NavButton stage="MCQ" label="MCQ Test" icon={<ClipboardListIcon className="w-5 h-5"/>} />
            <NavButton stage="CODING" label="Coding Challenge" icon={<CodeBracketIcon className="w-5 h-5"/>} />
            <NavButton stage="LIVE" label="Live Interview" icon={<ChatBubbleLeftRightIcon />} />
          </nav>

          <div className="mt-auto">
            <button onClick={onClose} className="w-full px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 font-semibold text-sm">
              Exit Sandbox
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-white">
          
          {/* STAGE: CV */}
          {activeStage === 'CV' && (
            <div className="max-w-3xl mx-auto">
              <h3 className="text-2xl font-bold text-slate-800 mb-6">Test CV Analysis</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <textarea
                    className="w-full h-96 p-4 border border-slate-300 rounded-lg focus:ring-primary focus:border-primary text-sm"
                    placeholder="Paste dummy CV content here..."
                    value={cvText}
                    onChange={e => setCvText(e.target.value)}
                  />
                  <button
                    onClick={handleTestCv}
                    disabled={isLoading || !cvText}
                    className="mt-4 w-full bg-primary text-white py-2 rounded-lg font-bold hover:bg-primary-800 disabled:opacity-50"
                  >
                    {isLoading ? <Spinner /> : 'Analyze CV'}
                  </button>
                </div>
                <div>
                  {cvResult ? (
                     <div className={`p-6 rounded-lg border ${cvResult.isMatch ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex items-center gap-2 mb-4">
                          {cvResult.isMatch ? <CheckCircleIcon className="text-green-600"/> : <XCircleIcon className="text-red-600"/>}
                          <span className={`text-xl font-bold ${cvResult.isMatch ? 'text-green-800' : 'text-red-800'}`}>
                            {cvResult.isMatch ? 'Match' : 'No Match'}
                          </span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap">{cvResult.analysis}</p>
                     </div>
                  ) : (
                    <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400">
                      Result will appear here
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STAGE: MCQ */}
          {activeStage === 'MCQ' && (
            <div className="max-w-3xl mx-auto">
               <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800">Test MCQ Generation</h3>
                <button
                    onClick={handleGenerateMcq}
                    disabled={isLoading}
                    className="bg-primary text-white px-4 py-2 rounded-lg font-bold hover:bg-primary-800 disabled:opacity-50 text-sm"
                  >
                    {isLoading ? <Spinner /> : 'Generate New Questions'}
                  </button>
               </div>
               
               {mcqQuestions && (
                 <div className="space-y-6">
                   {mcqQuestions.map((q, i) => (
                     <div key={i} className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                       <p className="font-bold text-slate-800 mb-3">{i+1}. {q.question}</p>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                         {q.options?.map(opt => (
                           <label key={opt} className={`flex items-center p-2 rounded cursor-pointer border ${mcqAnswers[i] === opt ? 'bg-primary-50 border-primary' : 'border-transparent hover:bg-slate-100'}`}>
                             <input 
                              type="radio" 
                              name={`q-${i}`} 
                              checked={mcqAnswers[i] === opt} 
                              onChange={() => {
                                const newAns = [...mcqAnswers];
                                newAns[i] = opt;
                                setMcqAnswers(newAns);
                              }}
                              className="mr-2 text-primary focus:ring-primary"
                             />
                             <span className="text-sm">{opt}</span>
                           </label>
                         ))}
                       </div>
                       <div className="mt-3 text-xs font-semibold text-slate-500">
                          Correct Answer: <span className="text-green-600">{q.answer}</span>
                       </div>
                     </div>
                   ))}
                   
                   <div className="flex items-center gap-4 mt-6 p-4 bg-slate-100 rounded-lg">
                      <button onClick={handleSubmitMcq} className="bg-slate-800 text-white px-6 py-2 rounded-lg font-bold">Calculate Score</button>
                      {mcqScore !== null && (
                        <div className="text-xl font-bold">
                          Result: <span className={mcqScore >= 3 ? 'text-green-600' : 'text-red-600'}>{mcqScore} / {mcqQuestions.length}</span>
                        </div>
                      )}
                   </div>
                 </div>
               )}
               {!mcqQuestions && !isLoading && (
                 <div className="text-center py-20 text-slate-400 border-2 border-dashed border-slate-200 rounded-lg">
                   Click generate to create a fresh set of questions based on the job description.
                 </div>
               )}
            </div>
          )}

          {/* STAGE: CODING */}
          {activeStage === 'CODING' && (
            <div className="max-w-4xl mx-auto">
               <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800">Test Coding Challenge</h3>
                <button
                    onClick={handleGenerateCode}
                    disabled={isLoading}
                    className="bg-primary text-white px-4 py-2 rounded-lg font-bold hover:bg-primary-800 disabled:opacity-50 text-sm"
                  >
                    {isLoading ? <Spinner /> : 'Generate Problem'}
                  </button>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <div className="flex flex-col h-full">
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 min-h-[150px] mb-4">
                      {codingQuestion ? (
                        <p className="whitespace-pre-wrap text-sm text-slate-700">{codingQuestion.question}</p>
                      ) : (
                        <p className="text-slate-400 text-center mt-8">Problem statement will appear here...</p>
                      )}
                    </div>
                    <textarea 
                      className="flex-1 p-4 border border-slate-300 rounded-lg font-mono text-sm h-64 focus:ring-primary focus:border-primary"
                      placeholder="// Write solution code here..."
                      value={codingSolution}
                      onChange={e => setCodingSolution(e.target.value)}
                    />
                    <button 
                      onClick={handleSubmitCode}
                      disabled={isLoading || !codingQuestion}
                      className="mt-4 bg-slate-800 text-white py-2 rounded-lg font-bold hover:bg-slate-700 disabled:opacity-50"
                    >
                      {isLoading ? <Spinner /> : 'Evaluate Solution'}
                    </button>
                 </div>

                 <div>
                   {codingResult ? (
                      <div className={`h-full p-6 rounded-lg border ${codingResult.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex items-center gap-2 mb-4">
                          {codingResult.isCorrect ? <CheckCircleIcon className="text-green-600"/> : <XCircleIcon className="text-red-600"/>}
                          <span className={`text-xl font-bold ${codingResult.isCorrect ? 'text-green-800' : 'text-red-800'}`}>
                            {codingResult.isCorrect ? 'Pass' : 'Fail'}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-700 mb-2">AI Feedback:</h4>
                        <p className="text-slate-600 text-sm whitespace-pre-wrap">{codingResult.feedback}</p>
                     </div>
                   ) : (
                    <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400">
                      Evaluation result will appear here
                    </div>
                   )}
                 </div>
               </div>
            </div>
          )}

          {/* STAGE: LIVE */}
          {activeStage === 'LIVE' && (
             <div className="max-w-3xl mx-auto">
               <h3 className="text-2xl font-bold text-slate-800 mb-6">Test Live Interview</h3>
               <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg mb-6 text-sm text-blue-800">
                 <strong>Note:</strong> This is a simulation. The transcript is recorded here but not saved to any candidate profile.
               </div>
               
               {!transcript ? (
                 <LiveInterview 
                   language={job.interviewLanguage} 
                   onInterviewComplete={(t) => setTranscript(t)} 
                 />
               ) : (
                 <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
                   <div className="flex justify-between items-center mb-4">
                     <h4 className="font-bold text-xl text-slate-800">Session Transcript</h4>
                     <button onClick={() => setTranscript(null)} className="text-sm text-primary font-bold hover:underline">Restart Session</button>
                   </div>
                   <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                     {transcript.map((entry, i) => (
                       <div key={i} className={`flex ${entry.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`p-3 rounded-lg max-w-[80%] text-sm ${entry.speaker === 'user' ? 'bg-primary text-white' : 'bg-slate-100 text-slate-800'}`}>
                            <span className="text-xs opacity-75 uppercase block mb-1 font-bold">{entry.speaker}</span>
                            {entry.text}
                          </div>
                       </div>
                     ))}
                   </div>
                 </div>
               )}
             </div>
          )}

        </div>
      </Card>
    </div>
  );
};

export default TestDriveModal;
