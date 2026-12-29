import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Download, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/seedData';
import { downloadCertificatePdf, generateCertificateQrDataUrl } from '../lib/certificate';

export const ResultsView: React.FC = () => {
  const {
    currentUser,
    attempts,
    questions,
    proctoringEvents,
    selectedAttemptId,
    setSelectedAttemptId,
    explainProctoringEvent,
    navigate,
  } = useApp();

  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (!currentUser) return null;

  const myAttempts = attempts.filter(
    (a) => a.candidateId === currentUser.uid && a.status !== 'in_progress'
  );
  const activeAttempt =
    myAttempts.find((a) => a.id === selectedAttemptId) ?? myAttempts[0];

  if (!activeAttempt) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <Clock className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 font-display text-lg font-semibold text-[#0f2042]">
          No completed examinations yet
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Complete the Full Stack Web Development Certification exam to view your detailed breakdown and AI feedback.
        </p>
        <button
          type="button"
          onClick={() => navigate('exam_instructions')}
          className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] rounded-lg"
        >
          Go to Examination
        </button>
      </div>
    );
  }

  const examQuestions = questions
    .filter((q) => q.examId === activeAttempt.examId)
    .sort((a, b) => a.order - b.order);
  const events = proctoringEvents.filter((e) => e.attemptId === activeAttempt.id);

  return (
    <div className="space-y-6">
      {myAttempts.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {myAttempts.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedAttemptId(a.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                a.id === activeAttempt.id
                  ? 'bg-[#0f2042] text-white border-[#0f2042]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {new Date(a.submittedAt || a.createdAt).toLocaleDateString()} · {a.percentage}%
            </button>
          ))}
        </div>
      )}

      {/* Academic Performance Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Academic Examination Result</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#0f2042]">
                {activeAttempt.examTitle}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {activeAttempt.candidateName} · Completed{' '}
                {new Date(activeAttempt.submittedAt || activeAttempt.updatedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-bold text-[#0f2042] tabular-nums">
                {activeAttempt.percentage}%
              </p>
              <p
                className={`mt-1 inline-flex items-center gap-1.5 text-sm font-semibold ${
                  activeAttempt.passed ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {activeAttempt.passed ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <ShieldAlert className="w-4 h-4" />
                )}
                {activeAttempt.passed ? 'Passed' : 'Did Not Pass'}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Marks Obtained</dt>
              <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                {activeAttempt.obtainedMarks} / {activeAttempt.totalMarks}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Pass Threshold</dt>
              <dd className="mt-1 font-semibold text-slate-900 tabular-nums">60%</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Approval Status</dt>
              <dd className="mt-1 font-semibold text-slate-900 capitalize">
                {activeAttempt.status.replace('_', ' ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Reviewer</dt>
              <dd className="mt-1 font-medium text-slate-700">
                {activeAttempt.reviewedBy || 'Pending review'}
              </dd>
            </div>
          </dl>

          {activeAttempt.examinerNote && (
            <div className="mt-5 p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
              <strong className="text-slate-900">Examiner Note: </strong>
              {activeAttempt.examinerNote}
            </div>
          )}
        </div>

        {/* Separate Proctoring Review Panel */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs text-slate-500">Separate From Academic Score</p>
            <h3 className="mt-1 font-display text-lg font-semibold text-[#0f2042]">
              Proctoring Review Status
            </h3>
            <p className="mt-2 font-medium text-base text-slate-900 capitalize">
              {activeAttempt.proctoringStatus.replace('_', ' ')}
            </p>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Unverified signals never cause a failing academic result. Human reviewers inspect metadata alongside your explanations.
            </p>
            {activeAttempt.proctoringSummary && (
              <p className="mt-3 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-950 leading-relaxed">
                {activeAttempt.proctoringSummary}
              </p>
            )}
          </div>

          {activeAttempt.passed && (
            <button
              type="button"
              onClick={() => navigate('certificates')}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg transition-colors"
            >
              <Award className="w-4 h-4" />
              View Certificate
            </button>
          )}
        </div>
      </div>

      {/* Proctoring Event Explanations */}
      {events.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-[#0f2042]">
            Recorded Proctoring Signals ({events.length})
          </h3>
          <div className="mt-4 divide-y divide-slate-200">
            {events.map((ev) => (
              <div key={ev.id} className="py-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 capitalize">
                    {ev.type.replace('_', ' ')}
                    {ev.isSimulated ? ' · Simulated' : ''}
                  </span>
                  <span className="text-xs text-slate-500 capitalize tabular-nums">
                    {new Date(ev.occurredAt).toLocaleString()} · Status: {ev.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-600 text-xs">{ev.description}</p>
                {ev.candidateExplanation ? (
                  <p className="text-xs text-emerald-800">
                    Your explanation: {ev.candidateExplanation}
                  </p>
                ) : (
                  <div className="flex gap-2 max-w-xl">
                    <input
                      type="text"
                      value={drafts[ev.id] || ''}
                      onChange={(e) => setDrafts({ ...drafts, [ev.id]: e.target.value })}
                      placeholder="Add explanation for the human reviewer..."
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = (drafts[ev.id] || '').trim();
                        if (txt) explainProctoringEvent(ev.id, txt);
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#0f2042] rounded-lg"
                    >
                      Submit Note
                    </button>
                  </div>
                )}
                {ev.reviewerNote && (
                  <p className="text-xs text-slate-700 bg-slate-50 p-2 rounded">
                    Reviewer ({ev.reviewedBy}): {ev.reviewerNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question-Wise Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-display text-base font-semibold text-[#0f2042]">
          Question-Wise Performance & AI Feedback
        </h3>
        <div className="mt-4 divide-y divide-slate-200">
          {examQuestions.map((q) => {
            const ev = activeAttempt.evaluations[q.id];
            const ans = activeAttempt.answers[q.id];
            return (
              <div key={q.id} className="py-5 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">
                      Q{q.order} · {q.topic} · {q.type === 'short' ? 'Short Answer' : q.type === 'multi' ? 'Multiple Answer' : 'Single Choice'}
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{q.prompt}</p>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#0f2042] tabular-nums shrink-0">
                    {ev ? `${ev.marksObtained} / ${ev.maxMarks}` : `0 / ${q.maxMarks}`}
                  </p>
                </div>

                {q.type === 'short' && typeof ans === 'string' && (
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed">
                    <strong className="text-slate-900">Your answer: </strong>
                    {ans || '(blank)'}
                  </p>
                )}

                {ev && (
                  <div className="text-xs text-slate-600 space-y-2">
                    <p>
                      <strong className="text-slate-800">
                        {ev.evaluatedBy === 'gemini'
                          ? 'Gemini AI Feedback: '
                          : ev.evaluatedBy === 'rubric_demo'
                            ? 'Preliminary Rubric Feedback (Simulated): '
                            : ev.evaluatedBy === 'examiner'
                              ? 'Examiner Feedback: '
                              : 'Result: '}
                      </strong>
                      {ev.feedback}
                    </p>
                    {ev.criteria && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                        <span>Correctness: {ev.criteria.correctness}/10</span>
                        <span>Relevance: {ev.criteria.relevance}/10</span>
                        <span>Coverage: {ev.criteria.coverage}/10</span>
                        <span>Clarity: {ev.criteria.clarity}/10</span>
                        <span>Completeness: {ev.criteria.completeness}/10</span>
                      </div>
                    )}
                    {ev.improvements.length > 0 && (
                      <p className="text-[11px] text-indigo-800">
                        Suggestion: {ev.improvements.join(' · ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const CertificatesView: React.FC = () => {
  const { currentUser, certificates, navigate, setVerifyCertId, showToast } = useApp();
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const myCerts = currentUser
    ? certificates.filter((c) => c.candidateId === currentUser.uid)
    : [];

  useEffect(() => {
    myCerts.forEach((cert) => {
      generateCertificateQrDataUrl(cert.certificateId)
        .then((url) => setQrMap((prev) => ({ ...prev, [cert.certificateId]: url })))
        .catch(() => {});
    });
  }, [myCerts.length]);

  const handleDownload = async (certId: string) => {
    const cert = myCerts.find((c) => c.certificateId === certId);
    if (!cert) return;
    setDownloadingId(certId);
    try {
      await downloadCertificatePdf(cert);
      showToast(`Downloaded ${cert.certificateId}.pdf`, 'success');
    } catch {
      showToast('Could not generate PDF certificate.', 'warn');
    } finally {
      setDownloadingId(null);
    }
  };

  if (myCerts.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
        <Award className="w-8 h-8 text-slate-400 mx-auto" />
        <h2 className="mt-3 font-display text-lg font-semibold text-[#0f2042]">
          No certificates issued yet
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Pass your examination (60%+) and await final examiner/admin approval to unlock your downloadable QR certificate.
        </p>
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] rounded-lg"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {myCerts.map((cert) => (
        <div key={cert.certificateId} className="space-y-4">
          {/* High-Fidelity Archival Certificate Preview */}
          <div className="relative rounded-2xl border border-slate-300 overflow-hidden bg-[#fafbfd] shadow-sm">
            <img
              src={ASSETS.certificateBg}
              alt="Certificate guilloche border background"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
            />
            <div className="relative z-10 p-8 sm:p-12 lg:p-16 text-center">
              <p className="text-xs font-semibold tracking-[0.18em] text-[#0f2042]">
                SKILLCERTIFY · {cert.institution.toUpperCase()}
              </p>
              <h2 className="mt-6 font-cert text-4xl sm:text-5xl font-bold text-[#0f2042]">
                Certificate of Achievement
              </h2>
              <p className="mt-6 text-sm text-slate-600">This certifies that</p>
              <p className="mt-2 font-cert text-3xl sm:text-4xl font-bold text-indigo-800">
                {cert.candidateName}
              </p>
              <div className="w-64 h-px bg-slate-300 mx-auto my-4" />
              <p className="text-sm text-slate-600">
                has successfully passed the proctored examination and demonstrated proficiency in
              </p>
              <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#0f2042]">
                {cert.examTitle}
              </p>
              <p className="mt-2 text-xs text-slate-600 tabular-nums">
                Score: {cert.percentage}% · Issued: {cert.issueDate} · Status: {cert.status.replace('_', ' ')}
              </p>

              <div className="mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-6 max-w-2xl mx-auto">
                <div className="text-center sm:text-left">
                  <div className="w-44 h-px bg-slate-400 mb-2 mx-auto sm:mx-0" />
                  <p className="text-xs font-semibold text-[#0f2042]">{cert.issuedBy}</p>
                  <p className="text-[11px] text-slate-500">Authorized Signature</p>
                </div>

                <div className="text-center">
                  <p className="font-mono text-xs font-semibold text-[#0f2042]">{cert.certificateId}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Unique Certificate ID</p>
                </div>

                <div className="bg-white p-1.5 rounded-lg border border-slate-200">
                  {qrMap[cert.certificateId] ? (
                    <img
                      src={qrMap[cert.certificateId]}
                      alt={`Verification QR code for ${cert.certificateId}`}
                      className="w-20 h-20"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-slate-100" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Info className="w-4 h-4 text-indigo-700" />
              <span>Scanning the QR code opens the public verification page with zero private contact data.</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setVerifyCertId(cert.certificateId);
                  navigate('verify_public');
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0f2042] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Open Public Verification
              </button>
              <button
                type="button"
                disabled={downloadingId === cert.certificateId}
                onClick={() => handleDownload(cert.certificateId)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-60 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                {downloadingId === cert.certificateId ? 'Generating PDF...' : 'Download PDF'}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
