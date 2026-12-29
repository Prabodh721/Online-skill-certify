import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/seedData';

export const LoginView: React.FC = () => {
  const { navigate, loginDemoRole, loginWithGoogle } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="p-6 max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0f2042] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to SkillCertify
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <div className="text-center">
            <p className="font-display text-xl font-bold text-[#0f2042]">SkillCertify</p>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              Sign in to your portal
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Use Google Sign-In for Firebase Auth sync, or explore immediately with a role demo account.
            </p>
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleSignIn}
            className="mt-6 w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-60 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            {signingIn ? 'Opening Google Sign-In...' : 'Continue with Google (Firebase Auth)'}
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs text-slate-500">Demo Mode Accounts</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <div className="space-y-3">
            {[
              { role: 'candidate' as const, label: 'Candidate · Maya Lin', hint: 'Take exam & download certificate', avatar: ASSETS.avatarCandidate },
              { role: 'examiner' as const, label: 'Examiner · Prof. Martin Hale', hint: 'Review AI flags & approve results', avatar: ASSETS.avatarExaminer },
              { role: 'admin' as const, label: 'Admin · Dr. Eleanor Vance', hint: 'Analytics, users & certificates', avatar: ASSETS.avatarAdmin },
            ].map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => loginDemoRole(item.role)}
                className="w-full p-3 border border-slate-200 hover:border-indigo-400 hover:bg-slate-50 rounded-lg flex items-center gap-3 text-left transition-colors"
              >
                <img
                  src={item.avatar}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0f2042] truncate">{item.label}</p>
                  <p className="text-xs text-slate-500 truncate">{item.hint}</p>
                </div>
              </button>
            ))}
          </div>

          <p className="mt-6 text-center text-sm text-slate-600">
            New candidate?{' '}
            <button
              type="button"
              onClick={() => navigate('register')}
              className="font-medium text-indigo-700 hover:text-indigo-900 underline underline-offset-4"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export const RegisterView: React.FC = () => {
  const { navigate, registerCandidate } = useApp();
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    mobile: '',
    dateOfBirth: '',
    institution: '',
    skillCategory: 'Full Stack Web Development',
    password: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.displayName.trim() || !form.email.trim() || !form.institution.trim()) {
      setError('Please complete your full name, email address, and institution name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    // Password is validated client-side only for demo registration and never stored in localStorage.
    registerCandidate({
      displayName: form.displayName,
      email: form.email,
      mobile: form.mobile,
      dateOfBirth: form.dateOfBirth,
      institution: form.institution,
      skillCategory: form.skillCategory,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="p-6 max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0f2042]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to SkillCertify
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#0f2042]">
            Candidate Registration
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Register in Demo Mode to test the full verification, examination, and certificate workflow. Passwords are validated on submit and never saved to browser storage.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
              <input
                type="text"
                required
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="e.g., Arjun Mehta"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@university.edu"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mobile number</label>
              <input
                type="tel"
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="+1 (555) 123-4567"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of birth</label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Institution name</label>
              <input
                type="text"
                required
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                placeholder="Northbridge Institute of Technology"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Course or skill category</label>
              <select
                value={form.skillCategory}
                onChange={(e) => setForm({ ...form, skillCategory: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option>Full Stack Web Development</option>
                <option>Database Systems & SQL</option>
                <option>Front-End Engineering</option>
                <option>Cloud & Distributed Systems</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 8 characters"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-2 pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="text-indigo-700 font-medium underline underline-offset-4"
                >
                  Sign in here
                </button>
              </p>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg transition-colors"
              >
                Create Candidate Account
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
