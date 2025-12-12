
import { Client } from '@neondatabase/serverless';
import { User, Job, Application, UserRole, JobStatus, ApplicationStatus } from '../types';
import { getEnv } from '../utils/envUtils';

/**
 * DATABASE SERVICE
 * Supports:
 * 1. Neon PostgreSQL (via @neondatabase/serverless)
 * 2. LocalStorage Fallback (Mock DB)
 */

const DB_KEY = 'naukri_guru_postgres_db_v1';

const NEON_DB_URL = "postgresql://neondb_owner:npg_gH6tolmArU2C@ep-blue-meadow-a1fqiz0o-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

// --- SEED DATA ---

const SEED_JOBS: Job[] = [
  {
    id: 'job-1',
    recruiterId: 'user-recruiter',
    title: 'Senior Frontend Engineer',
    description: 'We are looking for an experienced Frontend Engineer to build beautiful and performant user interfaces. Key skills: React, TypeScript, Tailwind CSS.',
    status: JobStatus.APPROVED,
    interviewLanguage: 'English'
  },
  {
    id: 'job-2',
    recruiterId: 'user-recruiter',
    title: 'DevOps Specialist',
    description: 'Seeking a DevOps Specialist with expertise in AWS, Kubernetes, and CI/CD pipelines to manage our infrastructure.',
    status: JobStatus.PENDING_APPROVAL,
    interviewLanguage: 'English'
  },
  {
    id: 'job-3',
    recruiterId: 'user-recruiter',
    title: 'AI/ML Engineer (Urdu Speaking)',
    description: 'An exciting role for an AI/ML Engineer to work on our core recommendation engine. Proficiency in Urdu is required for this role.',
    status: JobStatus.APPROVED,
    interviewLanguage: 'Urdu'
  },
  {
    id: 'job-4',
    recruiterId: 'user-recruiter',
    title: 'Junior Software Developer',
    description: 'Looking for a motivated Junior Software Developer to join our team. You will work on real projects and learn from experienced mentors. Basic knowledge of a programming language like JavaScript or Python is required.',
    status: JobStatus.APPROVED,
    interviewLanguage: 'English/Urdu'
  },
  {
    id: 'job-5',
    recruiterId: 'user-recruiter',
    title: 'Software Engineering Intern',
    description: 'This is a great opportunity for students to gain hands-on experience in software development. You will assist our development team in various tasks. No prior professional experience is needed, but a passion for technology is a must.',
    status: JobStatus.APPROVED,
    interviewLanguage: 'English/Urdu'
  }
];

const SEED_USERS: User[] = [
    { id: 'user-candidate-1', name: 'Ahmad Mujtaba', role: UserRole.CANDIDATE, email: 'candidate@naukri.guru' },
    { id: 'user-candidate-2', name: 'Azhan Afzal', role: UserRole.CANDIDATE, email: 'candidate1@naukri.guru' },
    { id: 'user-candidate-3', name: 'Shahriyar', role: UserRole.CANDIDATE, email: 'candidate2@naukri.guru' },
    { id: 'user-candidate-4', name: 'Umer Iqbal', role: UserRole.CANDIDATE, email: 'candidate3@naukri.guru' },
    { id: 'user-candidate-5', name: 'Talha Nadeem', role: UserRole.CANDIDATE, email: 'candidate4@naukri.guru' },
    { id: 'user-candidate-6', name: 'Saad Hassan', role: UserRole.CANDIDATE, email: 'candidate5@naukri.guru' },
    { id: 'user-candidate-7', name: 'Ahmad Tahir', role: UserRole.CANDIDATE, email: 'candidate6@naukri.guru' },
    { id: 'user-candidate-8', name: 'Zohaib', role: UserRole.CANDIDATE, email: 'candidate7@naukri.guru' },
    { id: 'user-candidate-9', name: 'Ahmad Isamil', role: UserRole.CANDIDATE, email: 'candidate8@naukri.guru' },
    { id: 'user-candidate-10', name: 'Hammad', role: UserRole.CANDIDATE, email: 'candidate9@naukri.guru' },
    { id: 'user-recruiter', name: 'Kazim Raza', role: UserRole.RECRUITER, email: 'recruiter@naukri.guru' },
    { id: 'user-admin', name: 'Ahmad Hussain', role: UserRole.ADMIN, email: 'admin@naukri.guru' },
];

