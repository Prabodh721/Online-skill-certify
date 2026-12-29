import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Laptop,
  Lock,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const CandidateDashboard: React.FC = () => {
  const {
    currentUser,
    exams,
    attempts,
    certificates,
    lastSystemCheck,
    navigate,
    setSelectedExamId,
    setSelectedAttemptId,
    updateProfile,
  } = useApp();

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: currentUser?.displayName || '',
    institution: currentUser?.institution || '',
    skillCategory: currentUser?.skillCategory || '',
  });

  if (!currentUser) return null;

  const myAttempts = attempts.filter((a) => a.candidateId === currentUser.uid);
  const inProgressAttempt = myAttempts.find((a) => a.status === 'in_progress');
  const myCerts = certificates.filter((c) => c.candidateId === currentUser.uid);
  const activeExams = exams.filter((e) => e.status === 'active');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(profileForm);
    setEditingProfile(false);
  };

  return (
    <div className="space-y-8">
      {/* Recovery Banner if exam is in progress */}
      {inProgressAttempt && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Examination in progress — saved automatically
            </p>
            <p className="mt-0.5 text-xs text-amber-800 tabular-nums">
              {inProgressAttempt.examTitle} · {Object.keys(inProgressAttempt.answers).length} answered · {Math.floor(inProgressAttempt.remainingSeconds / 60)}m {inProgressAttempt.remainingSeconds % 60}s remaining
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedExamId(inProgressAttempt.examId);
              navigate('exam_live');
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-amber-800 hover:bg-amber-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Resume Exam
          </button>
        </div>
      )}

      {/* Top 4 KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Identity Status</p>
          <p className="mt-2 font-display text-lg font-bold text-[#0f2042] capitalize">
            {currentUser.verificationStatus.replace('_', ' ')}
          </p>
          <button
            type="button"
            onClick={() => navigate('identity')}
            className="mt-2 text-xs font-medium text-indigo-700 hover:underline"
          >
            {currentUser.verificationStatus === 'verified' ? 'View record' : 'Complete verification'}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">System Readiness</p>
          <p className="mt-2 font-display text-lg font-bold text-[#0f2042] capitalize">
            {lastSystemCheck ? (lastSystemCheck.readiness === 'pass' ? 'Ready' : lastSystemCheck.readiness === 'warn' ? 'Ready (Notes)' : 'Action Needed') : 'Not Checked'}
          </p>
          <button
            type="button"
            onClick={() => navigate('system_check')}
            className="mt-2 text-xs font-medium text-indigo-700 hover:underline"
          >
            Run device check
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Exams Completed</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0f2042] tabular-nums">
            {myAttempts.filter((a) => a.status !== 'in_progress').length}
          </p>
          <button
            type="button"
            onClick={() => navigate('results')}
            className="mt-1 text-xs font-medium text-indigo-700 hover:underline"
          >
            View results
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Certificates Issued</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#0f2042] tabular-nums">
            {myCerts.filter((c) => c.status === 'valid').length}
          </p>
          <button
            type="button"
            onClick={() => navigate('certificates')}
            className="mt-1 text-xs font-medium text-indigo-700 hover:underline"
          >
            Open certificates
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Available Exams & Preparation Checklist */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0f2042]">
              Available Examinations
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Complete identity verification and the compatibility check before starting your timed assessment.
            </p>

            <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
              {activeExams.map((exam) => (
                <div key={exam.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#0f2042]">{exam.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{exam.description}</p>
                    <p className="mt-2 text-xs text-slate-500 tabular-nums">
                      {exam.category} · {exam.durationMinutes} minutes · {exam.totalQuestions} questions · Pass {exam.passingScorePercent}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedExamId(exam.id);
                      navigate('exam_instructions');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Read Instructions
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Attempts */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0f2042]">
              Your Examination History
            </h2>
            {myAttempts.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No attempts recorded yet. Start an examination above once you are ready.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                      <th className="py-2.5 pr-4">Examination</th>
                      <th className="py-2.5 pr-4">Score</th>
                      <th className="py-2.5 pr-4">Academic Result</th>
                      <th className="py-2.5 pr-4">Proctoring Review</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myAttempts.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-4 font-medium text-slate-900">{att.examTitle}</td>
                        <td className="py-3 pr-4 tabular-nums text-slate-700">
                          {att.status === 'in_progress' ? '—' : `${att.percentage}%`}
                        </td>
                        <td className="py-3 pr-4 text-slate-700 capitalize">
                          {att.status === 'in_progress' ? 'In progress' : att.passed ? 'Passed' : 'Did not pass'}
                        </td>
                        <td className="py-3 pr-4 text-slate-600 capitalize">
                          {att.proctoringStatus.replace('_', ' ')}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAttemptId(att.id);
                              navigate(att.status === 'in_progress' ? 'exam_live' : 'results');
                            }}
                            className="text-xs font-medium text-indigo-700 hover:underline whitespace-nowrap"
                          >
                            {att.status === 'in_progress' ? 'Resume' : 'View Report'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Profile & Pre-Exam Checklist */}
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#0f2042]">Candidate Profile</h2>
              <button
                type="button"
                onClick={() => {
                  setProfileForm({
                    displayName: currentUser.displayName,
                    institution: currentUser.institution,
                    skillCategory: currentUser.skillCategory,
                  });
                  setEditingProfile(!editingProfile);
                }}
                className="text-xs font-medium text-indigo-700 hover:underline"
              >
                {editingProfile ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.displayName}
                    onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Institution</label>
                  <input
                    type="text"
                    required
                    value={profileForm.institution}
                    onChange={(e) => setProfileForm({ ...profileForm, institution: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Skill category</label>
                  <input
                    type="text"
                    value={profileForm.skillCategory}
                    onChange={(e) => setProfileForm({ ...profileForm, skillCategory: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 text-sm font-medium text-white bg-[#0f2042] rounded-lg hover:bg-[#173063]"
                >
                  Save Profile
                </button>
              </form>
            ) : (
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Full name</dt>
                  <dd className="font-medium text-slate-900">{currentUser.displayName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Institution</dt>
                  <dd className="text-slate-700">{currentUser.institution}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Track</dt>
                  <dd className="text-slate-700">{currentUser.skillCategory}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Email</dt>
                  <dd className="text-slate-700 truncate">{currentUser.email}</dd>
                </div>
              </dl>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-[#0f2042]">Readiness Checklist</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-3">
                {currentUser.verificationStatus === 'verified' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <button type="button" onClick={() => navigate('identity')} className="text-left hover:underline">
                  <span className="font-medium text-slate-900 block">1. Identity Verification</span>
                  <span className="text-xs text-slate-500 capitalize">{currentUser.verificationStatus.replace('_', ' ')}</span>
                </button>
              </li>
              <li className="flex items-start gap-3">
                {lastSystemCheck?.readiness === 'pass' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <Laptop className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <button type="button" onClick={() => navigate('system_check')} className="text-left hover:underline">
                  <span className="font-medium text-slate-900 block">2. System Compatibility</span>
                  <span className="text-xs text-slate-500">{lastSystemCheck ? 'Check completed' : 'Recommended before exam'}</span>
                </button>
              </li>
              <li className="flex items-start gap-3">
                <UserCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <button type="button" onClick={() => navigate('exam_instructions')} className="text-left hover:underline">
                  <span className="font-medium text-slate-900 block">3. Review Consent & Rules</span>
                  <span className="text-xs text-slate-500">Metadata-only proctoring policy</span>
                </button>
              </li>
              <li className="flex items-start gap-3">
                <Award className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <button type="button" onClick={() => navigate('certificates')} className="text-left hover:underline">
                  <span className="font-medium text-slate-900 block">4. Download Certificate</span>
                  <span className="text-xs text-slate-500">Issued upon examiner approval</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

export const PrivacySettingsView: React.FC = () => {
  const { currentUser, updateProfile, deleteMyPersonalData } = useApp();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!currentUser) return null;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[#0f2042]" />
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">
            What Data SkillCertify Collects
          </h2>
        </div>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          By default, SkillCertify operates in metadata-only proctoring mode. Continuous webcam video and microphone audio are never recorded or uploaded in the background.
        </p>

        <ul className="mt-4 divide-y divide-slate-200 border-t border-slate-200 text-sm">
          <li className="py-3 flex justify-between gap-4">
            <span className="font-medium text-slate-900">Identity document metadata</span>
            <span className="text-slate-600">Authorized reviewers & admins only</span>
          </li>
          <li className="py-3 flex justify-between gap-4">
            <span className="font-medium text-slate-900">Proctoring event timestamps</span>
            <span className="text-slate-600">Tab visibility, network drop, camera interruptions</span>
          </li>
          <li className="py-3 flex justify-between gap-4">
            <span className="font-medium text-slate-900">Continuous video/audio recordings</span>
            <span className="text-emerald-700 font-medium">Disabled by default</span>
          </li>
          <li className="py-3 flex justify-between gap-4">
            <span className="font-medium text-slate-900">Public QR verification fields</span>
            <span className="text-slate-600">Name, credential title, issue date, ID, validity only</span>
          </li>
        </ul>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-[#0f2042]">
          Data Retention Preference
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose how long identity verification metadata should be retained after certification.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[30, 90, 180, 365].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => updateProfile({ dataRetentionDays: days })}
              className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors ${
                currentUser.dataRetentionDays === days
                  ? 'bg-[#0f2042] text-white border-[#0f2042]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {days} days
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-red-200 rounded-xl p-6">
        <div className="flex items-center gap-2 text-red-800">
          <Trash2 className="w-5 h-5" />
          <h2 className="font-display text-base font-semibold">Delete Identity Metadata</h2>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          You may remove your uploaded ID reference, selfie preview, phone number, and date of birth at any time. Previously issued certificate records remain verifiable by ID.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 px-4 py-2 text-sm font-medium text-red-700 border border-red-300 hover:bg-red-50 rounded-lg transition-colors"
          >
            Request Data Deletion
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                deleteMyPersonalData();
                setConfirmDelete(false);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
