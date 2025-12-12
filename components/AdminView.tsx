
import React, { useState } from 'react';
import { Job, JobStatus, Application, ApplicationStatus, User } from '../types';
import Card from './common/Card';
import ReportView from './common/ReportView';
import TestDriveModal from './TestDriveModal';
import SparklesIcon from './icons/SparklesIcon';

interface AdminViewProps {
  jobs: Job[];
  applications: Application[];
  onJobApproval: (jobId: string, status: JobStatus.APPROVED | JobStatus.REJECTED) => void;
  users: User[];
}

const AdminView: React.FC<AdminViewProps> = ({ jobs, applications, onJobApproval, users }) => {
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [testingJob, setTestingJob] = useState<Job | null>(null);

  const pendingJobs = jobs.filter(j => j.status === JobStatus.PENDING_APPROVAL);
  const monitoredJobs = jobs.filter(j => j.status !== JobStatus.PENDING_APPROVAL);
  
  const jobForSelectedApp = selectedApp ? jobs.find(job => job.id === selectedApp.jobId) : null;
  
  const getCandidateName = (candidateId: string) => {
    return users.find(u => u.id === candidateId)?.name || 'Unknown Candidate';
  };

  const getRecruiterName = (recruiterId: string) => {
    return users.find(u => u.id === recruiterId)?.name || 'Unknown Recruiter';
  };

  const getStatusChip = (status: ApplicationStatus) => {
    const chipClasses = "text-xs font-semibold px-2.5 py-1 rounded-full";
    switch (status) {
        case ApplicationStatus.APPLIED: return <span className={`${chipClasses} bg-blue-100 text-blue-800`}>Applied</span>;
        case ApplicationStatus.COMPLETE: return <span className={`${chipClasses} bg-green-100 text-green-800`}>Completed</span>;
        default: return <span className={`${chipClasses} bg-yellow-100 text-yellow-800`}>In Progress</span>;
    }
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-8 text-slate-800">Admin Dashboard</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-8">
          <div>
            <h3 className="text-2xl font-semibold mb-4 text-slate-700">Pending Approval</h3>
            <div className="space-y-4">
              {pendingJobs.length > 0 ? pendingJobs.map(job => (
                <Card key={job.id}>
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center">
                    <div className='flex-grow'>
                      <h4 className="font-bold text-lg text-primary-700">{job.title}</h4>
                      <p className="text-xs text-slate-500 font-medium my-1">Posted by: <strong>{getRecruiterName(job.recruiterId)}</strong></p>
                      <p className="text-sm text-slate-600 mt-1">{job.description}</p>
                      <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full mt-2 inline-block">{job.interviewLanguage} Interview</span>
                    </div>
                    <div className="flex gap-2 mt-4 sm:mt-0 sm:ml-4 sm:flex-shrink-0">
                      <button 
                        onClick={() => onJobApproval(job.id, JobStatus.APPROVED)}
                        className="bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-800 text-sm font-semibold"
                      >
                        Approve
                      </button>
                      <button 
                        onClick={() => onJobApproval(job.id, JobStatus.REJECTED)}
                        className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 text-sm font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </Card>
              )) : <Card><p className="text-slate-500">No pending job approvals.</p></Card>}
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-semibold mb-4 text-slate-700">Monitored Jobs</h3>
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-4 -mr-4">
              {monitoredJobs.map(job => (
                  <Card key={job.id}>
                    <div className="flex justify-between items-start">
                        <div>
                            <h4 className="font-bold text-lg text-primary-700">{job.title}</h4>
                             <p className="text-xs text-slate-500 font-medium">Posted by: <strong>{getRecruiterName(job.recruiterId)}</strong></p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                           <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                               job.status === 'APPROVED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                           }`}>{job.status.replace('_', ' ')}</span>
                           
                           {job.status === JobStatus.APPROVED && (
                             <button 
                               onClick={() => setTestingJob(job)}
                               className="flex items-center gap-1 text-xs font-bold text-accent-700 hover:text-accent-900 bg-accent-50 hover:bg-accent-100 px-2 py-1 rounded border border-accent/20 transition-colors"
                             >
                               <SparklesIcon /> Test Stages
                             </button>
                           )}
                        </div>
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
                                <li className="text-sm text-slate-500 px-2 py-1">No applicants for this job.</li>
                             )}
                        </ul>
                    </div>
                  </Card>
              ))}
            </div>
          </div>
        </div>

        <div className='sticky top-28'>
            <h3 className="text-2xl font-semibold mb-6 text-slate-700">Candidate Report</h3>
            <Card>
                {selectedApp && jobForSelectedApp ? (
                    <div className="max-h-[v70] overflow-y-auto">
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

      {testingJob && (
        <TestDriveModal job={testingJob} onClose={() => setTestingJob(null)} />
      )}
    </div>
  );
};

export default AdminView;
