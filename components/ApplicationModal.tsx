
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Job, Application, ApplicationStatus, Question, InterviewTranscriptEntry, User, CvProfile } from '../types';
import Card from './common/Card';
import Spinner from './common/Spinner';
import { analyzeCv, generateMcqs, generateCodingQuestion, evaluateCodingSolution, generateFinalReport } from '../services/geminiService';
import { extractTextFromFile } from '../services/fileParsingService';
import LiveInterview from './LiveInterview';
import ReportView from './common/ReportView';
import CheckCircleIcon from './icons/CheckCircleIcon';
import XCircleIcon from './icons/XCircleIcon';
import DocumentTextIcon from './icons/DocumentTextIcon';
import ClipboardListIcon from './icons/ClipboardListIcon';
import CodeBracketIcon from './icons/CodeBracketIcon';
import CloudArrowUpIcon from './icons/CloudArrowUpIcon';
import BriefcaseIcon from './icons/BriefcaseIcon';

interface ApplicationModalProps {
  job: Job;
  application: Application;
  onUpdateApplication: (applicationId: string, updates: Partial<Application>) => void;
  onClose: () => void;
  currentUser: User;
}

const STAGES = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.MCQ,
  ApplicationStatus.CODING,
  ApplicationStatus.INTERVIEW,
  ApplicationStatus.COMPLETE,
];

const STAGE_TITLES: { [key in ApplicationStatus]?: string } = {
  [ApplicationStatus.APPLIED]: 'CV Screening',
  [ApplicationStatus.CV_ANALYSIS_COMPLETE]: 'CV Screening',
  [ApplicationStatus.MCQ]: 'MCQ Test',
  [ApplicationStatus.MCQ_COMPLETE]: 'MCQ Test',
  [ApplicationStatus.CODING]: 'Coding Challenge',
  [ApplicationStatus.CODING_COMPLETE]: 'Coding Challenge',
  [ApplicationStatus.INTERVIEW]: 'AI Interview',
  [ApplicationStatus.COMPLETE]: 'Process Complete',
};

