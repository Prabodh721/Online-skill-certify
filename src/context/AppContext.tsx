import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AppView,
  AuditLogEntry,
  CertificateRecord,
  Exam,
  ExamAttempt,
  ProctoringEvent,
  ProctoringEventType,
  ProctoringReviewStatus,
  Question,
  SystemCheckResult,
  UserRecord,
  UserRole,
  VerificationStatus,
} from '../types';
import {
  DEMO_ATTEMPTS,
  DEMO_AUDIT_LOGS,
  DEMO_CERTIFICATES,
  DEMO_EXAMS,
  DEMO_PROCTORING_EVENTS,
  DEMO_USERS,
  FULL_STACK_QUESTIONS,
} from '../data/seedData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import { generateCertificateId } from '../lib/certificate';

const STORAGE_KEY = 'skillcertify_state_v1';

interface PersistedState {
  users: UserRecord[];
  exams: Exam[];
  questions: Question[];
  attempts: ExamAttempt[];
  proctoringEvents: ProctoringEvent[];
  certificates: CertificateRecord[];
  auditLogs: AuditLogEntry[];
  activeUserId: string | null;
  lastSystemCheck: SystemCheckResult | null;
}

const DEFAULT_STATE: PersistedState = {
  users: DEMO_USERS,
  exams: DEMO_EXAMS,
  questions: FULL_STACK_QUESTIONS,
  attempts: DEMO_ATTEMPTS,
  proctoringEvents: DEMO_PROCTORING_EVENTS,
  certificates: DEMO_CERTIFICATES,
  auditLogs: DEMO_AUDIT_LOGS,
  activeUserId: null,
  lastSystemCheck: null,
};

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      users: Array.isArray(parsed.users) && parsed.users.length ? parsed.users : DEMO_USERS,
      exams: Array.isArray(parsed.exams) && parsed.exams.length ? parsed.exams : DEMO_EXAMS,
      questions: Array.isArray(parsed.questions) && parsed.questions.length ? parsed.questions : FULL_STACK_QUESTIONS,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : DEMO_ATTEMPTS,
      proctoringEvents: Array.isArray(parsed.proctoringEvents) ? parsed.proctoringEvents : DEMO_PROCTORING_EVENTS,
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : DEMO_CERTIFICATES,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : DEMO_AUDIT_LOGS,
      activeUserId: typeof parsed.activeUserId === 'string' ? parsed.activeUserId : null,
      lastSystemCheck: parsed.lastSystemCheck ?? null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface RegisterPayload {
  displayName: string;
  email: string;
  mobile: string;
  dateOfBirth: string;
  institution: string;
  skillCategory: string;
}

interface AppContextValue {
  view: AppView;
  navigate: (view: AppView) => void;
  verifyCertId: string;
  setVerifyCertId: (id: string) => void;
  selectedExamId: string;
  setSelectedExamId: (id: string) => void;
  selectedAttemptId: string | null;
  setSelectedAttemptId: (id: string | null) => void;

  firebaseStatus: 'online' | 'offline' | 'unconfigured' | 'checking';
  authReady: boolean;
  isDemoMode: boolean;

  currentUser: UserRecord | null;
  users: UserRecord[];
  exams: Exam[];
  questions: Question[];
  attempts: ExamAttempt[];
  proctoringEvents: ProctoringEvent[];
  certificates: CertificateRecord[];
  auditLogs: AuditLogEntry[];
  lastSystemCheck: SystemCheckResult | null;
  setLastSystemCheck: (res: SystemCheckResult) => void;

  loginDemoRole: (role: UserRole) => void;
  loginWithGoogle: () => Promise<void>;
  registerCandidate: (payload: RegisterPayload) => UserRecord;
  logout: () => Promise<void>;

  updateProfile: (updates: Partial<UserRecord>) => void;
  submitIdentityVerification: (docName: string, docType: string, selfieDataUrl?: string) => void;
  reviewIdentityVerification: (uid: string, status: VerificationStatus, note: string) => void;
  toggleUserAccountStatus: (uid: string) => void;
  deleteMyPersonalData: () => void;

