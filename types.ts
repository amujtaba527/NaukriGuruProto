
export enum UserRole {
  CANDIDATE = 'CANDIDATE',
  RECRUITER = 'RECRUITER',
  ADMIN = 'ADMIN',
}

export enum JobStatus {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum ApplicationStatus {
  APPLIED = 'APPLIED',
  CV_ANALYSIS_COMPLETE = 'CV_ANALYSIS_COMPLETE',
  MCQ = 'MCQ',
  MCQ_COMPLETE = 'MCQ_COMPLETE',
  CODING = 'CODING',
  CODING_COMPLETE = 'CODING_COMPLETE',
  INTERVIEW = 'INTERVIEW',
  COMPLETE = 'COMPLETE',
}

export type InterviewLanguage = 'English' | 'Urdu' | 'English/Urdu';

export interface Job {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  status: JobStatus;
  interviewLanguage: InterviewLanguage;
}

export interface Question {
  question: string;
  options?: string[];
  answer?: string;
}

export interface Experience {
    role: string;
    company: string;
    duration: string;
    description: string;
}

export interface Education {
    degree: string;
    institution: string;
    year: string;
}

export interface CvProfile {
    skills: string[];
    experience: Experience[];
    education: Education[];
    contactInfo?: {
        name?: string;
        email?: string;
        phone?: string;
    };
}

export interface Application {
  id:string;
  candidateId: string;
  jobId: string;
  status: ApplicationStatus;
  cv: string;
  cvProfile?: CvProfile;
  cvAnalysis?: string;
  cvIsMatch?: boolean;
  mcqQuestions?: Question[];
  mcqScore?: number;
  codingQuestion?: Question;
  codingSolution?: string;
  codingResult?: string;
  codingIsCorrect?: boolean;
  interviewTranscript?: InterviewTranscriptEntry[];
  finalReport?: string;
}

export interface InterviewTranscriptEntry {
  speaker: 'user' | 'model';
  text: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
}
