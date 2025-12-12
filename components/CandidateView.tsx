import React, { useState } from 'react';
import { Job, Application, ApplicationStatus, User } from '../types';
import Card from './common/Card';
import ApplicationModal from './ApplicationModal';

interface CandidateViewProps {
  jobs: Job[];
  applications: Application[];
  onApply: (jobId: string) => void;
  onUpdateApplication: (applicationId: string, updates: Partial<Application>) => void;
  currentUser: User;
}

const CandidateView: React.FC<CandidateViewProps> = ({ jobs, applications, onApply, onUpdateApplication, currentUser }) => {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const getApplicationForJob = (jobId: string) => applications.find(app => app.jobId === jobId);
  
  const selectedApplication = applications.find(app => app.jobId === selectedJobId);
  const selectedJob = jobs.find(j => j.id === selectedJobId);

  return (
    <div>
      <h2 className="text-3xl font-bold mb-8 text-slate-800">Available Jobs</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {jobs.map(job => {
          const application = getApplicationForJob(job.id);
          return (
            <Card key={job.id} className="flex flex-col transform hover:-translate-y-1 transition-transform duration-300">
              <div className="flex-grow">
                <div className='mb-3'>
                  <span className="text-xs font-semibold bg-primary-100 text-primary-800 px-2.5 py-1 rounded-full">{job.interviewLanguage} Interview</span>
                </div>
                <h3 className="font-bold text-xl text-slate-800">{job.title}</h3>
                <p className="text-sm text-slate-600 mt-2 mb-4">{job.description}</p>
              </div>
              <div className="mt-auto pt-4">
                {!application ? (
                  <button 
                    onClick={() => onApply(job.id)}
                    className="w-full bg-accent text-slate-900 px-4 py-2.5 rounded-lg font-bold hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                  >
                    Apply Now
                  </button>
                ) : (
                  <button 
                    onClick={() => setSelectedJobId(job.id)}
                    className={`w-full text-white px-4 py-2.5 rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                      application.status === ApplicationStatus.COMPLETE
                        ? 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                        : 'bg-primary hover:bg-primary-800 focus:ring-primary-500'
                    }`}
                  >
                    {application.status === ApplicationStatus.COMPLETE ? 'View Report' : 'Continue Application'}
                  </button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {selectedApplication && selectedJob && (
        <ApplicationModal 
          currentUser={currentUser}
          job={selectedJob}
          application={selectedApplication}
          onUpdateApplication={onUpdateApplication}
          onClose={() => setSelectedJobId(null)}
        />
      )}
    </div>
  );
};

export default CandidateView;