  upsertAttempt: (attempt: ExamAttempt) => void;
  logProctoringEvent: (params: {
    attemptId: string;
    examId: string;
    type: ProctoringEventType;
    severity: 'info' | 'low' | 'medium';
    description: string;
    isSimulated: boolean;
  }) => void;
  explainProctoringEvent: (eventId: string, explanation: string) => void;
  reviewProctoringEvent: (eventId: string, status: ProctoringReviewStatus, note: string) => void;
  updateAttemptReview: (attemptId: string, updates: Partial<ExamAttempt>) => void;
  approveAttemptAndQueueCertificate: (attemptId: string, examinerNote: string) => void;
  updateCertificateStatus: (certificateId: string, status: CertificateRecord['status']) => void;
  addQuestion: (question: Omit<Question, 'id' | 'order'>) => void;
  deleteQuestion: (questionId: string) => void;
  createExam: (exam: Omit<Exam, 'id' | 'createdAt' | 'updatedAt'>) => void;
  resetDemoData: () => void;

  toast: { message: string; tone: 'info' | 'success' | 'warn' } | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'warn') => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [view, setView] = useState<AppView>('landing');
  const [verifyCertId, setVerifyCertId] = useState<string>('SC-2026-FSWD-8841');
  const [selectedExamId, setSelectedExamId] = useState<string>('exam-fullstack-101');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [firebaseStatus, setFirebaseStatus] = useState<'online' | 'offline' | 'unconfigured' | 'checking'>('checking');
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'warn' } | null>(null);

  // Detect ?verify=... URL parameter for QR code scanning
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const certParam = params.get('verify');
    if (certParam) {
      setVerifyCertId(certParam.trim());
      setView('verify_public');
    }
  }, []);

  // Persist state locally for exam recovery and demo persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Startup Firestore connectivity check & Auth state listener
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((status) => {
      if (active) setFirebaseStatus(status);
    });

    if (!auth) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (fbUser && db) {
        const isBootstrappedAdmin =
          fbUser.email === 'ojhaprabodhkumar721@gmail.com' && fbUser.emailVerified;
        const profilePath = `users/${fbUser.uid}`;
        try {
          const snap = await getDoc(doc(db, 'users', fbUser.uid));
          const nowIso = new Date().toISOString();
          let profile: UserRecord;
          if (snap.exists()) {
            const d = snap.data();
            profile = {
              uid: fbUser.uid,
              displayName: d.displayName || fbUser.displayName || 'SkillCertify User',
              email: fbUser.email || '',
              mobile: '',
              dateOfBirth: '',
              institution: d.institution || 'Northbridge Institute of Technology',
              skillCategory: d.skillCategory || 'Full Stack Web Development',
              role: isBootstrappedAdmin ? 'admin' : d.role || 'candidate',
              verificationStatus: d.verificationStatus || 'not_started',
              dataRetentionDays: 90,
              avatarUrl: d.avatarUrl || fbUser.photoURL || undefined,
              accountStatus: 'active',
              isDemo: false,
              createdAt: nowIso,
              updatedAt: nowIso,
            };
          } else {
            const newRole: UserRole = isBootstrappedAdmin ? 'admin' : 'candidate';
            profile = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || 'SkillCertify User',
              email: fbUser.email || '',
              mobile: '',
              dateOfBirth: '',
              institution: 'Northbridge Institute of Technology',
              skillCategory: 'Full Stack Web Development',
              role: newRole,
              verificationStatus: isBootstrappedAdmin ? 'verified' : 'not_started',
              dataRetentionDays: 90,
              avatarUrl: fbUser.photoURL || undefined,
              accountStatus: 'active',
              isDemo: false,
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            if (fbUser.emailVerified) {
              await setDoc(doc(db, 'users', fbUser.uid), {
                uid: profile.uid,
                displayName: profile.displayName,
                role: profile.role,
                institution: profile.institution,
                skillCategory: profile.skillCategory,
                verificationStatus: profile.verificationStatus,
                avatarUrl: profile.avatarUrl || '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }).catch((err) => handleFirestoreError(err, OperationType.WRITE, profilePath));
            }
          }
          setState((prev) => {
            const exists = prev.users.some((u) => u.uid === profile.uid);
            return {
              ...prev,
              users: exists
                ? prev.users.map((u) => (u.uid === profile.uid ? { ...u, ...profile } : u))
                : [profile, ...prev.users],
              activeUserId: profile.uid,
            };
          });
        } catch (err) {
          console.error('Firebase profile sync notice:', err);
        }
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const currentUser = state.users.find((u) => u.uid === state.activeUserId) ?? null;
  const isDemoMode = !currentUser || currentUser.isDemo;

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'warn' = 'info') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const appendAudit = useCallback(
    (action: string, targetType: string, targetId: string, details: string, actorOverride?: UserRecord) => {
      const actor = actorOverride ?? state.users.find((u) => u.uid === state.activeUserId);
      if (!actor) return;
      const entry: AuditLogEntry = {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        actorId: actor.uid,
        actorName: actor.displayName,
        actorRole: actor.role,
        action,
        targetType,
        targetId,
        details,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 120),
      }));
    },
    [state.activeUserId, state.users]
  );

  const navigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const defaultViewForRole = (role: UserRole): AppView => {
    if (role === 'admin') return 'admin_overview';
    if (role === 'examiner') return 'examiner_submissions';
    return 'dashboard';
  };

  const loginDemoRole = useCallback(
    (role: UserRole) => {
      const demoAccount = state.users.find((u) => u.isDemo && u.role === role);
      if (!demoAccount) return;
      setState((prev) => ({ ...prev, activeUserId: demoAccount.uid }));
      navigate(defaultViewForRole(role));
      showToast(`Signed in as ${demoAccount.displayName} (${role}) — Demo Mode`, 'success');
    },
    [navigate, showToast, state.users]
  );

  const loginWithGoogle = useCallback(async () => {
    if (!auth || !isFirebaseConfigured) {
      showToast('Firebase Auth is not configured; please use a demo account.', 'warn');
      return;
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const isBootstrappedAdmin =
        cred.user.email === 'ojhaprabodhkumar721@gmail.com' && cred.user.emailVerified;
      const targetView = isBootstrappedAdmin ? 'admin_overview' : 'dashboard';
      navigate(targetView);
      showToast(`Signed in with Google as ${cred.user.displayName || cred.user.email}`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      showToast(msg, 'warn');
    }
  }, [navigate, showToast]);

  const registerCandidate = useCallback(
    (payload: RegisterPayload): UserRecord => {
      const nowIso = new Date().toISOString();
      const uid = `cand-${Date.now()}`;
      const newUser: UserRecord = {
        uid,
        displayName: payload.displayName.trim(),
        email: payload.email.trim(),
        mobile: payload.mobile.trim(),
        dateOfBirth: payload.dateOfBirth,
        institution: payload.institution.trim(),
        skillCategory: payload.skillCategory.trim(),
        role: 'candidate',
        verificationStatus: 'not_started',
        dataRetentionDays: 90,
        accountStatus: 'active',
        isDemo: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        activeUserId: newUser.uid,
      }));
      appendAudit('CANDIDATE_REGISTERED', 'UserProfile', newUser.uid, `Registered candidate account for ${newUser.institution}.`, newUser);
      navigate('dashboard');
      showToast('Account created in Demo Workspace. Complete identity verification to begin your exam.', 'success');
      return newUser;
    },
    [appendAudit, navigate, showToast]
  );

  const logout = useCallback(async () => {
    if (auth?.currentUser) {
      await signOut(auth).catch(() => {});
    }
    setState((prev) => ({ ...prev, activeUserId: null }));
    navigate('landing');
    showToast('Signed out safely.', 'info');
  }, [navigate, showToast]);

  const updateProfile = useCallback(
    (updates: Partial<UserRecord>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...updates, updatedAt: new Date().toISOString() };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.uid === currentUser.uid ? updated : u)),
      }));
      if (db && auth?.currentUser && !currentUser.isDemo && auth.currentUser.emailVerified) {
        updateDoc(doc(db, 'users', currentUser.uid), {
          displayName: updated.displayName,
          institution: updated.institution,
          skillCategory: updated.skillCategory,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast('Profile updated.', 'success');
    },
    [currentUser, showToast]
  );

  const submitIdentityVerification = useCallback(
    (docName: string, docType: string, selfieDataUrl?: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.uid === currentUser.uid
            ? {
                ...u,
                verificationStatus: 'pending',
                idDocumentName: docName,
                idDocumentType: docType,
                idUploadedAt: nowIso,
                selfieCaptured: Boolean(selfieDataUrl),
                selfiePreviewUrl: selfieDataUrl,
                consentAcceptedAt: u.consentAcceptedAt || nowIso,
                updatedAt: nowIso,
              }
            : u
        ),
      }));
      appendAudit('IDENTITY_SUBMITTED', 'UserProfile', currentUser.uid, `Uploaded ${docType} (${docName}) for simulated identity verification.`);
      showToast('Identity verification submitted (simulated demo). Pending reviewer approval.', 'success');
    },
    [appendAudit, currentUser, showToast]
  );

  const reviewIdentityVerification = useCallback(
    (uid: string, status: VerificationStatus, note: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.uid === uid
            ? { ...u, verificationStatus: status, verificationNote: note, updatedAt: new Date().toISOString() }
            : u
        ),
      }));
      appendAudit('IDENTITY_REVIEWED', 'UserProfile', uid, `Verification marked as ${status}. ${note}`);
      showToast(`Identity status updated to ${status.replace('_', ' ')}.`, 'success');
    },
    [appendAudit, showToast]
  );

  const toggleUserAccountStatus = useCallback(
    (uid: string) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.uid === uid
            ? { ...u, accountStatus: u.accountStatus === 'active' ? 'suspended' : 'active', updatedAt: new Date().toISOString() }
            : u
        ),
      }));
      appendAudit('ACCOUNT_STATUS_CHANGED', 'UserProfile', uid, 'Toggled account active/suspended status.');
      showToast('Candidate account status updated.', 'info');
    },
    [appendAudit, showToast]
  );

  const deleteMyPersonalData = useCallback(() => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.uid === currentUser.uid
          ? {
              ...u,
              idDocumentName: undefined,
              idDocumentType: undefined,
              selfieCaptured: false,
              selfiePreviewUrl: undefined,
              mobile: '',
              dateOfBirth: '',
              verificationStatus: 'not_started',
              updatedAt: new Date().toISOString(),
            }
          : u
      ),
    }));
    appendAudit('PRIVACY_DATA_DELETED', 'UserProfile', currentUser.uid, 'Candidate exercised right to delete stored identity metadata and selfie.');
    showToast('Stored identity metadata and selfie preview permanently removed.', 'success');
  }, [appendAudit, currentUser, showToast]);

  const upsertAttempt = useCallback((attempt: ExamAttempt) => {
    setState((prev) => {
      const exists = prev.attempts.some((a) => a.id === attempt.id);
      return {
        ...prev,
        attempts: exists
          ? prev.attempts.map((a) => (a.id === attempt.id ? attempt : a))
          : [attempt, ...prev.attempts],
      };
    });
  }, []);

  const logProctoringEvent = useCallback(
    (params: {
      attemptId: string;
      examId: string;
      type: ProctoringEventType;
      severity: 'info' | 'low' | 'medium';
      description: string;
      isSimulated: boolean;
    }) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      const ev: ProctoringEvent = {
        id: `evt-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        attemptId: params.attemptId,
        examId: params.examId,
        candidateId: currentUser.uid,
        candidateName: currentUser.displayName,
        type: params.type,
        severity: params.severity,
        description: params.description,
        candidateExplanation: '',
        status: 'pending',
        reviewerNote: '',
        reviewedBy: '',
        isSimulated: params.isSimulated,
        occurredAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => ({
        ...prev,
        proctoringEvents: [ev, ...prev.proctoringEvents],
        attempts: prev.attempts.map((a) =>
          a.id === params.attemptId && a.proctoringStatus === 'clear'
            ? { ...a, proctoringStatus: 'pending_review', updatedAt: nowIso }
            : a
        ),
      }));
    },
    [currentUser]
  );

  const explainProctoringEvent = useCallback(
    (eventId: string, explanation: string) => {
      setState((prev) => ({
        ...prev,
        proctoringEvents: prev.proctoringEvents.map((ev) =>
          ev.id === eventId
            ? { ...ev, candidateExplanation: explanation, updatedAt: new Date().toISOString() }
            : ev
        ),
      }));
      showToast('Your explanation was saved for human review.', 'success');
    },
    [showToast]
  );

  const reviewProctoringEvent = useCallback(
    (eventId: string, status: ProctoringReviewStatus, note: string) => {
      const reviewerName = currentUser?.displayName || 'Authorized Examiner';
      setState((prev) => {
        const updatedEvents = prev.proctoringEvents.map((ev) =>
          ev.id === eventId
            ? { ...ev, status, reviewerNote: note, reviewedBy: reviewerName, updatedAt: new Date().toISOString() }
            : ev
        );
        const targetEv = updatedEvents.find((e) => e.id === eventId);
        let updatedAttempts = prev.attempts;
        if (targetEv) {
          const siblingEvents = updatedEvents.filter((e) => e.attemptId === targetEv.attemptId);
          const hasPending = siblingEvents.some((e) => e.status === 'pending');
          const hasFurther = siblingEvents.some((e) => e.status === 'further_review');
          const hasVerified = siblingEvents.some((e) => e.status === 'verified');
          const nextProctoringStatus = hasPending
            ? 'pending_review'
            : hasFurther
              ? 'further_review'
              : hasVerified
                ? 'verified'
                : 'dismissed';
          updatedAttempts = prev.attempts.map((a) =>
            a.id === targetEv.attemptId
              ? { ...a, proctoringStatus: nextProctoringStatus, updatedAt: new Date().toISOString() }
              : a
          );
        }
        return { ...prev, proctoringEvents: updatedEvents, attempts: updatedAttempts };
      });
      appendAudit('PROCTORING_EVENT_REVIEWED', 'ProctoringEvent', eventId, `Marked as ${status}. ${note}`);
      showToast(`Proctoring signal marked as ${status.replace('_', ' ')}.`, 'success');
    },
    [appendAudit, currentUser, showToast]
  );

  const updateAttemptReview = useCallback((attemptId: string, updates: Partial<ExamAttempt>) => {
    setState((prev) => ({
      ...prev,
      attempts: prev.attempts.map((a) =>
        a.id === attemptId ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a
      ),
    }));
  }, []);

  const approveAttemptAndQueueCertificate = useCallback(
    (attemptId: string, examinerNote: string) => {
      const reviewerName = currentUser?.displayName || 'Authorized Examiner';
      const nowIso = new Date().toISOString();
      const target = state.attempts.find((a) => a.id === attemptId);
      if (!target) return;

      setState((prev) => {
        const updatedAttempts = prev.attempts.map((a) =>
          a.id === attemptId
            ? {
                ...a,
                status: 'approved' as const,
                examinerNote,
                reviewedBy: reviewerName,
                updatedAt: nowIso,
              }
            : a
        );
        const alreadyHasCert = prev.certificates.some((c) => c.attemptId === attemptId);
        let updatedCerts = prev.certificates;
        if (target.passed && !alreadyHasCert) {
          const newCert: CertificateRecord = {
            certificateId: generateCertificateId(),
            attemptId: target.id,
            candidateId: target.candidateId,
            candidateName: target.candidateName,
            examTitle: target.examTitle,
            institution: target.institution,
            issueDate: nowIso.slice(0, 10),
            status: 'pending_approval',
            percentage: target.percentage,
            issuedBy: reviewerName,
            verificationHash: `sha256:${Math.random().toString(16).slice(2, 10)}...${Math.random().toString(16).slice(2, 8)}`,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          updatedCerts = [newCert, ...prev.certificates];
        }
        return { ...prev, attempts: updatedAttempts, certificates: updatedCerts };
      });
      appendAudit('ATTEMPT_APPROVED', 'ExamAttempt', attemptId, `Approved final result for ${target.candidateName} (${target.percentage}%).`);
      showToast(
        target.passed
          ? 'Examination approved. Certificate queued for admin release.'
          : 'Examination result approved.',
        'success'
      );
    },
    [appendAudit, currentUser, showToast, state.attempts]
  );

  const updateCertificateStatus = useCallback(
    (certificateId: string, status: CertificateRecord['status']) => {
      const issuer = currentUser?.displayName || 'Dr. Eleanor Vance';
      setState((prev) => ({
        ...prev,
        certificates: prev.certificates.map((c) =>
          c.certificateId === certificateId
            ? { ...c, status, issuedBy: status === 'valid' ? issuer : c.issuedBy, updatedAt: new Date().toISOString() }
            : c
        ),
      }));
      appendAudit(
        status === 'valid' ? 'CERTIFICATE_APPROVED' : 'CERTIFICATE_REVOKED',
        'Certificate',
        certificateId,
        `Certificate status set to ${status}.`
      );
      showToast(`Certificate ${certificateId} updated to ${status.replace('_', ' ')}.`, 'success');
    },
    [appendAudit, currentUser, showToast]
  );

  const addQuestion = useCallback(
    (question: Omit<Question, 'id' | 'order'>) => {
      setState((prev) => {
        const examQuestions = prev.questions.filter((q) => q.examId === question.examId);
        const newQ: Question = {
          ...question,
          id: `q-${Date.now()}`,
          order: examQuestions.length + 1,
        };
        const updatedQuestions = [...prev.questions, newQ];
        const updatedExams = prev.exams.map((e) =>
          e.id === question.examId
            ? { ...e, totalQuestions: examQuestions.length + 1, updatedAt: new Date().toISOString() }
            : e
        );
        return { ...prev, questions: updatedQuestions, exams: updatedExams };
      });
      appendAudit('QUESTION_CREATED', 'Question', question.examId, `Added ${question.type} question in ${question.topic}.`);
      showToast('Question added to exam bank.', 'success');
    },
    [appendAudit, showToast]
  );

  const deleteQuestion = useCallback(
    (questionId: string) => {
      setState((prev) => {
        const target = prev.questions.find((q) => q.id === questionId);
        const updatedQuestions = prev.questions.filter((q) => q.id !== questionId);
        const updatedExams = target
          ? prev.exams.map((e) =>
              e.id === target.examId
                ? {
                    ...e,
                    totalQuestions: updatedQuestions.filter((q) => q.examId === target.examId).length,
                    updatedAt: new Date().toISOString(),
                  }
                : e
            )
          : prev.exams;
        return { ...prev, questions: updatedQuestions, exams: updatedExams };
      });
      showToast('Question removed from bank.', 'info');
    },
    [showToast]
  );

  const createExam = useCallback(
    (exam: Omit<Exam, 'id' | 'createdAt' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const newExam: Exam = {
        ...exam,
        id: `exam-${Date.now()}`,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => ({ ...prev, exams: [newExam, ...prev.exams] }));
      appendAudit('EXAM_CREATED', 'Exam', newExam.id, `Created exam "${newExam.title}".`);
      showToast('New examination created.', 'success');
    },
    [appendAudit, showToast]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState({ ...DEFAULT_STATE, activeUserId: state.activeUserId });
    showToast('Demo data restored to defaults.', 'info');
  }, [showToast, state.activeUserId]);

  const setLastSystemCheck = useCallback((res: SystemCheckResult) => {
    setState((prev) => ({ ...prev, lastSystemCheck: res }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        view,
        navigate,
        verifyCertId,
        setVerifyCertId,
        selectedExamId,
        setSelectedExamId,
        selectedAttemptId,
        setSelectedAttemptId,
        firebaseStatus,
        authReady,
        isDemoMode,
        currentUser,
        users: state.users,
        exams: state.exams,
        questions: state.questions,
        attempts: state.attempts,
        proctoringEvents: state.proctoringEvents,
        certificates: state.certificates,
        auditLogs: state.auditLogs,
        lastSystemCheck: state.lastSystemCheck,
        setLastSystemCheck,
        loginDemoRole,
        loginWithGoogle,
        registerCandidate,
        logout,
        updateProfile,
        submitIdentityVerification,
        reviewIdentityVerification,
        toggleUserAccountStatus,
        deleteMyPersonalData,
        upsertAttempt,
        logProctoringEvent,
        explainProctoringEvent,
        reviewProctoringEvent,
        updateAttemptReview,
        approveAttemptAndQueueCertificate,
        updateCertificateStatus,
        addQuestion,
        deleteQuestion,
        createExam,
        resetDemoData,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
