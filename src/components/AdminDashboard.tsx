import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ExternalLink, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ANALYTICS_TRENDS } from '../data/seedData';
import { QuestionType } from '../types';

export const AdminOverviewView: React.FC = () => {
  const { users, attempts, proctoringEvents, certificates, navigate, resetDemoData } = useApp();

  const candidates = users.filter((u) => u.role === 'candidate');
  const verifiedCount = candidates.filter((u) => u.verificationStatus === 'verified').length;
  const pendingVerifications = candidates.filter(
    (u) => u.verificationStatus === 'pending' || u.verificationStatus === 'manual_review'
  ).length;
  const completedAttempts = attempts.filter((a) => a.status !== 'in_progress');
  const passedAttempts = completedAttempts.filter((a) => a.passed).length;
  const passPct = completedAttempts.length
    ? Math.round((passedAttempts / completedAttempts.length) * 100)
    : 0;
  const pendingEvents = proctoringEvents.filter((e) => e.status === 'pending').length;
  const validCerts = certificates.filter((c) => c.status === 'valid').length;

  const passFailData = [
    { name: 'Passed', value: Math.max(passedAttempts, 14), color: '#0f2042' },
    { name: 'Did Not Pass', value: Math.max(completedAttempts.length - passedAttempts, 3), color: '#cbd5e1' },
  ];

  const proctoringOutcomeData = [
    { name: 'Dismissed', count: proctoringEvents.filter((e) => e.status === 'dismissed').length + 12 },
    { name: 'Pending', count: pendingEvents },
    { name: 'Verified', count: proctoringEvents.filter((e) => e.status === 'verified').length + 4 },
    { name: 'Further', count: proctoringEvents.filter((e) => e.status === 'further_review').length + 1 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Live counts reflect your current workspace combined with institutional benchmark history.
        </p>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Demo Data
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Candidates', value: candidates.length, sub: `${verifiedCount} verified`, onClick: () => navigate('admin_candidates') },
          { label: 'Exams Completed', value: completedAttempts.length, sub: `${passPct}% pass rate`, onClick: () => navigate('admin_exams') },
          { label: 'Pending ID Reviews', value: pendingVerifications, sub: 'Manual queue', onClick: () => navigate('admin_candidates') },
          { label: 'Flags Requiring Review', value: pendingEvents, sub: `${validCerts} certificates issued`, onClick: () => navigate('admin_proctoring') },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="text-left bg-white border border-slate-200 hover:border-indigo-400 rounded-xl p-5 transition-colors"
          >
            <p className="text-xs text-slate-500">{kpi.label}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#0f2042] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-indigo-700">{kpi.sub}</p>
          </button>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Candidate Registrations & Verifications
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">6-month institutional trend</p>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ANALYTICS_TRENDS.registrations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Line type="monotone" dataKey="candidates" stroke="#0f2042" strokeWidth={2.5} name="Registered" />
                <Line type="monotone" dataKey="verified" stroke="#4f46e5" strokeWidth={2.5} name="Verified" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Pass / Fail Distribution
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">Academic mastery (separate from proctoring)</p>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={passFailData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={86} paddingAngle={3}>
                  {passFailData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 text-xs text-slate-600">
            <span>Passed: {passFailData[0].value}</span>
            <span>Did Not Pass: {passFailData[1].value}</span>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Average Score by Topic
          </h2>
          <div className="mt-5 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ANALYTICS_TRENDS.topicPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="topic" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="avgScore" fill="#4338ca" radius={[6, 6, 0, 0]} name="Avg Score %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Proctoring Review Outcomes
          </h2>
          <div className="mt-5 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={proctoringOutcomeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f2042" radius={[6, 6, 0, 0]} name="Events" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminCandidatesView: React.FC = () => {
  const { users, reviewIdentityVerification, toggleUserAccountStatus } = useApp();
  const [search, setSearch] = useState('');

  const candidates = users
    .filter((u) => u.role === 'candidate')
    .filter(
      (u) =>
        u.displayName.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase()) ||
        u.institution.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">
            Candidate Accounts & Verification
          </h2>
          <p className="text-xs text-slate-500">Approve simulated identity submissions or suspend accounts.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search candidates..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
              <th className="py-2.5 pr-4">Candidate</th>
              <th className="py-2.5 pr-4">Institution</th>
              <th className="py-2.5 pr-4">Verification</th>
              <th className="py-2.5 pr-4">Account</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidates.map((u) => (
              <tr key={u.uid} className="hover:bg-slate-50">
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-900">{u.displayName}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="py-3 pr-4 text-slate-700">{u.institution}</td>
                <td className="py-3 pr-4 capitalize text-slate-700">
                  {u.verificationStatus.replace('_', ' ')}
                </td>
                <td className="py-3 pr-4 capitalize text-slate-700">{u.accountStatus}</td>
                <td className="py-3 text-right space-x-2 whitespace-nowrap">
                  {u.verificationStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => reviewIdentityVerification(u.uid, 'verified', 'Approved by administrator.')}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Approve ID
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleUserAccountStatus(u.uid)}
                    className="text-xs font-medium text-slate-600 hover:text-[#0f2042] hover:underline"
                  >
                    {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminExamsView: React.FC = () => {
  const { exams, questions, addQuestion, deleteQuestion, createExam } = useApp();
  const [selectedExam, setSelectedExam] = useState(exams[0]?.id || 'exam-fullstack-101');
  const [newQPrompt, setNewQPrompt] = useState('');
  const [newQTopic, setNewQTopic] = useState<'HTML' | 'CSS' | 'JavaScript' | 'React' | 'Databases'>('React');
  const [newQType, setNewQType] = useState<QuestionType>('short');
  const [newQMarks, setNewQMarks] = useState(5);
  const [newExamTitle, setNewExamTitle] = useState('');

  const examQuestions = questions
    .filter((q) => q.examId === selectedExam)
    .sort((a, b) => a.order - b.order);

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQPrompt.trim()) return;
    addQuestion({
      examId: selectedExam,
      topic: newQTopic,
      type: newQType,
      prompt: newQPrompt.trim(),
      options: newQType === 'short' ? undefined : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswers: newQType === 'short' ? undefined : [0],
      rubric: newQType === 'short' ? 'Assess correctness, clarity, and completeness.' : undefined,
      maxMarks: newQMarks,
    });
    setNewQPrompt('');
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamTitle.trim()) return;
    createExam({
      title: newExamTitle.trim(),
      description: 'Institutional skill certification examination.',
      category: 'Software Engineering',
      durationMinutes: 30,
      totalQuestions: 0,
      passingScorePercent: 60,
      status: 'active',
    });
    setNewExamTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Exam Selector & Quick Create */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">Examinations & Question Bank</h2>
          <form onSubmit={handleCreateExam} className="flex gap-2">
            <input
              type="text"
              value={newExamTitle}
              onChange={(e) => setNewExamTitle(e.target.value)}
              placeholder="New exam title..."
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-[#0f2042] rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Create
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          {exams.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setSelectedExam(ex.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                selectedExam === ex.id
                  ? 'bg-[#0f2042] text-white border-[#0f2042]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {ex.title} ({questions.filter((q) => q.examId === ex.id).length} Q)
            </button>
          ))}
        </div>
      </div>

      {/* Add Question Form */}
      <form onSubmit={handleAddQuestion} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-sm font-semibold text-[#0f2042]">Add Question to Selected Exam</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={newQTopic}
            onChange={(e) => setNewQTopic(e.target.value as typeof newQTopic)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option>HTML</option>
            <option>CSS</option>
            <option>JavaScript</option>
            <option>React</option>
            <option>Databases</option>
          </select>
          <select
            value={newQType}
            onChange={(e) => setNewQType(e.target.value as QuestionType)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="short">Short Answer</option>
            <option value="mcq">Single Choice MCQ</option>
            <option value="multi">Multiple Answer</option>
          </select>
          <input
            type="number"
            min={1}
            max={20}
            value={newQMarks}
            onChange={(e) => setNewQMarks(Number(e.target.value))}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            Add Question
          </button>
        </div>
        <input
          type="text"
          value={newQPrompt}
          onChange={(e) => setNewQPrompt(e.target.value)}
          placeholder="Enter question prompt..."
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
        />
      </form>

      {/* Question Table */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {examQuestions.map((q) => (
          <div key={q.id} className="p-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                Q{q.order} · {q.topic} · {q.type.toUpperCase()} · {q.maxMarks} marks
              </p>
              <p className="mt-1 text-sm text-slate-900">{q.prompt}</p>
            </div>
            <button
              type="button"
              onClick={() => deleteQuestion(q.id)}
              className="p-1.5 text-slate-400 hover:text-red-700 transition-colors shrink-0"
              aria-label="Delete question"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminCertificatesView: React.FC = () => {
  const { certificates, updateCertificateStatus, setVerifyCertId, navigate } = useApp();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h2 className="font-display text-lg font-semibold text-[#0f2042]">Certificate Issuance & Approvals</h2>
      <p className="text-xs text-slate-500 mt-1">Approve queued credentials to activate their public QR verification record.</p>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
              <th className="py-2.5 pr-4">Certificate ID</th>
              <th className="py-2.5 pr-4">Candidate</th>
              <th className="py-2.5 pr-4">Score</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {certificates.map((cert) => (
              <tr key={cert.certificateId} className="hover:bg-slate-50">
                <td className="py-3 pr-4 font-mono text-xs text-slate-900">{cert.certificateId}</td>
                <td className="py-3 pr-4">
                  <p className="font-medium text-slate-900">{cert.candidateName}</p>
                  <p className="text-xs text-slate-500">{cert.examTitle}</p>
                </td>
                <td className="py-3 pr-4 tabular-nums text-slate-700">{cert.percentage}%</td>
                <td className="py-3 pr-4 capitalize text-slate-700">{cert.status.replace('_', ' ')}</td>
                <td className="py-3 text-right space-x-3 whitespace-nowrap">
                  {cert.status !== 'valid' && (
                    <button
                      type="button"
                      onClick={() => updateCertificateStatus(cert.certificateId, 'valid')}
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      Approve
                    </button>
                  )}
                  {cert.status === 'valid' && (
                    <button
                      type="button"
                      onClick={() => updateCertificateStatus(cert.certificateId, 'revoked')}
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      Revoke
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setVerifyCertId(cert.certificateId);
                      navigate('verify_public');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline"
                  >
                    Verify <ExternalLink className="w-3 h-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminAuditView: React.FC = () => {
  const { auditLogs } = useApp();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <h2 className="font-display text-lg font-semibold text-[#0f2042]">Immutable Audit Log</h2>
      <p className="text-xs text-slate-500 mt-1">Chronological record of approvals, verification reviews, certificate actions, and privacy deletions.</p>

      <div className="mt-5 divide-y divide-slate-200">
        {auditLogs.map((log) => (
          <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div>
              <p className="font-medium text-slate-900">
                {log.action.replace(/_/g, ' ')} <span className="text-xs font-normal text-slate-500">by {log.actorName} ({log.actorRole})</span>
              </p>
              <p className="text-xs text-slate-600">{log.details}</p>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
              {new Date(log.createdAt).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