interface DBSchema {
  users: User[];
  jobs: Job[];
  applications: Application[];
}

interface DBInterface {
    authenticate(email: string, password: string): Promise<User | null>;
    getAllUsers(): Promise<User[]>;
    getJobs(): Promise<Job[]>;
    createJob(jobData: Omit<Job, 'id' | 'status' | 'recruiterId'>, recruiterId: string): Promise<Job>;
    updateJobStatus(jobId: string, status: JobStatus): Promise<void>;
    getApplications(): Promise<Application[]>;
    createApplication(userId: string, jobId: string): Promise<Application>;
    updateApplication(appId: string, updates: Partial<Application>): Promise<void>;
}

// --- MOCK DB IMPLEMENTATION (LocalStorage) ---

const getMockDB = (): DBSchema => {
  const data = localStorage.getItem(DB_KEY);
  if (!data) {
    const initialData: DBSchema = {
      users: SEED_USERS,
      jobs: SEED_JOBS,
      applications: []
    };
    localStorage.setItem(DB_KEY, JSON.stringify(initialData));
    return initialData;
  }
  return JSON.parse(data);
};

const saveMockDB = (data: DBSchema) => {
  localStorage.setItem(DB_KEY, JSON.stringify(data));
};

const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

const mockDb: DBInterface = {
  async authenticate(email: string, password: string): Promise<User | null> {
    await delay(500); 
    const { users } = getMockDB();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user && password === 'password') { 
      return user;
    }
    return null;
  },

  async getAllUsers(): Promise<User[]> {
    await delay(200);
    return getMockDB().users;
  },

  async getJobs(): Promise<Job[]> {
    await delay(300);
    return getMockDB().jobs;
  },

  async createJob(jobData: Omit<Job, 'id' | 'status' | 'recruiterId'>, recruiterId: string): Promise<Job> {
    await delay(400);
    const data = getMockDB();
    const newJob: Job = {
      ...jobData,
      id: `job-${Date.now()}`,
      status: JobStatus.PENDING_APPROVAL,
      recruiterId
    };
    data.jobs.push(newJob);
    saveMockDB(data);
    return newJob;
  },

  async updateJobStatus(jobId: string, status: JobStatus): Promise<void> {
    await delay(200);
    const data = getMockDB();
    data.jobs = data.jobs.map(j => j.id === jobId ? { ...j, status } : j);
    saveMockDB(data);
  },

  async getApplications(): Promise<Application[]> {
    await delay(300);
    return getMockDB().applications;
  },

  async createApplication(userId: string, jobId: string): Promise<Application> {
    await delay(400);
    const data = getMockDB();
    const exists = data.applications.find(a => a.candidateId === userId && a.jobId === jobId);
    if (exists) return exists;

    const newApp: Application = {
      id: `app-${Date.now()}`,
      candidateId: userId,
      jobId,
      status: ApplicationStatus.APPLIED,
      cv: '',
    };
    data.applications.push(newApp);
    saveMockDB(data);
    return newApp;
  },

  async updateApplication(appId: string, updates: Partial<Application>): Promise<void> {
    await delay(200);
    const data = getMockDB();
    data.applications = data.applications.map(a => 
      a.id === appId ? { ...a, ...updates } : a
    );
    saveMockDB(data);
  }
};

// --- NEON POSTGRES IMPLEMENTATION ---

const getClient = async () => {
    const client = new Client(NEON_DB_URL!);
    await client.connect();
    return client;
}

// Initial Migration Check
let _isNeonInitialized = false;

