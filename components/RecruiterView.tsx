
import React, { useState } from 'react';
import { Job, Application, InterviewLanguage, ApplicationStatus, User } from '../types';
import Card from './common/Card';
import ReportView from './common/ReportView';

const JobPostingForm: React.FC<{ onJobPost: (job: Omit<Job, 'id' | 'status' | 'recruiterId'>) => void, onClose: () => void }> = ({ onJobPost, onClose }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [interviewLanguage, setInterviewLanguage] = useState<InterviewLanguage>('English');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;
    onJobPost({ title, description, interviewLanguage });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20 p-4">
      <Card className="w-full max-w-lg bg-background">
        <h2 className="text-2xl font-bold mb-4 text-slate-800">Post a New Job</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Job Title</label>
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              className="w-full p-2 border border-slate-300 rounded-md focus:ring-primary focus:border-primary" 
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Job Description</label>
            <textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)}
              className="w-full h-32 p-2 border border-slate-300 rounded-md focus:ring-primary focus:border-primary"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">Interview Language</label>
            <select
              value={interviewLanguage}
              onChange={e => setInterviewLanguage(e.target.value as InterviewLanguage)}
              className="w-full p-2 border border-slate-300 rounded-md bg-white focus:ring-primary focus:border-primary"
            >
              <option value="English">English</option>
              <option value="Urdu">Urdu</option>
              <option value="English/Urdu">English/Urdu (Bilingual)</option>
            </select>
          </div>
          <div className="flex justify-end gap-4 mt-6">
            <button type="button" onClick={onClose} className="bg-slate-200 text-slate-800 px-4 py-2 rounded-md hover:bg-slate-300 font-semibold">Cancel</button>
            <button type="submit" className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-800 font-semibold">Submit for Approval</button>
          </div>
        </form>
      </Card>
    </div>
  );
};

interface RecruiterViewProps {
    jobs: Job[];
    applications: Application[];
    onJobPost: (job: Omit<Job, 'id' | 'status' | 'recruiterId'>) => void;
    recruiter: User;
    users: User[];
}

const RecruiterView: React.FC<RecruiterViewProps> = ({ jobs, applications, onJobPost, recruiter, users }) => {
  const [isPostingJob, setIsPostingJob] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  const recruiterJobs = jobs.filter(job => job.recruiterId === recruiter.id);

  const getCandidateName = (candidateId: string) => {
    return users.find(u => u.id === candidateId)?.name || 'Unknown Candidate';
  };

  const getStatusChip = (status: ApplicationStatus) => {
    const chipClasses = "text-xs font-semibold px-2.5 py-1 rounded-full";
    switch (status) {
        case ApplicationStatus.APPLIED: return <span className={`${chipClasses} bg-blue-100 text-blue-800`}>Applied</span>;
        case ApplicationStatus.COMPLETE: return <span className={`${chipClasses} bg-green-100 text-green-800`}>Completed</span>;
        default: return <span className={`${chipClasses} bg-yellow-100 text-yellow-800`}>In Progress</span>;
    }
  }
  
  const jobForSelectedApp = selectedApp ? jobs.find(job => job.id === selectedApp.jobId) : null;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
            <h2 className="text-3xl font-bold text-slate-800">Recruiter Dashboard</h2>
            <p className="text-slate-600 mt-1">Welcome back, {recruiter.name}!</p>
        </div>
        <button 
          onClick={() => setIsPostingJob(true)}
          className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
        >
          + Post New Job
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className='space-y-6'>
            <h3 className="text-2xl font-semibold text-slate-700">Your Job Postings</h3>
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-4 -mr-4">
            {recruiterJobs.map(job => (
                <Card key={job.id}>
                <div className="flex justify-between items-start">
                    <div>
                        <h4 className="font-bold text-lg text-primary-700">{job.title}</h4>
                        <p className="text-sm text-slate-500">{job.status.replace('_', ' ')}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                        job.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        job.status === 'PENDING_APPROVAL' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                    }`}>{job.status.replace('_', ' ')}</span>
                </div>
                <div className="mt-4">
                    <h5 className="font-semibold text-sm mb-2 text-slate-600">Applicants</h5>
                    <ul className="space-y-2">
                        {applications.filter(app => app.jobId === job.id).map(app => (
                           <li key={app.id} onClick={() => setSelectedApp(app)} className={`text-sm text-slate-800 p-2.5 rounded-lg hover:bg-primary/10 cursor-pointer flex justify-between items-center transition-colors ${selectedApp?.id === app.id ? 'bg-primary/20' : ''}`}>
                               <span>{getCandidateName(app.candidateId)}</span>
                               {getStatusChip(app.status)}
                           </li>
                        ))}
                         {applications.filter(app => app.jobId === job.id).length === 0 && (
                            <li className="text-sm text-slate-500 px-2 py-1">No applicants yet.</li>
                         )}
                    </ul>
                </div>
                </Card>
            ))}
            </div>
        </div>
        <div className='sticky top-28'>
            <h3 className="text-2xl font-semibold mb-6 text-slate-700">Candidate Report</h3>
            <Card>
                {selectedApp && jobForSelectedApp ? (
                    <div className="max-h-[65vh] overflow-y-auto">
                        <h4 className="font-bold text-xl text-slate-800">Report for {getCandidateName(selectedApp.candidateId)}</h4>
                        <p className="text-sm text-slate-500 mb-6">Applying for: {jobForSelectedApp.title}</p>
                        {selectedApp.status === ApplicationStatus.COMPLETE && selectedApp.finalReport ? (
                            <ReportView report={selectedApp.finalReport} />
                        ) : (
                            <div className="mt-4 text-sm text-slate-500">Candidate is still in the application process. Current stage: <span className='font-semibold'>{selectedApp.status.replace('_', ' ')}</span></div>
                        )}
                    </div>
                ) : (
                    <div className="text-center py-20 text-slate-500">
                        <p>Select a candidate to view their report.</p>
                    </div>
                )}
            </Card>
        </div>
      </div>

      {isPostingJob && <JobPostingForm onJobPost={onJobPost} onClose={() => setIsPostingJob(false)} />}
    </div>
  );
};

export default RecruiterView;
