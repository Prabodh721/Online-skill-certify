export type UserRole = 'admin' | 'candidate' | 'examiner';

export type VerificationStatus = 'not_started' | 'pending' | 'verified' | 'manual_review';

export type QuestionType = 'mcq' | 'multi' | 'short';

export type ProctoringEventType =
  | 'face_absent'
  | 'multiple_faces'
  | 'tab_hidden'
  | 'camera_interrupted'
  | 'network_drop';

export type ProctoringReviewStatus = 'pending' | 'verified' | 'dismissed' | 'further_review';

export type AttemptStatus = 'in_progress' | 'submitted' | 'under_review' | 'approved';

export type AttemptProctoringStatus =
  | 'clear'
  | 'pending_review'
  | 'verified'
  | 'dismissed'
  | 'further_review';

export type CertificateStatus = 'valid' | 'pending_approval' | 'revoked';

export interface UserRecord {
  uid: string;
  displayName: string;
  email: string;
  mobile: string;
  dateOfBirth: string;
  institution: string;
  skillCategory: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  idDocumentName?: string;
  idDocumentType?: string;
  idUploadedAt?: string;
  selfieCaptured?: boolean;
  selfiePreviewUrl?: string;
  verificationNote?: string;
  consentAcceptedAt?: string;
  dataRetentionDays: number;
  avatarUrl?: string;
  accountStatus: 'active' | 'suspended';
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  examId: string;
  order: number;
  topic: 'HTML' | 'CSS' | 'JavaScript' | 'React' | 'Databases';
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswers?: number[];
  rubric?: string;
  maxMarks: number;
}

export interface Exam {
  id: string;
  title: string;
  description: string;
  category: string;
  durationMinutes: number;
  totalQuestions: number;
  passingScorePercent: number;
  status: 'active' | 'draft' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationCriteria {
  correctness: number;
  relevance: number;
  coverage: number;
  clarity: number;
  completeness: number;
}

export interface QuestionEvaluation {
  questionId: string;
  marksObtained: number;
  maxMarks: number;
  isCorrect?: boolean;
  criteria?: EvaluationCriteria;
  feedback: string;
  improvements: string[];
  evaluatedBy: 'deterministic' | 'gemini' | 'examiner' | 'rubric_demo';
  examinerOverridden?: boolean;
}

export interface ExamAnswerMap {
  [questionId: string]: number[] | string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  candidateId: string;
  candidateName: string;
  institution: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt?: string;
  remainingSeconds: number;
  answers: ExamAnswerMap;
  markedForReview: string[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  passed: boolean;
  proctoringStatus: AttemptProctoringStatus;
  proctoringSummary?: string;
  proctoringRecommendedFocus?: string;
  evaluations: Record<string, QuestionEvaluation>;
  examinerNote?: string;
  reviewedBy?: string;
  consentMetadataOnly: boolean;
  cameraConsented: boolean;
  micConsented: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProctoringEvent {
  id: string;
  attemptId: string;
  examId: string;
  candidateId: string;
  candidateName: string;
  type: ProctoringEventType;
  severity: 'info' | 'low' | 'medium';
  description: string;
  candidateExplanation: string;
  status: ProctoringReviewStatus;
  reviewerNote: string;
  reviewedBy: string;
  isSimulated: boolean;
  occurredAt: string;
  updatedAt: string;
}

export interface CertificateRecord {
  certificateId: string;
  attemptId: string;
  candidateId: string;
  candidateName: string;
  examTitle: string;
  institution: string;
  issueDate: string;
  status: CertificateStatus;
  percentage: number;
  issuedBy: string;
  verificationHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface SystemCheckResult {
  camera: 'pass' | 'warn' | 'fail';
  cameraDetail: string;
  microphone: 'pass' | 'warn' | 'fail';
  microphoneDetail: string;
  browser: 'pass' | 'warn' | 'fail';
  browserDetail: string;
  network: 'pass' | 'warn' | 'fail';
  networkDetail: string;
  resolution: 'pass' | 'warn' | 'fail';
  resolutionDetail: string;
  readiness: 'pass' | 'warn' | 'fail';
  readinessDetail: string;
  checkedAt: string;
}

export type AppView =
  | 'landing'
  | 'login'
  | 'register'
  | 'verify_public'
  | 'dashboard'
  | 'profile'
  | 'identity'
  | 'system_check'
  | 'exam_instructions'
  | 'exam_live'
  | 'results'
  | 'certificates'
  | 'privacy'
  | 'examiner_submissions'
  | 'examiner_proctoring'
  | 'admin_overview'
  | 'admin_candidates'
  | 'admin_exams'
  | 'admin_proctoring'
  | 'admin_certificates'
  | 'admin_audit';