const initNeon = async () => {
    if (_isNeonInitialized) return;
    const client = await getClient();
    try {
        // Create Tables
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                email TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS jobs (
                id TEXT PRIMARY KEY,
                recruiter_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                status TEXT NOT NULL,
                interview_language TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS applications (
                id TEXT PRIMARY KEY,
                candidate_id TEXT NOT NULL,
                job_id TEXT NOT NULL,
                status TEXT NOT NULL,
                cv TEXT,
                cv_profile JSONB,
                cv_analysis TEXT,
                cv_is_match BOOLEAN,
                mcq_questions JSONB,
                mcq_score INTEGER,
                coding_question JSONB,
                coding_solution TEXT,
                coding_result TEXT,
                coding_is_correct BOOLEAN,
                interview_transcript JSONB,
                final_report TEXT
            );
        `);

        // Seed Users if empty
        const { rowCount } = await client.query('SELECT 1 FROM users LIMIT 1');
        if (rowCount === 0) {
            for (const u of SEED_USERS) {
                await client.query(
                    'INSERT INTO users (id, name, role, email) VALUES ($1, $2, $3, $4)',
                    [u.id, u.name, u.role, u.email]
                );
            }
        }
        
        // Seed Jobs if empty
        const { rowCount: jobCount } = await client.query('SELECT 1 FROM jobs LIMIT 1');
        if (jobCount === 0) {
             for (const j of SEED_JOBS) {
                await client.query(
                    'INSERT INTO jobs (id, recruiter_id, title, description, status, interview_language) VALUES ($1, $2, $3, $4, $5, $6)',
                    [j.id, j.recruiterId, j.title, j.description, j.status, j.interviewLanguage]
                );
            }
        }

        _isNeonInitialized = true;
    } catch (e) {
        console.error("Neon Init Error", e);
    } finally {
        await client.end();
    }
}

const neonDb: DBInterface = {
    async authenticate(email: string, password: string): Promise<User | null> {
        await initNeon();
        const client = await getClient();
        try {
            const result = await client.query('SELECT * FROM users WHERE email = $1', [email]);
            // Mock password check
            if (result.rows.length > 0 && password === 'password') {
                return result.rows[0] as User;
            }
            return null;
        } finally { await client.end(); }
    },

    async getAllUsers(): Promise<User[]> {
        await initNeon();
        const client = await getClient();
        try {
            const result = await client.query('SELECT * FROM users');
            return result.rows as User[];
        } finally { await client.end(); }
    },

    async getJobs(): Promise<Job[]> {
        await initNeon();
        const client = await getClient();
        try {
            const result = await client.query('SELECT * FROM jobs');
            return result.rows.map(row => ({
                id: row.id,
                recruiterId: row.recruiter_id,
                title: row.title,
                description: row.description,
                status: row.status as JobStatus,
                interviewLanguage: row.interview_language
            }));
        } finally { await client.end(); }
    },

    async createJob(jobData: Omit<Job, 'id' | 'status' | 'recruiterId'>, recruiterId: string): Promise<Job> {
        await initNeon();
        const client = await getClient();
        try {
            const id = `job-${Date.now()}`;
            const status = JobStatus.PENDING_APPROVAL;
            await client.query(
                'INSERT INTO jobs (id, recruiter_id, title, description, status, interview_language) VALUES ($1, $2, $3, $4, $5, $6)',
                [id, recruiterId, jobData.title, jobData.description, status, jobData.interviewLanguage]
            );
            return { ...jobData, id, status, recruiterId };
        } finally { await client.end(); }
    },

    async updateJobStatus(jobId: string, status: JobStatus): Promise<void> {
        await initNeon();
        const client = await getClient();
        try {
            await client.query('UPDATE jobs SET status = $1 WHERE id = $2', [status, jobId]);
        } finally { await client.end(); }
    },

    async getApplications(): Promise<Application[]> {
        await initNeon();
        const client = await getClient();
        try {
            const result = await client.query('SELECT * FROM applications');
            return result.rows.map(row => ({
                id: row.id,
                candidateId: row.candidate_id,
                jobId: row.job_id,
                status: row.status as ApplicationStatus,
                cv: row.cv,
                cvProfile: row.cv_profile,
                cvAnalysis: row.cv_analysis,
                cvIsMatch: row.cv_is_match,
                mcqQuestions: row.mcq_questions, // JSONB auto-parsed
                mcqScore: row.mcq_score,
                codingQuestion: row.coding_question, // JSONB auto-parsed
                codingSolution: row.coding_solution,
                codingResult: row.coding_result,
                codingIsCorrect: row.coding_is_correct,
                interviewTranscript: row.interview_transcript, // JSONB auto-parsed
                finalReport: row.final_report
            }));
        } finally { await client.end(); }
    },

    async createApplication(userId: string, jobId: string): Promise<Application> {
        await initNeon();
        const client = await getClient();
        try {
            // Check existence
            const check = await client.query('SELECT * FROM applications WHERE candidate_id = $1 AND job_id = $2', [userId, jobId]);
            if (check.rows.length > 0) {
                 const row = check.rows[0];
                 return {
                    id: row.id,
                    candidateId: row.candidate_id,
                    jobId: row.job_id,
                    status: row.status as ApplicationStatus,
                    cv: row.cv,
                    cvProfile: row.cv_profile,
                    cvAnalysis: row.cv_analysis,
                    cvIsMatch: row.cv_is_match,
                    mcqQuestions: row.mcq_questions,
                    mcqScore: row.mcq_score,
                    codingQuestion: row.coding_question,
                    codingSolution: row.coding_solution,
                    codingResult: row.coding_result,
                    codingIsCorrect: row.coding_is_correct,
                    interviewTranscript: row.interview_transcript,
                    finalReport: row.final_report
                };
            }

            const id = `app-${Date.now()}`;
            const status = ApplicationStatus.APPLIED;
            await client.query(
                'INSERT INTO applications (id, candidate_id, job_id, status, cv) VALUES ($1, $2, $3, $4, $5)',
                [id, userId, jobId, status, '']
            );
            return { id, candidateId: userId, jobId, status, cv: '' };
        } finally { await client.end(); }
    },

    async updateApplication(appId: string, updates: Partial<Application>): Promise<void> {
        await initNeon();
        const client = await getClient();
        try {
            // Construct dynamic update query
            const fields: string[] = [];
            const values: any[] = [];
            let idx = 1;

            const mapField = (key: keyof Application, col: string) => {
                if (updates[key] !== undefined) {
                    fields.push(`${col} = $${idx++}`);
                    let val = updates[key];
                    
                    // Explicitly stringify JSONB columns that might be arrays/objects
                    // to prevent PG from using Array syntax for JS Arrays which causes "invalid input syntax for type json"
                    const jsonCols = ['cv_profile', 'mcq_questions', 'coding_question', 'interview_transcript'];
                    if (jsonCols.includes(col) && val !== null && typeof val === 'object') {
                        val = JSON.stringify(val);
                    }
                    
                    values.push(val);
                }
            };

            mapField('status', 'status');
            mapField('cv', 'cv');
            mapField('cvProfile', 'cv_profile');
            mapField('cvAnalysis', 'cv_analysis');
            mapField('cvIsMatch', 'cv_is_match');
            mapField('mcqQuestions', 'mcq_questions');
            mapField('mcqScore', 'mcq_score');
            mapField('codingQuestion', 'coding_question');
            mapField('codingSolution', 'coding_solution');
            mapField('codingResult', 'coding_result');
            mapField('codingIsCorrect', 'coding_is_correct');
            mapField('interviewTranscript', 'interview_transcript');
            mapField('finalReport', 'final_report');

            if (fields.length > 0) {
                values.push(appId);
                await client.query(`UPDATE applications SET ${fields.join(', ')} WHERE id = $${idx}`, values);
            }
        } finally { await client.end(); }
    }
};

// Export hybrid DB
export const db = NEON_DB_URL ? neonDb : mockDb;

// Log active mode
if (NEON_DB_URL) {
    console.log("Connected to Neon PostgreSQL");
} else {
    console.log("Using LocalStorage Mock DB (Set DATABASE_URL to use Neon)");
}
