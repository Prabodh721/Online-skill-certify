/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { LoginView, RegisterView } from './components/AuthViews';
import { AppShell } from './components/AppShell';
import { PublicVerifyPage } from './components/PublicVerifyPage';
import { CandidateDashboard, PrivacySettingsView } from './components/CandidateDashboard';
import { IdentityVerificationView } from './components/IdentityVerificationView';
import { SystemCheckView } from './components/SystemCheckView';
import { ExamInstructionsView, LiveExamView } from './components/ExamModule';
import { CertificatesView, ResultsView } from './components/ResultsAndCertificates';
import { ExaminerProctoringView, ExaminerSubmissionsView } from './components/ExaminerDashboard';
import {
  AdminAuditView,
  AdminCandidatesView,
  AdminCertificatesView,
  AdminExamsView,
  AdminOverviewView,
} from './components/AdminDashboard';

const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const toneClass =
    toast.tone === 'success'
      ? 'bg-emerald-900 text-white'
      : toast.tone === 'warn'
        ? 'bg-amber-900 text-white'
        : 'bg-[#0f2042] text-white';

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg flex items-start gap-3 text-sm ${toneClass}`}
    >
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={dismissToast}
        className="opacity-75 hover:opacity-100 shrink-0"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const PortalRouter: React.FC = () => {
  const { view, currentUser, navigate } = useApp();

  if (view === 'landing') return <LandingPage />;
  if (view === 'login') return <LoginView />;
  if (view === 'register') return <RegisterView />;
  if (view === 'verify_public') return <PublicVerifyPage />;

  // Protected route gate
  if (!currentUser) {
    return <LoginView />;
  }

  // Role-based access check for Admin & Examiner views
  const isAdminView = view.startsWith('admin_');
  const isExaminerView = view.startsWith('examiner_');

  if (isAdminView && currentUser.role !== 'admin') {
    return (
      <AppShell title="Access Restricted" breadcrumb="SkillCertify / Authorization">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-lg">
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">Administrator Role Required</h2>
          <p className="mt-2 text-sm text-slate-600">
            Your current account ({currentUser.role}) does not have permission to view administrative controls.
          </p>
          <button
            type="button"
            onClick={() => navigate(currentUser.role === 'examiner' ? 'examiner_submissions' : 'dashboard')}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#0f2042] rounded-lg"
          >
            Return to Your Dashboard
          </button>
        </div>
      </AppShell>
    );
  }

  if (isExaminerView && currentUser.role !== 'examiner' && currentUser.role !== 'admin') {
    return (
      <AppShell title="Access Restricted" breadcrumb="SkillCertify / Authorization">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-lg">
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">Examiner Role Required</h2>
          <p className="mt-2 text-sm text-slate-600">
            Only authorized examiners and administrators can review submissions and proctoring signals.
          </p>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#0f2042] rounded-lg"
          >
            Return to Candidate Dashboard
          </button>
        </div>
      </AppShell>
    );
  }

  switch (view) {
    case 'dashboard':
    case 'profile':
      return (
        <AppShell title="Candidate Dashboard" breadcrumb="Candidate Portal / Overview">
          <CandidateDashboard />
        </AppShell>
      );
    case 'identity':
      return (
        <AppShell title="Identity Verification" breadcrumb="Candidate Portal / Identity">
          <IdentityVerificationView />
        </AppShell>
      );
    case 'system_check':
      return (
        <AppShell title="System Compatibility Check" breadcrumb="Candidate Portal / System Check">
          <SystemCheckView />
        </AppShell>
      );
    case 'exam_instructions':
      return (
        <AppShell title="Examination Instructions & Consent" breadcrumb="Candidate Portal / Pre-Exam">
          <ExamInstructionsView />
        </AppShell>
      );
    case 'exam_live':
      return (
        <AppShell title="Live Examination" breadcrumb="Candidate Portal / Active Session">
          <LiveExamView />
        </AppShell>
      );
    case 'results':
      return (
        <AppShell title="Examination Results" breadcrumb="Candidate Portal / Results">
          <ResultsView />
        </AppShell>
      );
    case 'certificates':
      return (
        <AppShell title="Digital Certificates" breadcrumb="Candidate Portal / Certificates">
          <CertificatesView />
        </AppShell>
      );
    case 'privacy':
      return (
        <AppShell title="Privacy & Data Controls" breadcrumb="Candidate Portal / Privacy">
          <PrivacySettingsView />
        </AppShell>
      );
    case 'examiner_submissions':
      return (
        <AppShell title="Submitted Examinations" breadcrumb="Examiner Portal / Evaluation & Approval">
          <ExaminerSubmissionsView />
        </AppShell>
      );
    case 'examiner_proctoring':
      return (
        <AppShell title="Proctoring & Identity Review" breadcrumb="Examiner Portal / Review Queue">
          <ExaminerProctoringView />
        </AppShell>
      );
    case 'admin_overview':
      return (
        <AppShell title="Institutional Analytics" breadcrumb="Admin Portal / Overview">
          <AdminOverviewView />
        </AppShell>
      );
    case 'admin_candidates':
      return (
        <AppShell title="Candidates & Verifications" breadcrumb="Admin Portal / Candidates">
          <AdminCandidatesView />
        </AppShell>
      );
    case 'admin_exams':
      return (
        <AppShell title="Examinations & Question Bank" breadcrumb="Admin Portal / Exams">
          <AdminExamsView />
        </AppShell>
      );
    case 'admin_proctoring':
      return (
        <AppShell title="Proctoring Review Queue" breadcrumb="Admin Portal / Proctoring">
          <ExaminerProctoringView />
        </AppShell>
      );
    case 'admin_certificates':
      return (
        <AppShell title="Certificate Management" breadcrumb="Admin Portal / Certificates">
          <AdminCertificatesView />
        </AppShell>
      );
    case 'admin_audit':
      return (
        <AppShell title="Security & Audit Log" breadcrumb="Admin Portal / Audit Trail">
          <AdminAuditView />
        </AppShell>
      );
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <PortalRouter />
        <ToastBanner />
      </AppProvider>
    </ErrorBoundary>
  );
}
