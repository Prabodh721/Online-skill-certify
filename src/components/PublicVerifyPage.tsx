import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Search, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { generateCertificateQrDataUrl } from '../lib/certificate';

export const PublicVerifyPage: React.FC = () => {
  const { certificates, verifyCertId, setVerifyCertId, navigate, currentUser } = useApp();
  const [queryId, setQueryId] = useState(verifyCertId);
  const [activeId, setActiveId] = useState(verifyCertId);
  const [qrUrl, setQrUrl] = useState('');

  const match = certificates.find(
    (c) => c.certificateId.toLowerCase() === activeId.trim().toLowerCase()
  );

  useEffect(() => {
    if (match) {
      generateCertificateQrDataUrl(match.certificateId)
        .then(setQrUrl)
        .catch(() => setQrUrl(''));
    } else {
      setQrUrl('');
    }
  }, [match]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveId(queryId.trim());
    setVerifyCertId(queryId.trim());
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate(currentUser ? (currentUser.role === 'admin' ? 'admin_overview' : currentUser.role === 'examiner' ? 'examiner_submissions' : 'dashboard') : 'landing')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0f2042]"
          >
            <ArrowLeft className="w-4 h-4" />
            {currentUser ? 'Back to Portal' : 'Back to Home'}
          </button>
          <span className="font-display font-bold text-[#0f2042]">SkillCertify Verification</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-[#0f2042]">
            Public Credential Verification
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Enter a Certificate ID or scan the QR code printed on any SkillCertify credential. Private candidate contact data is never shown here.
          </p>
        </div>

        <form onSubmit={handleSearch} className="mt-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="e.g., SC-2026-FSWD-8841"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg transition-colors whitespace-nowrap"
          >
            Verify ID
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span>Sample IDs:</span>
          {certificates.slice(0, 2).map((c) => (
            <button
              key={c.certificateId}
              type="button"
              onClick={() => {
                setQueryId(c.certificateId);
                setActiveId(c.certificateId);
              }}
              className="font-mono text-indigo-700 hover:underline"
            >
              {c.certificateId}
            </button>
          ))}
        </div>

        {match ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
              <div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold">
                  {match.status === 'valid' ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                      <span className="text-emerald-800">Valid Credential</span>
                    </>
                  ) : match.status === 'pending_approval' ? (
                    <>
                      <Clock className="w-5 h-5 text-amber-700" />
                      <span className="text-amber-800">Pending Final Approval</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-5 h-5 text-red-700" />
                      <span className="text-red-800">Credential Revoked</span>
                    </>
                  )}
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-[#0f2042]">
                  {match.candidateName}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{match.examTitle}</p>
              </div>

              {qrUrl && (
                <img
                  src={qrUrl}
                  alt={`QR code for ${match.certificateId}`}
                  className="w-24 h-24 border border-slate-200 rounded-lg p-1 bg-white shrink-0"
                />
              )}
            </div>

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Certificate ID</dt>
                <dd className="mt-1 font-mono font-medium text-slate-900">{match.certificateId}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Issue Date</dt>
                <dd className="mt-1 font-medium text-slate-900 tabular-nums">{match.issueDate}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Issuing Institution</dt>
                <dd className="mt-1 font-medium text-slate-900">{match.institution}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Validity Status</dt>
                <dd className="mt-1 font-medium text-slate-900 capitalize">{match.status.replace('_', ' ')}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Authorized Signatory</dt>
                <dd className="mt-1 font-medium text-slate-900">{match.issuedBy}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Integrity Digest</dt>
                <dd className="mt-1 font-mono text-xs text-slate-700">{match.verificationHash}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 text-center">
            <ShieldAlert className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="mt-3 text-base font-semibold text-slate-900">
              No certificate found for "{activeId}"
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Double-check the Certificate ID printed below the authorized signature on the PDF.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
