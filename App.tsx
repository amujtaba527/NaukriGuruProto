
import React, { useState, useCallback, useEffect } from 'react';
import { UserRole, Job, Application, JobStatus, User } from './types';
import CandidateView from './components/CandidateView';
import RecruiterView from './components/RecruiterView';
import AdminView from './components/AdminView';
import Login from './components/Login';
import Spinner from './components/common/Spinner';
import { db } from './services/db';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Data State - Fetched from DB
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Initial Data Load
  useEffect(() => {
    const initData = async () => {
      setIsLoading(true);
      try {
        // Parallel fetching like a pro
        const [fetchedJobs, fetchedApps, fetchedUsers] = await Promise.all([
          db.getJobs(),
          db.getApplications(),
          db.getAllUsers()
        ]);
        setJobs(fetchedJobs);
        setApplications(fetchedApps);
        setUsers(fetchedUsers);
        
        // Check for persistent session
        const savedUserJson = localStorage.getItem('currentUserSession');
        if (savedUserJson) {
          setCurrentUser(JSON.parse(savedUserJson));
        }
      } catch (error) {
        console.error("Failed to connect to database:", error);
      } finally {
        setIsLoading(false);
      }
    };
    initData();
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('currentUserSession', JSON.stringify(user));
  };
  
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUserSession');
  };

  const handleJobPost = async (newJob: Omit<Job, 'id' | 'status' | 'recruiterId'>) => {
    if (!currentUser || currentUser.role !== UserRole.RECRUITER) return;
    
    // Optimistic UI update or wait for DB? Let's wait for DB for data integrity.
    const createdJob = await db.createJob(newJob, currentUser.id);
    setJobs(prev => [...prev, createdJob]);
  };

  const handleJobApproval = async (jobId: string, status: JobStatus.APPROVED | JobStatus.REJECTED) => {
    await db.updateJobStatus(jobId, status);
    setJobs(prevJobs => prevJobs.map(job =>
      job.id === jobId ? { ...job, status } : job
    ));
  };

  const handleApply = async (jobId: string) => {
    if (!currentUser || currentUser.role !== UserRole.CANDIDATE) return;
    
    const newApp = await db.createApplication(currentUser.id, jobId);
    
    // Deduplicate in state just in case
    setApplications(prev => {
        if (prev.find(a => a.id === newApp.id)) return prev;
        return [...prev, newApp];
    });
  };

  const updateApplication = useCallback(async (applicationId: string, updates: Partial<Application>) => {
    // Update DB
    await db.updateApplication(applicationId, updates);
    // Update State
    setApplications(prev => prev.map(app => 
      app.id === applicationId ? { ...app, ...updates } : app
    ));
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Spinner />
        <p className="mt-4 text-slate-600 font-semibold animate-pulse">Connecting to Database...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-background font-sans text-slate-800">
      <header className="bg-white/80 backdrop-blur-lg shadow-sm sticky top-0 z-20 border-b border-primary/20">
        <nav className="container mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-primary">Naukri Guru</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-slate-800">{currentUser.name}</p>
              <p className="text-xs text-slate-500 font-medium capitalize">{currentUser.role.toLowerCase()}</p>
            </div>
             <button onClick={handleLogout} className="bg-accent hover:bg-yellow-500 transition-colors text-slate-900 font-bold py-2 px-4 rounded-lg text-sm">
              Log Out
            </button>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {currentUser.role === UserRole.CANDIDATE && (
          <CandidateView 
            currentUser={currentUser}
            jobs={jobs.filter(j => j.status === JobStatus.APPROVED)} 
            applications={applications.filter(app => app.candidateId === currentUser.id)} 
            onApply={handleApply}
            onUpdateApplication={updateApplication}
          />
        )}
        {currentUser.role === UserRole.RECRUITER && (
          <RecruiterView 
            jobs={jobs} 
            applications={applications} 
            onJobPost={handleJobPost} 
            recruiter={currentUser}
            users={users}
          />
        )}
        {currentUser.role === UserRole.ADMIN && (
          <AdminView 
            jobs={jobs} 
            applications={applications}
            onJobApproval={handleJobApproval} 
            users={users}
          />
        )}
      </main>
    </div>
  );
};

export default App;
