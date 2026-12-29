import React, { useState } from 'react';
import { CheckCircle2, Sparkles, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProctoringReviewStatus } from '../types';

export const ExaminerSubmissionsView: React.FC = () => {
  const {
    attempts,
    questions,
    proctoringEvents,
    updateAttemptReview,
    approveAttemptAndQueueCertificate,
    showToast,
  } = useApp();

  const submitted = attempts.filter((a) => a.status !== 'in_progress');
  const [selectedId, setSelectedId] = useState<string>(submitted[0]?.id || '');
  const [examinerNote, setExaminerNote] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  const active = submitted.find((a) => a.id === selectedId) ?? submitted[0];

  if (!active) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-sm text-slate-600">No submitted examinations available for review yet.</p>
      </div>
    );
  }

  const examQuestions = questions
    .filter((q) => q.examId === active.examId)
    .sort((a, b) => a.order - b.order);
  const shortQuestions = examQuestions.filter((q) => q.type === 'short');
  const activeEvents = proctoringEvents.filter((e) => e.attemptId === active.id);

  const handleAdjustMarks = (questionId: string, nextMarks: number) => {
    const q = examQuestions.find((item) => item.id === questionId);
    if (!q) return;
    const bounded = Math.max(0, Math.min(q.maxMarks, nextMarks));
    const nextEvaluations = {
      ...active.evaluations,
      [questionId]: {
        ...(active.evaluations[questionId] ?? {
          questionId,
          maxMarks: q.maxMarks,
          feedback: 'Reviewed manually by examiner.',
          improvements: [],
        }),
        marksObtained: bounded,
        evaluatedBy: 'examiner' as const,
        examinerOverridden: true,
      },
    };
    const obtainedMarks = Object.values(nextEvaluations).reduce(
      (sum, ev) => sum + (ev.marksObtained || 0),
      0
    );
    const totalMarks = active.totalMarks || examQuestions.reduce((sum, item) => sum + item.maxMarks, 0);
    const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;
    updateAttemptReview(active.id, {
      evaluations: nextEvaluations,
      obtainedMarks: Math.round(obtainedMarks * 2) / 2,
      percentage,
      passed: percentage >= 60,
    });
    showToast('Rubric score updated.', 'success');
  };

  const handleGenerateSummary = async () => {
    setSummarizing(true);
    try {
      const res = await fetch('/api/gemini/summarize-proctoring', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidateName: active.candidateName,
          examTitle: active.examTitle,
          events: activeEvents,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Gemini summary unavailable.', 'warn');
        return;
      }
      updateAttemptReview(active.id, {
        proctoringSummary: data.summary,
        proctoringRecommendedFocus: data.recommendedFocus,
      });
      showToast('Gemini proctoring briefing generated.', 'success');
    } catch {
      showToast('Unable to reach server Gemini summary endpoint.', 'warn');
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left List */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        <div className="p-4">
          <h2 className="font-display text-sm font-semibold text-[#0f2042]">
            Submitted Exams ({submitted.length})
          </h2>
        </div>
        {submitted.map((att) => (
          <button
            key={att.id}
            type="button"
            onClick={() => {
              setSelectedId(att.id);
              setExaminerNote(att.examinerNote || '');
            }}
            className={`w-full p-4 text-left transition-colors ${
              att.id === active.id ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0f2042] truncate">
                {att.candidateName}
              </span>
              <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                {att.percentage}%
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 capitalize">
              {att.status.replace('_', ' ')} · Signals: {att.proctoringStatus.replace('_', ' ')}
            </p>
          </button>
        ))}
      </div>

      {/* Right Detail */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0f2042]">
                {active.candidateName}
              </h2>
              <p className="text-sm text-slate-600">{active.examTitle} · {active.institution}</p>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold text-[#0f2042] tabular-nums">
                {active.obtainedMarks} / {active.totalMarks} ({active.percentage}%)
              </p>
              <p className="text-xs font-medium text-slate-600 capitalize">
                {active.passed ? 'Academic pass' : 'Below threshold'} · {active.status.replace('_', ' ')}
              </p>
            </div>
          </div>

          {/* Proctoring Summary with Gemini */}
          <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0f2042]">
                  Proctoring Signals ({activeEvents.length})
                </p>
                <p className="text-xs text-slate-500">
                  Signals require human context and never auto-fail a candidate.
                </p>
              </div>
              <button
                type="button"
                disabled={summarizing}
                onClick={handleGenerateSummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {summarizing ? 'Summarizing...' : 'Summarize with Gemini'}
              </button>
            </div>
            {active.proctoringSummary && (
              <p className="text-xs text-slate-700 leading-relaxed">{active.proctoringSummary}</p>
            )}
            {active.proctoringRecommendedFocus && (
              <p className="text-xs text-indigo-800">
                <strong>Focus: </strong>{active.proctoringRecommendedFocus}
              </p>
            )}
          </div>

          {/* Short-Answer Evaluation & Examiner Override */}
          <div className="mt-6 space-y-5">
            <h3 className="font-display text-sm font-semibold text-[#0f2042]">
              Descriptive Answers & Score Override
            </h3>
            {shortQuestions.map((q) => {
              const ev = active.evaluations[q.id];
              const ans = typeof active.answers[q.id] === 'string' ? (active.answers[q.id] as string) : '';
              return (
                <div key={q.id} className="p-4 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <p className="text-sm font-medium text-slate-900 flex-1">{q.prompt}</p>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-xs text-slate-500">Marks</label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={q.maxMarks}
                        value={ev?.marksObtained ?? 0}
                        onChange={(e) => handleAdjustMarks(q.id, Number(e.target.value))}
                        className="w-16 px-2 py-1 text-sm font-mono border border-slate-300 rounded text-right tabular-nums"
                      />
                      <span className="text-xs text-slate-500 tabular-nums">/ {q.maxMarks}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg leading-relaxed">
                    {ans || '(No response submitted)'}
                  </p>
                  {ev && (
                    <p className="text-xs text-slate-600">
                      <strong>Feedback ({ev.evaluatedBy === 'gemini' ? 'Gemini AI' : ev.evaluatedBy === 'examiner' ? 'Examiner Override' : 'Rubric Estimate'}): </strong>
                      {ev.feedback}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final Approval */}
          <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
            <label className="block text-xs font-medium text-slate-700">
              Final Examiner Note
            </label>
            <textarea
              rows={2}
              value={examinerNote}
              onChange={(e) => setExaminerNote(e.target.value)}
              placeholder="Document grading rationale or verification notes..."
              className="w-full p-3 text-sm border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={active.status === 'approved'}
                onClick={() =>
                  approveAttemptAndQueueCertificate(
                    active.id,
                    examinerNote.trim() || 'Reviewed and approved by authorized examiner.'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-50 rounded-lg"
              >
                <CheckCircle2 className="w-4 h-4" />
                {active.status === 'approved' ? 'Already Approved' : 'Approve Final Result'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ExaminerProctoringView: React.FC = () => {
  const {
    proctoringEvents,
    users,
    reviewProctoringEvent,
    reviewIdentityVerification,
  } = useApp();

  const [filter, setFilter] = useState<'all' | ProctoringReviewStatus>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const visibleEvents =
    filter === 'all' ? proctoringEvents : proctoringEvents.filter((e) => e.status === filter);
  const pendingIds = users.filter(
    (u) => u.role === 'candidate' && (u.verificationStatus === 'pending' || u.verificationStatus === 'manual_review')
  );

  return (
    <div className="space-y-8">
      {/* Pending Identity Checks */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-[#0f2042]" />
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Identity Verification Queue ({pendingIds.length})
          </h2>
        </div>
        {pendingIds.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">All submitted candidate identities have been reviewed.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {pendingIds.map((u) => (
              <div key={u.uid} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{u.displayName}</p>
                  <p className="text-xs text-slate-600">
                    {u.institution} · {u.idDocumentType || 'ID document'} ({u.idDocumentName || 'demo file'}) · Status: {u.verificationStatus.replace('_', ' ')}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => reviewIdentityVerification(u.uid, 'verified', 'Approved after simulated manual check.')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                  >
                    Approve ID
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewIdentityVerification(u.uid, 'manual_review', 'Requested clearer document sample.')}
                    className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg"
                  >
                    Manual Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Proctoring Event Queue */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0f2042]">
              Proctoring Event Review Queue
            </h2>
            <p className="text-xs text-slate-500">
              Every automated flag requires human review before any status update.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['all', 'pending', 'dismissed', 'verified', 'further_review'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap ${
                  filter === tab ? 'bg-white text-[#0f2042] shadow-sm' : 'text-slate-600'
                }`}
              >
                {tab === 'further_review' ? 'Further' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {visibleEvents.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No events match this filter.</p>
          ) : (
            visibleEvents.map((ev) => (
              <div key={ev.id} className="py-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0f2042]">
                      {ev.candidateName} · <span className="capitalize">{ev.type.replace('_', ' ')}</span>
                      {ev.isSimulated && <span className="text-xs font-normal text-indigo-700"> (Simulated signal)</span>}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {new Date(ev.occurredAt).toLocaleString()} · Severity: {ev.severity} · Status: {ev.status.replace('_', ' ')}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-700">{ev.description}</p>
                {ev.candidateExplanation && (
                  <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 p-3 rounded-lg">
                    <strong>Candidate Explanation: </strong>{ev.candidateExplanation}
                  </p>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={notes[ev.id] ?? ev.reviewerNote}
                    onChange={(e) => setNotes({ ...notes, [ev.id]: e.target.value })}
                    placeholder="Add human reviewer note..."
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => reviewProctoringEvent(ev.id, 'dismissed', notes[ev.id] || 'Dismissed after context review.')}
                      className="px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewProctoringEvent(ev.id, 'verified', notes[ev.id] || 'Verified as genuine technical or session event.')}
                      className="px-3 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg"
                    >
                      Mark Verified
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewProctoringEvent(ev.id, 'further_review', notes[ev.id] || 'Escalated for second reviewer check.')}
                      className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg"
                    >
                      Further Review
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