const CvUploadStage: React.FC<{
  isLoading: boolean;
  onSubmit: (cv: string, profile: CvProfile | undefined) => void;
}> = ({ isLoading, onSubmit }) => {
  const [cv, setCv] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [parsingError, setParsingError] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processCvText = (text: string) => {
      setCv(text);
  };

  const handleFile = async (file: File) => {
    setParsingError(null);
    setIsReadingFile(true);
    try {
        const text = await extractTextFromFile(file);
        if (text.length < 50) {
            setParsingError("The file seems empty or could not be read properly. Please check the content or paste it manually.");
            setCv(text);
        } else {
            processCvText(text);
        }
    } catch (err) {
        setParsingError(err instanceof Error ? err.message : "Failed to read file.");
    } finally {
        setIsReadingFile(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          handleFile(e.target.files[0]);
      }
  };

  return (
    <div className="text-center">
      <div className="mx-auto bg-primary-100 rounded-full h-16 w-16 flex items-center justify-center">
        <DocumentTextIcon className="h-8 w-8 text-primary-700" />
      </div>
      <h3 className="text-xl font-bold text-slate-800 mt-4">CV Screening</h3>
      <p className="text-sm text-slate-600 my-4 max-w-lg mx-auto">
        Upload your CV (PDF or Word) or paste the text below. Our AI will extract your details and analyze your eligibility.
      </p>

      {/* Upload Zone */}
      <div 
        className={`border-2 border-dashed rounded-xl p-8 mb-6 transition-colors cursor-pointer ${isDragOver ? 'border-primary bg-primary-50' : 'border-slate-300 hover:border-primary hover:bg-slate-50'}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
      >
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept=".pdf,.docx" 
            onChange={onFileSelect}
          />
          
          {isReadingFile ? (
              <div className="flex flex-col items-center justify-center py-2">
                  <Spinner />
                  <p className="mt-2 text-sm text-primary font-semibold">Reading document...</p>
              </div>
          ) : (
              <div className="flex flex-col items-center justify-center">
                <CloudArrowUpIcon className="h-10 w-10 text-slate-400 mb-2" />
                <p className="text-sm font-semibold text-slate-700">Click to upload or drag and drop</p>
                <p className="text-xs text-slate-500 mt-1">PDF or DOCX (Max 5MB)</p>
              </div>
          )}
      </div>

      {parsingError && (
          <div className="mb-4 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-200">
              {parsingError}
          </div>
      )}

      <div className="text-left mb-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">CV Text Content</label>
      </div>
      <textarea
            className="w-full h-64 p-3 border border-slate-300 rounded-md focus:ring-primary focus:border-primary text-sm font-mono"
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            placeholder="Extracted text will appear here. You can also paste manually..."
            aria-label="CV Content Input"
      />

      <button
        onClick={() => onSubmit(cv, undefined)}
        disabled={isLoading || isReadingFile || !cv.trim()}
        className="w-full sm:w-auto mt-6 bg-primary text-white px-8 py-3 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center mx-auto"
      >
        {isLoading ? <Spinner /> : 'Submit for Job Analysis'}
      </button>
    </div>
  );
};

const CvAnalysisResultStage: React.FC<{
  application: Application;
  isLoading: boolean;
  onNext: () => void;
}> = ({ application, isLoading, onNext }) => {
  const isMatch = application.cvIsMatch;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
        <div className="lg:col-span-3">
             <h3 className="text-lg font-bold text-slate-800 mb-2">AI Analysis Feedback</h3>
             <div className="bg-slate-100 p-4 rounded-md text-sm text-slate-700 whitespace-pre-wrap h-64 overflow-y-auto">
                {application.cvAnalysis}
            </div>
             {application.cvProfile && (
                 <div className="mt-4 p-4 bg-white border border-slate-200 rounded-lg">
                     <h4 className="font-bold text-sm text-slate-700 mb-2 flex items-center gap-2"><BriefcaseIcon/> Extracted Experience Summary</h4>
                     <ul className="space-y-2 text-sm text-slate-600">
                         {application.cvProfile.experience.slice(0, 3).map((exp, i) => (
                             <li key={i}><strong>{exp.role}</strong> at {exp.company} ({exp.duration})</li>
                         ))}
                     </ul>
                 </div>
             )}
        </div>
        <div className="lg:col-span-2">
            <Card className={`text-center p-6 ${isMatch ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                {isMatch ? (
                    <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto" />
                ) : (
                    <XCircleIcon className="h-16 w-16 text-red-500 mx-auto" />
                )}
                <h4 className={`text-xl font-bold mt-4 ${isMatch ? 'text-green-800' : 'text-red-800'}`}>
                    {isMatch ? "CV Matched!" : "Not a Match"}
                </h4>
                <p className={`text-sm mt-2 ${isMatch ? 'text-green-700' : 'text-red-700'}`}>
                    {isMatch 
                        ? "Congratulations! Your CV aligns with the job requirements. You can proceed to the next stage."
                        : "Unfortunately, your CV was not a strong enough match for this role to proceed."
                    }
                </p>
                {isMatch && (
                    <button onClick={onNext} disabled={isLoading} className="w-full mt-6 bg-primary text-white px-4 py-2.5 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center">
                        {isLoading ? <Spinner /> : 'Start MCQ Test'}
                    </button>
                )}
            </Card>
        </div>
    </div>
  );
};

const McqStage: React.FC<{
  questions: Question[];
  isLoading: boolean;
  onSubmit: (answers: (string | undefined)[]) => void;
}> = ({ questions, isLoading, onSubmit }) => {
    const [answers, setAnswers] = useState<(string | undefined)[]>(Array(questions.length).fill(undefined));

    const handleAnswerChange = (qIndex: number, option: string) => {
        const newAnswers = [...answers];
        newAnswers[qIndex] = option;
        setAnswers(newAnswers);
    };

    const isAllAnswered = answers.every(a => a !== undefined);

    return (
        <div>
            <div className="text-center mb-8">
                 <div className="mx-auto bg-primary-100 rounded-full h-16 w-16 flex items-center justify-center">
                    <ClipboardListIcon className="h-8 w-8 text-primary-700" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mt-4">Multiple Choice Question Test</h3>
                <p className="text-sm text-slate-600 mt-2">Please answer all {questions.length} questions to the best of your ability.</p>
            </div>
            <div className="space-y-8">
                {questions.map((q, qIndex) => (
                    <div key={qIndex} className="bg-white shadow-md rounded-2xl p-5 border border-slate-200">
                        <p className="font-semibold text-slate-700">{qIndex + 1}. {q.question}</p>
                        <div className="space-y-2 mt-3">
                            {q.options?.map((option, oIndex) => (
                                <label key={oIndex} className="flex items-center p-3 rounded-md hover:bg-primary-100 cursor-pointer border border-transparent has-[:checked]:bg-primary-100 has-[:checked]:border-primary-300 transition-colors">
                                    <input type="radio" name={`question-${qIndex}`} value={option} checked={answers[qIndex] === option} onChange={() => handleAnswerChange(qIndex, option)} className="mr-3 h-4 w-4 text-primary focus:ring-primary-500 border-slate-300"/>
                                    <span className="text-sm text-slate-800">{option}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
             <button
                onClick={() => onSubmit(answers)}
                disabled={isLoading || !isAllAnswered}
                className="w-full sm:w-auto mt-6 bg-primary text-white px-8 py-3 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center mx-auto"
            >
                {isLoading ? <Spinner /> : 'Submit Answers'}
            </button>
        </div>
    );
};

const McqResultStage: React.FC<{
    application: Application;
    isLoading: boolean;
    onNext: () => void;
}> = ({ application, isLoading, onNext }) => {
    const score = application.mcqScore || 0;
    const total = application.mcqQuestions?.length || 5;
    const isPass = score >= 3;
    return (
        <div className="text-center">
            <Card className={`max-w-sm mx-auto p-6 ${isPass ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                 {isPass ? (
                    <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto" />
                ) : (
                    <XCircleIcon className="h-16 w-16 text-red-500 mx-auto" />
                )}
                <h3 className="text-xl font-bold mt-4">{isPass ? "Test Passed!" : "Test Failed"}</h3>
                <p className="text-slate-600 mt-2">Your score:</p>
                <p className="text-5xl font-bold my-2 text-slate-800">{score}<span className="text-3xl text-slate-500">/{total}</span></p>
                
                {isPass ? (
                    <>
                        <p className="text-green-700 text-sm mt-4">Great job! You've passed the MCQ test. The next step is a short coding challenge.</p>
                        <button onClick={onNext} disabled={isLoading} className="w-full mt-6 bg-primary text-white px-4 py-2.5 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center">
                            {isLoading ? <Spinner /> : 'Start Coding Challenge'}
                        </button>
                    </>
                ) : (
                    <p className="text-red-700 text-sm mt-4">
                        Unfortunately, you did not achieve the passing score for this stage. Thank you for your time.
                    </p>
                )}
            </Card>
        </div>
    );
};


const CodingStage: React.FC<{
  question: Question;
  isLoading: boolean;
  onSubmit: (solution: string) => void;
}> = ({ question, isLoading, onSubmit }) => {
  const [solution, setSolution] = useState('');
  return (
    <div>
        <div className="text-center mb-6">
            <div className="mx-auto bg-primary-100 rounded-full h-16 w-16 flex items-center justify-center">
                <CodeBracketIcon className="h-8 w-8 text-primary-700" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mt-4">Coding Challenge</h3>
            <p className="text-sm text-slate-600 mt-2">Please provide a solution for the following problem.</p>
        </div>
      <div className="bg-slate-100 p-4 rounded-md text-sm text-slate-700 my-4">
        <p className="font-bold mb-2 text-slate-800">Problem Statement:</p>
        <p className="whitespace-pre-wrap">{question.question}</p>
      </div>
      <textarea
        className="w-full h-64 p-3 border border-slate-300 rounded-md focus:ring-primary focus:border-primary font-mono text-sm"
        value={solution}
        onChange={(e) => setSolution(e.target.value)}
        placeholder="Write your code solution here..."
        aria-label="Coding solution input"
      />
      <button
        onClick={() => onSubmit(solution)}
        disabled={isLoading || !solution.trim()}
        className="w-full sm:w-auto mt-4 bg-primary text-white px-8 py-3 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center mx-auto"
      >
        {isLoading ? <Spinner /> : 'Submit Solution'}
      </button>
    </div>
  );
};


const CodingResultStage: React.FC<{
    application: Application;
    isLoading: boolean;
    onNext: () => void;
}> = ({ application, isLoading, onNext }) => {
    const isCorrect = application.codingIsCorrect;
    return (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
            <div className="lg:col-span-3">
                <h3 className="text-lg font-bold text-slate-800 mb-2">Code Evaluation Feedback</h3>
                <div className="bg-slate-100 p-4 rounded-md text-sm text-slate-700 whitespace-pre-wrap h-64 overflow-y-auto">
                    {application.codingResult}
                </div>
            </div>
            <div className="lg:col-span-2">
                <Card className={`text-center p-6 ${isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                    {isCorrect ? (
                        <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto" />
                    ) : (
                        <XCircleIcon className="h-16 w-16 text-red-500 mx-auto" />
                    )}
                    <h4 className={`text-xl font-bold mt-4 ${isCorrect ? 'text-green-800' : 'text-red-800'}`}>
                        {isCorrect ? "Solution Correct!" : "Solution Incorrect"}
                    </h4>
                    <p className={`text-sm mt-2 ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                        {isCorrect 
                            ? "Excellent! Your solution passed our evaluation. The final stage is a live interview with our AI."
                            : "Unfortunately, your solution was not correct. Thank you for your time."
                        }
                    </p>
                    {isCorrect && (
                        <button onClick={onNext} disabled={isLoading} className="w-full mt-6 bg-primary text-white px-4 py-2.5 rounded-lg font-bold hover:bg-primary-800 disabled:bg-slate-400 flex items-center justify-center">
                            {isLoading ? <Spinner /> : 'Start AI Interview'}
                        </button>
                    )}
                </Card>
            </div>
        </div>
    );
};

const ApplicationModal: React.FC<ApplicationModalProps> = ({ job, application, onUpdateApplication, onClose, currentUser }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentStageIndex = useMemo(() => {
    const stage = Object.values(ApplicationStatus).find(s => s === application.status);
    const mainStage = STAGES.find(s => STAGE_TITLES[s] === STAGE_TITLES[stage!]);
    return STAGES.indexOf(mainStage!);
  }, [application.status]);


  const handleApiCall = async (apiCall: () => Promise<Partial<Application>>) => {
    setIsLoading(true);
    setError(null);
    try {
      const updates = await apiCall();
      onUpdateApplication(application.id, updates);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCvSubmit = (cvText: string, cvProfile: CvProfile | undefined) => handleApiCall(async () => {
    const { isMatch, analysis } = await analyzeCv(cvText, job.description);
    
    // If CV does not match, generate report and complete application immediately.
    if (!isMatch) {
        const updatedAppForReport: Partial<Application> = {
            ...application,
            cv: cvText,
            cvProfile: cvProfile,
            cvAnalysis: analysis,
            cvIsMatch: isMatch
        };
        const report = await generateFinalReport(updatedAppForReport, job, currentUser.name);
        return {
            cv: cvText,
            cvProfile: cvProfile,
            cvAnalysis: analysis,
            cvIsMatch: isMatch,
            status: ApplicationStatus.COMPLETE,
            finalReport: report
        };
    }

    return { 
      cv: cvText,
      cvProfile: cvProfile,
      cvAnalysis: analysis, 
      cvIsMatch: isMatch,
      status: ApplicationStatus.CV_ANALYSIS_COMPLETE 
    };
  });

  const handleStartMcq = () => handleApiCall(async () => {
    const questions = await generateMcqs(job.description);
    return { mcqQuestions: questions, status: ApplicationStatus.MCQ };
  });

  const handleMcqSubmit = (answers: (string | undefined)[]) => handleApiCall(async () => {
    let score = 0;
    application.mcqQuestions?.forEach((q, index) => {
        if (q.answer === answers[index]) {
            score++;
        }
    });

    // Fail if score is less than 3/5
    if (score < 3) {
        const updatedAppForReport: Partial<Application> = {
            ...application,
            mcqScore: score
        };
        const report = await generateFinalReport(updatedAppForReport, job, currentUser.name);
        return {
            mcqScore: score,
            status: ApplicationStatus.COMPLETE,
            finalReport: report
        };
    }

    return { mcqScore: score, status: ApplicationStatus.MCQ_COMPLETE };
  });
  
  const handleStartCoding = () => handleApiCall(async () => {
    const question = await generateCodingQuestion(job.description);
    return { codingQuestion: question, status: ApplicationStatus.CODING };
  });

  const handleCodingSubmit = (solution: string) => handleApiCall(async () => {
    const { isCorrect, feedback } = await evaluateCodingSolution(application.codingQuestion!.question, solution);
    
    // If solution is incorrect, generate report and complete application immediately.
    if (!isCorrect) {
        const updatedAppForReport: Partial<Application> = {
            ...application,
            codingSolution: solution,
            codingResult: feedback,
            codingIsCorrect: isCorrect
        };
        const report = await generateFinalReport(updatedAppForReport, job, currentUser.name);
        return {
            codingSolution: solution,
            codingResult: feedback,
            codingIsCorrect: isCorrect,
            status: ApplicationStatus.COMPLETE,
            finalReport: report
        };
    }

    return { 
      codingSolution: solution, 
      codingResult: feedback,
      codingIsCorrect: isCorrect, 
      status: ApplicationStatus.CODING_COMPLETE 
    };
  });
  
  const handleStartInterview = () => {
    onUpdateApplication(application.id, { status: ApplicationStatus.INTERVIEW });
  };
  
  const handleInterviewComplete = (transcript: InterviewTranscriptEntry[]) => handleApiCall(async () => {
    const finalReport = await generateFinalReport({ ...application, interviewTranscript: transcript }, job, currentUser.name);
    return { interviewTranscript: transcript, finalReport, status: ApplicationStatus.COMPLETE };
  });

  const renderContent = () => {
    switch (application.status) {
      case ApplicationStatus.APPLIED:
        return <CvUploadStage onSubmit={handleCvSubmit} isLoading={isLoading} />;
      case ApplicationStatus.CV_ANALYSIS_COMPLETE:
        return <CvAnalysisResultStage application={application} onNext={handleStartMcq} isLoading={isLoading} />;
      case ApplicationStatus.MCQ:
        return application.mcqQuestions ? <McqStage questions={application.mcqQuestions} onSubmit={handleMcqSubmit} isLoading={isLoading} /> : <div className="flex justify-center p-8"><Spinner/></div>;
      case ApplicationStatus.MCQ_COMPLETE:
        return <McqResultStage application={application} onNext={handleStartCoding} isLoading={isLoading} />;
      case ApplicationStatus.CODING:
        return application.codingQuestion ? <CodingStage question={application.codingQuestion} onSubmit={handleCodingSubmit} isLoading={isLoading} /> : <div className="flex justify-center p-8"><Spinner/></div>;
      case ApplicationStatus.CODING_COMPLETE:
        return <CodingResultStage application={application} onNext={handleStartInterview} isLoading={isLoading} />;
      case ApplicationStatus.INTERVIEW:
        return <LiveInterview language={job.interviewLanguage} onInterviewComplete={handleInterviewComplete} />;
      case ApplicationStatus.COMPLETE:
        return application.finalReport 
          ? <div>
              <h3 className="text-xl font-bold text-slate-800 mb-4 text-center">Application Report</h3>
              <ReportView report={application.finalReport} />
            </div>
          : <div className="flex justify-center p-8"><Spinner/></div>;
      default:
        return <p>Loading application state...</p>;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-30 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-4xl max-h-[90vh] flex flex-col relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-slate-800 z-10" aria-label="Close application modal">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="p-2 sm:p-6 border-b border-slate-200">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{job.title}</h2>
            <p className="text-sm text-slate-500">Application Progress</p>
        </div>

        <div className="px-6 py-4">
            <ol className="flex items-center w-full">
                {STAGES.map((stage, index) => (
                    <li key={stage} className={`flex w-full items-center ${index < STAGES.length -1 ? "after:content-[''] after:w-full after:h-1 after:border-b after:border-4 after:inline-block" : ''} ${index <= currentStageIndex ? 'text-primary after:border-primary' : 'text-slate-400 after:border-slate-200'}`}>
                        <span className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${index <= currentStageIndex ? 'bg-primary text-white' : 'bg-slate-200'}`} aria-current={index === currentStageIndex ? 'step' : undefined}>
                            {index + 1}
                        </span>
                    </li>
                ))}
            </ol>
             <div className="hidden sm:flex justify-between mt-2 text-xs font-semibold">
                {STAGES.map(stage => <span key={stage} className="flex-1 text-center">{STAGE_TITLES[stage]}</span>)}
             </div>
        </div>

        <div className="flex-grow overflow-y-auto p-6 bg-slate-50 rounded-md">
          {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md mb-4" role="alert">{error}</div>}
          {renderContent()}
        </div>
      </Card>
    </div>
  );
};

export default ApplicationModal;
