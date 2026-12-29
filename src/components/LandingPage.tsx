import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  FileCheck2,
  Lock,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/seedData';

export const LandingPage: React.FC = () => {
  const { navigate, loginDemoRole, certificates, setVerifyCertId } = useApp();

  const handleOpenVerify = () => {
    const firstValid = certificates.find((c) => c.status === 'valid');
    if (firstValid) setVerifyCertId(firstValid.certificateId);
    navigate('verify_public');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="font-display text-lg font-bold tracking-tight text-[#0f2042] whitespace-nowrap shrink-0"
          >
            SkillCertify
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-[#0f2042] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#ethics"
              className="hover:text-[#0f2042] transition-colors whitespace-nowrap shrink-0"
            >
              Proctoring Ethics
            </a>
            <button
              type="button"
              onClick={handleOpenVerify}
              className="hover:text-[#0f2042] transition-colors whitespace-nowrap shrink-0"
            >
              Verify Credential
            </button>
            <a
              href="#portals"
              className="hover:text-[#0f2042] transition-colors whitespace-nowrap shrink-0"
            >
              Role Portals
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0f2042] rounded-lg hover:bg-[#173063] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-indigo-700">
                Institutional Assessment Platform
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-[#0f2042] leading-[1.08]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  textWrap: 'balance',
                }}
              >
                Credible online certification built for fairness and resilience
              </h1>
              <p className="mt-6 text-base text-slate-600 leading-relaxed max-w-xl">
                Register candidates, verify identity with explicit consent, administer timed examinations that recover from unstable connections, review AI-assisted signals with human judgment, and issue QR-verifiable certificates.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('register')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0f2042] rounded-lg hover:bg-[#173063] transition-colors whitespace-nowrap shrink-0"
                >
                  Register as Candidate
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => loginDemoRole('candidate')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#0f2042] bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  Launch Demo Exam
                </button>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>No automatic AI disqualification</span>
                <span aria-hidden="true">·</span>
                <span>Offline auto-save recovery</span>
                <span aria-hidden="true">·</span>
                <span>Public QR verification</span>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 min-h-[340px]">
              <img
                src={ASSETS.heroCampus}
                alt="Modern university digital assessment hall with daylight and laptop workstations"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b162c]/70 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white">
                <p className="text-sm font-medium">
                  Full Stack Web Development Certification
                </p>
                <p className="mt-1 text-xs text-slate-200 tabular-nums">
                  30 minutes · 20 questions · 60% pass threshold · Human-reviewed proctoring
                </p>
              </div>
            </div>
          </div>

          {/* Full-width 4-column institutional overview strip */}
          <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-display text-2xl font-bold text-[#0f2042] tabular-nums">3 Roles</p>
              <p className="mt-1 text-sm text-slate-600">Dedicated Admin, Examiner, and Candidate workspaces</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#0f2042] tabular-nums">20 Items</p>
              <p className="mt-1 text-sm text-slate-600">MCQ, multi-answer, and short-answer rubric questions</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#0f2042] tabular-nums">100% Human</p>
              <p className="mt-1 text-sm text-slate-600">Review required before any proctoring flag affects status</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#0f2042] tabular-nums">QR PDF</p>
              <p className="mt-1 text-sm text-slate-600">Downloadable diplomas with public credential lookup</p>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="capabilities" className="bg-slate-50 border-y border-slate-200 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0f2042]">
                Designed for real classrooms and imperfect networks
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every workflow works cleanly on standard laptops with clear consent dialogs, periodic local saves, and transparent grading.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-8">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-[#0f2042]">
                  <WifiOff className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#0f2042]">
                  01. Resilient Examination Engine & Auto-Recovery
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                  Answers, review markers, and remaining countdown time persist automatically to browser storage as candidates work. If Wi-Fi drops or a tab refreshes accidentally, candidates resume right where they left off with duplicate submission protection.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-8">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#0f2042]">
                  02. Rubric-Based AI Evaluation
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Objective questions grade deterministically. Short-answer responses use server-side Gemini evaluation across five rubric dimensions with full examiner override.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-8">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-[#0f2042]">
                  <Award className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#0f2042]">
                  03. QR-Verifiable Certificates
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Passing candidates receive a downloadable PDF certificate containing a unique ID and scannable QR code linked to a privacy-safe public verification page.
                </p>
              </div>

              <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-8">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-700">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-lg font-semibold text-[#0f2042]">
                  04. Role-Based Governance & Auditability
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                  Separate dashboards for Administrators, Examiners, and Candidates protect personally identifiable information, record every approval or dismissal in an immutable audit log, and track institutional pass rates cleanly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Ethical Proctoring Commitments */}
        <section id="ethics" className="max-w-7xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-indigo-700">Ethical Integrity Standard</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#0f2042]">
                Signals inform human reviewers. They never fail students automatically.
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                Lighting shifts, family interruptions, and brief network drops happen to ordinary students. SkillCertify treats every automated detection as neutral metadata awaiting explanation and examiner context.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200">
              {[
                {
                  icon: Eye,
                  title: 'Metadata-only monitoring by default',
                  body: 'No continuous video recording or background uploading. Camera and microphone access require explicit per-session candidate consent.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Right to explain every signal',
                  body: 'Candidates can attach written context to any logged event (such as a camera disconnect or tab switch) before a reviewer evaluates it.',
                },
                {
                  icon: Lock,
                  title: 'Strict separation of academic results and review status',
                  body: 'Results clearly display academic mastery independently from proctoring review outcomes. Simulated demo checks are transparently labeled.',
                },
              ].map((item) => (
                <div key={item.title} className="py-6 flex gap-4">
                  <item.icon className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-[#0f2042]">{item.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Demo Role Portals */}
        <section id="portals" className="bg-slate-50 border-t border-slate-200 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#0f2042]">
                  Explore every role immediately
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Launch a pre-populated demo workspace with zero setup, or sign in with Google for live Firebase sync.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenVerify}
                className="text-sm font-medium text-indigo-700 hover:text-indigo-900 underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Test Public QR Verification
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  role: 'candidate' as const,
                  name: 'Maya Lin',
                  label: 'Candidate Workspace',
                  avatar: ASSETS.avatarCandidate,
                  desc: 'Complete ID verification, run hardware compatibility checks, take the 20-question timed exam, view AI feedback, and download your QR certificate.',
                },
                {
                  role: 'examiner' as const,
                  name: 'Prof. Martin Hale',
                  label: 'Examiner Workspace',
                  avatar: ASSETS.avatarExaminer,
                  desc: 'Inspect submitted exams, adjust rubric scores, read Gemini proctoring summaries, dismiss or verify flagged signals, and approve final grades.',
                },
                {
                  role: 'admin' as const,
                  name: 'Dr. Eleanor Vance',
                  label: 'Administrator Workspace',
                  avatar: ASSETS.avatarAdmin,
                  desc: 'Monitor institutional analytics, manage candidate accounts and verification approvals, edit the question bank, issue certificates, and review audit logs.',
                },
              ].map((card) => (
                <div
                  key={card.role}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      <img
                        src={card.avatar}
                        alt={card.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover bg-slate-100"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0f2042]">{card.label}</p>
                        <p className="text-xs text-slate-500">Demo account · {card.name}</p>
                      </div>
                    </div>
                    <p className="mt-4 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loginDemoRole(card.role)}
                    className="mt-6 w-full py-2.5 px-4 text-sm font-medium text-[#0f2042] bg-slate-100 hover:bg-[#0f2042] hover:text-white rounded-lg transition-colors"
                  >
                    Open {card.label.split(' ')[0]} Demo
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-display font-semibold text-[#0f2042]">SkillCertify</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={handleOpenVerify} className="hover:text-[#0f2042]">
              Verify Certificate
            </button>
            <button type="button" onClick={() => navigate('login')} className="hover:text-[#0f2042]">
              Sign In
            </button>
            <button type="button" onClick={() => navigate('register')} className="hover:text-[#0f2042]">
              Candidate Registration
            </button>
          </div>
          <p>© {new Date().getFullYear()} SkillCertify Institutional Assessment</p>
        </div>
      </footer>
    </div>
  );
};
