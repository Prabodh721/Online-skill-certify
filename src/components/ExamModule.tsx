import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Flag,
  Info,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExamAttempt } from '../types';
import { scoreAttempt } from '../lib/evaluation';

export const ExamInstructionsView: React.FC = () => {
  const {
    currentUser,
    exams,
    selectedExamId,
    attempts,
    upsertAttempt,
    navigate,
    showToast,
  } = useApp();

  const [consentMetadata, setConsentMetadata] = useState(true);
  const [consentCamera, setConsentCamera] = useState(false);
  const [consentMic, setConsentMic] = useState(false);

  const exam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
  if (!currentUser || !exam) return null;

  const existingInProgress = attempts.find(
    (a) => a.candidateId === currentUser.uid && a.examId === exam.id && a.status === 'in_progress'
  );

  const handleStart = () => {
    if (!consentMetadata) {
      showToast('Please accept the privacy notice before starting.', 'warn');
      return;
    }
    if (!existingInProgress) {
      const nowIso = new Date().toISOString();
      const newAttempt: ExamAttempt = {
        id: `att-${Date.now()}`,
        examId: exam.id,
        examTitle: exam.title,
        candidateId: currentUser.uid,
        candidateName: currentUser.displayName,
        institution: currentUser.institution,
        status: 'in_progress',
        startedAt: nowIso,
        remainingSeconds: exam.durationMinutes * 60,
        answers: {},
        markedForReview: [],
        totalMarks: 0,
        obtainedMarks: 0,
        percentage: 0,
        passed: false,
        proctoringStatus: 'clear',
        evaluations: {},
        consentMetadataOnly: consentMetadata,
        cameraConsented: consentCamera,
        micConsented: consentMic,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      upsertAttempt(newAttempt);
    }
    navigate('exam_live');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <p className="text-xs font-medium text-indigo-700">{exam.category}</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-[#0f2042]">{exam.title}</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{exam.description}</p>

        <dl className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Duration</dt>
            <dd className="mt-1 font-semibold text-slate-900 tabular-nums">{exam.durationMinutes} minutes</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Questions</dt>
            <dd className="mt-1 font-semibold text-slate-900 tabular-nums">{exam.totalQuestions} items</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Passing Score</dt>
            <dd className="mt-1 font-semibold text-slate-900 tabular-nums">{exam.passingScorePercent}%</dd>
          </div>
        </dl>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-[#0f2042]">
          Privacy-Conscious Proctoring Consent
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          An AI-generated proctoring flag will NEVER automatically fail, disqualify, or penalize you. All signals are metadata requiring human review, and you may attach a written explanation for any unusual event.
        </p>

        <div className="space-y-3 pt-2">
          <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consentMetadata}
              onChange={(e) => setConsentMetadata(e.target.checked)}
              className="mt-1 rounded border-slate-300 text-indigo-700"
            />
            <span>
              <strong>Required:</strong> Allow metadata-only session logging (tab visibility changes, network drops, timestamps) with automatic local answer saving.
            </span>
          </label>

          <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consentCamera}
              onChange={(e) => setConsentCamera(e.target.checked)}
              className="mt-1 rounded border-slate-300 text-indigo-700"
            />
            <span>
              <strong>Optional:</strong> Enable live webcam preview during the exam (no continuous video recording or upload).
            </span>
          </label>

          <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consentMic}
              onChange={(e) => setConsentMic(e.target.checked)}
              className="mt-1 rounded border-slate-300 text-indigo-700"
            />
            <span>
              <strong>Optional:</strong> Permit microphone availability check (no audio recording stored).
            </span>
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('system_check')}
            className="text-sm font-medium text-slate-600 hover:text-[#0f2042]"
          >
            Run System Check First
          </button>
          <button
            type="button"
            disabled={!consentMetadata}
            onClick={handleStart}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-50 rounded-lg transition-colors"
          >
            {existingInProgress ? 'Resume Examination' : 'Start Examination'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const LiveExamView: React.FC = () => {
  const {
    currentUser,
    exams,
    questions,
    selectedExamId,
    attempts,
    proctoringEvents,
    upsertAttempt,
    logProctoringEvent,
    explainProctoringEvent,
    setSelectedAttemptId,
    navigate,
    showToast,
  } = useApp();

  const exam = exams.find((e) => e.id === selectedExamId) ?? exams[0];
  const examQuestions = questions
    .filter((q) => q.examId === exam.id)
    .sort((a, b) => a.order - b.order);

  const attempt = attempts.find(
    (a) => a.candidateId === currentUser?.uid && a.examId === exam.id && a.status === 'in_progress'
  );

  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [cameraStatus, setCameraStatus] = useState<'off' | 'active' | 'interrupted'>('off');
  const [explanationDrafts, setExplanationDrafts] = useState<Record<string, string>>({});
  const [saveStamp, setSaveStamp] = useState('Saved locally');
  const submittedGuardRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const attemptId = attempt?.id;

  // Countdown timer with automatic persistence
  useEffect(() => {
    if (!attempt || attempt.status !== 'in_progress') return;
    const interval = window.setInterval(() => {
      if (attempt.remainingSeconds <= 1) {
        window.clearInterval(interval);
        if (!submittedGuardRef.current) {
          handleFinalizeSubmit();
        }
        return;
      }
      upsertAttempt({
        ...attempt,
        remainingSeconds: attempt.remainingSeconds - 1,
        updatedAt: new Date().toISOString(),
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [attempt?.id, attempt?.remainingSeconds]);

  // Real browser visibilitychange & network monitoring
  useEffect(() => {
    if (!attemptId) return;
    const onVisibility = () => {
      if (document.hidden) {
        logProctoringEvent({
          attemptId,
          examId: exam.id,
          type: 'tab_hidden',
          severity: 'low',
          description: 'Browser tab lost visibility during examination session.',
          isSimulated: false,
        });
      }
    };
    const onOffline = () => {
      setIsOnline(false);
      logProctoringEvent({
        attemptId,
        examId: exam.id,
        type: 'network_drop',
        severity: 'info',
        description: 'Temporary network disconnection detected; answers remain auto-saved locally.',
        isSimulated: false,
      });
    };
    const onOnline = () => {
      setIsOnline(true);
      showToast('Connection restored. Local answers synchronized.', 'success');
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [attemptId, exam.id, logProctoringEvent, showToast]);

  // Optional consented webcam preview
  const startWebcam = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || !attemptId) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraStatus('active');
      const track = stream.getVideoTracks()[0];
      if (track) {
        track.onended = () => {
          setCameraStatus('interrupted');
          logProctoringEvent({
            attemptId,
            examId: exam.id,
            type: 'camera_interrupted',
            severity: 'low',
            description: 'Webcam stream ended unexpectedly during session.',
            isSimulated: false,
          });
        };
      }
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraStatus('interrupted');
    }
  }, [attemptId, exam.id, logProctoringEvent]);

  useEffect(() => {
    if (attempt?.cameraConsented && cameraStatus === 'off') {
      startWebcam();
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  if (!currentUser || !attempt || examQuestions.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto">
        <p className="text-base font-semibold text-slate-900">No active exam session</p>
        <p className="mt-2 text-sm text-slate-600">
          Open the examination instructions page to review consent and begin.
        </p>
        <button
          type="button"
          onClick={() => navigate('exam_instructions')}
          className="mt-4 px-5 py-2 text-sm font-medium text-white bg-[#0f2042] rounded-lg"
        >
          Go to Instructions
        </button>
      </div>
    );
  }

  const question = examQuestions[currentIdx];
  const answer = attempt.answers[question.id];
  const attemptEvents = proctoringEvents.filter((e) => e.attemptId === attempt.id);
  const answeredCount = examQuestions.filter((q) => {
    const val = attempt.answers[q.id];
    return Array.isArray(val) ? val.length > 0 : typeof val === 'string' && val.trim().length > 0;
  }).length;

  const updateAnswer = (val: number[] | string) => {
    upsertAttempt({
      ...attempt,
      answers: { ...attempt.answers, [question.id]: val },
      updatedAt: new Date().toISOString(),
    });
    setSaveStamp(`Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
  };

  const toggleReviewMark = () => {
    const has = attempt.markedForReview.includes(question.id);
    const next = has
      ? attempt.markedForReview.filter((id) => id !== question.id)
      : [...attempt.markedForReview, question.id];
    upsertAttempt({ ...attempt, markedForReview: next, updatedAt: new Date().toISOString() });
  };

  const handleFinalizeSubmit = async () => {
    if (submittedGuardRef.current || submitting) return;
    submittedGuardRef.current = true;
    setSubmitting(true);
    setConfirmOpen(false);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }

    const result = await scoreAttempt(examQuestions, attempt.answers);
    const passed = result.percentage >= exam.passingScorePercent;
    const nowIso = new Date().toISOString();

    const finalized: ExamAttempt = {
      ...attempt,
      status: 'under_review',
      submittedAt: nowIso,
      totalMarks: result.totalMarks,
      obtainedMarks: result.obtainedMarks,
      percentage: result.percentage,
      passed,
      proctoringStatus: attemptEvents.length > 0 ? 'pending_review' : 'clear',
      evaluations: result.evaluations,
      updatedAt: nowIso,
    };

    upsertAttempt(finalized);
    setSelectedAttemptId(finalized.id);
    setSubmitting(false);

    if (result.notices.length > 0) {
      showToast(result.notices[0], 'info');
    } else {
      showToast('Examination submitted and evaluated successfully.', 'success');
    }
    navigate('results');
  };

  const mins = Math.floor(attempt.remainingSeconds / 60);
  const secs = attempt.remainingSeconds % 60;
  const lowTime = attempt.remainingSeconds <= 300;

  return (
    <div className="space-y-6">
      {/* Exam Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0f2042]">{exam.title}</h2>
          <p className="text-xs text-slate-500 tabular-nums">
            Question {currentIdx + 1} of {examQuestions.length} · {answeredCount} answered · {saveStamp}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className={`inline-flex items-center gap-2 font-mono text-base font-semibold tabular-nums ${lowTime ? 'text-red-700' : 'text-[#0f2042]'}`}>
            <Clock className="w-4 h-4" />
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {submitting ? 'Evaluating...' : 'Submit Exam'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Card */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div className="text-xs text-slate-500">
                <span>{question.topic}</span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span>
                  {question.type === 'mcq'
                    ? 'Single Choice'
                    : question.type === 'multi'
                      ? 'Multiple Answer'
                      : 'Short Answer'}
                </span>
                <span aria-hidden="true" className="mx-2">·</span>
                <span className="tabular-nums">{question.maxMarks} marks</span>
              </div>
              <button
                type="button"
                onClick={toggleReviewMark}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  attempt.markedForReview.includes(question.id)
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {attempt.markedForReview.includes(question.id) ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            <h3 className="mt-6 text-lg font-medium text-slate-900 leading-relaxed">
              {question.prompt}
            </h3>

            <div className="mt-6">
              {question.type === 'short' ? (
                <div>
                  <textarea
                    rows={6}
                    value={typeof answer === 'string' ? answer : ''}
                    onChange={(e) => updateAnswer(e.target.value)}
                    placeholder="Write a clear, concise technical explanation..."
                    className="w-full p-4 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Evaluated on technical correctness, relevance, key concept coverage, clarity, and completeness (reviewed by an examiner).
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(question.options ?? []).map((opt, idx) => {
                    const selectedArr = Array.isArray(answer) ? answer : [];
                    const isSelected = selectedArr.includes(idx);
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-50/60 border-indigo-500 text-[#0f2042]'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <input
                          type={question.type === 'mcq' ? 'radio' : 'checkbox'}
                          name={question.id}
                          checked={isSelected}
                          onChange={() => {
                            if (question.type === 'mcq') {
                              updateAnswer([idx]);
                            } else {
                              const next = isSelected
                                ? selectedArr.filter((i) => i !== idx)
                                : [...selectedArr, idx];
                              updateAnswer(next);
                            }
                          }}
                          className="mt-1 text-indigo-700 focus:ring-indigo-500"
                        />
                        <span className="text-sm leading-relaxed">{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={currentIdx === examQuestions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-40 rounded-lg transition-colors"
              >
                Next Question
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Question Palette */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-sm font-semibold text-[#0f2042]">Question Navigation</h3>
              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>Navy: Current</span>
                <span>Green: Answered</span>
                <span>Amber: Review</span>
              </div>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {examQuestions.map((q, idx) => {
                const val = attempt.answers[q.id];
                const isAnswered = Array.isArray(val) ? val.length > 0 : typeof val === 'string' && val.trim().length > 0;
                const isMarked = attempt.markedForReview.includes(q.id);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors border ${
                      isCurrent
                        ? 'bg-[#0f2042] text-white border-[#0f2042]'
                        : isMarked
                          ? 'bg-amber-50 text-amber-900 border-amber-300'
                          : isAnswered
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Privacy-Conscious Proctoring Monitor */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#0f2042]">
                Live Monitoring Panel
              </h3>
              <span className="text-[11px] font-medium text-indigo-700">
                Metadata only
              </span>
            </div>

            <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center relative">
              {cameraStatus === 'active' ? (
                <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-4 text-slate-300">
                  {cameraStatus === 'interrupted' ? (
                    <CameraOff className="w-6 h-6 text-amber-400 mx-auto" />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-400 mx-auto" />
                  )}
                  <p className="mt-2 text-xs">
                    {cameraStatus === 'interrupted'
                      ? 'Camera unavailable or interrupted'
                      : 'Webcam preview paused (no video uploaded)'}
                  </p>
                  <button
                    type="button"
                    onClick={startWebcam}
                    className="mt-2 px-3 py-1 text-xs font-medium bg-white/15 hover:bg-white/25 rounded text-white"
                  >
                    Enable Preview
                  </button>
                </div>
              )}
            </div>

            <dl className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-500">Camera status</dt>
                <dd className="font-medium text-slate-900 capitalize">{cameraStatus}</dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-500">Face detection (Simulated)</dt>
                <dd className="font-medium text-slate-900">
                  {cameraStatus === 'active' ? 'Demo simulation idle' : 'Not active'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-500">Connection status</dt>
                <dd className={`inline-flex items-center gap-1 font-medium ${isOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                  {isOnline ? 'Online' : 'Offline (saving locally)'}
                </dd>
              </div>
              <div className="py-2 flex items-center justify-between">
                <dt className="text-slate-500">Logged events</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">{attemptEvents.length}</dd>
              </div>
            </dl>

            <div className="pt-2 border-t border-slate-200">
              <p className="text-[11px] text-slate-500 mb-2">
                Demo Controls — trigger simulated review signals:
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    logProctoringEvent({
                      attemptId: attempt.id,
                      examId: exam.id,
                      type: 'face_absent',
                      severity: 'medium',
                      description: 'Simulated signal: face not visible for 6 seconds.',
                      isSimulated: true,
                    })
                  }
                  className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                >
                  Simulate Face Absent
                </button>
                <button
                  type="button"
                  onClick={() =>
                    logProctoringEvent({
                      attemptId: attempt.id,
                      examId: exam.id,
                      type: 'multiple_faces',
                      severity: 'medium',
                      description: 'Simulated signal: multiple faces detected briefly.',
                      isSimulated: true,
                    })
                  }
                  className="px-2.5 py-1.5 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                >
                  Simulate Multi-Face
                </button>
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 flex gap-2.5">
            <Info className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
            <p className="text-xs text-indigo-950 leading-relaxed">
              Signals are NOT proof of misconduct and never auto-fail your exam. Use the log below to add context for the human examiner.
            </p>
          </div>

          {/* Live Event Log with Explanation Input */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#0f2042]">Event Log</h3>
            {attemptEvents.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No review signals recorded for this session.</p>
            ) : (
              <div className="mt-3 space-y-3 max-h-72 overflow-y-auto pr-1">
                {attemptEvents.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 capitalize">{ev.type.replace('_', ' ')}</span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(ev.occurredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-600">{ev.description}</p>
                    {ev.isSimulated && <p className="text-[11px] text-indigo-700">Simulated demo signal</p>}
                    {ev.candidateExplanation ? (
                      <p className="text-emerald-800 flex items-start gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>Explained: {ev.candidateExplanation}</span>
                      </p>
                    ) : (
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={explanationDrafts[ev.id] || ''}
                          onChange={(e) => setExplanationDrafts({ ...explanationDrafts, [ev.id]: e.target.value })}
                          placeholder="Explain what happened..."
                          className="flex-1 min-w-0 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (explanationDrafts[ev.id] || '').trim();
                            if (txt) explainProctoringEvent(ev.id, txt);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-white bg-[#0f2042] rounded"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0f2042]">
                  Submit Examination?
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  You have answered <strong className="tabular-nums">{answeredCount}</strong> of{' '}
                  <strong className="tabular-nums">{examQuestions.length}</strong> questions. Once submitted, answers cannot be edited. Short-answer responses will be evaluated using Gemini AI (or labeled offline rubric estimate if unavailable).
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Continue Exam
              </button>
              <button
                type="button"
                onClick={handleFinalizeSubmit}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg"
              >
                Confirm Submission
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
