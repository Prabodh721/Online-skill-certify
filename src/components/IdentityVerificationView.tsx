import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Clock, Info, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const IdentityVerificationView: React.FC = () => {
  const { currentUser, submitIdentityVerification, navigate } = useApp();
  const [docType, setDocType] = useState('Student Photo ID (Simulated)');
  const [docName, setDocName] = useState(currentUser?.idDocumentName || '');
  const [consentChecked, setConsentChecked] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [selfieDataUrl, setSelfieDataUrl] = useState(currentUser?.selfiePreviewUrl || '');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  if (!currentUser) return null;

  const handleStartCamera = async () => {
    setCameraError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser camera API is unavailable. You may continue with a simulated selfie confirmation in demo mode.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Camera permission was declined or no webcam was detected. You may record a simulated check for prototype testing.');
    }
  };

  const handleCaptureSelfie = () => {
    if (videoRef.current && cameraActive) {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 320, 240);
        setSelfieDataUrl(canvas.toDataURL('image/jpeg', 0.75));
      }
      stopCamera();
    } else {
      setSelfieDataUrl('SIMULATED_SELFIE_CAPTURED');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setDocName(file.name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !consentChecked) return;
    submitIdentityVerification(docName.trim(), docType, selfieDataUrl || undefined);
  };

  const steps = [
    { label: 'ID Uploaded', done: Boolean(currentUser.idDocumentName || docName) },
    { label: 'Selfie Captured', done: Boolean(currentUser.selfieCaptured || selfieDataUrl) },
    { label: 'Reviewer Check', done: currentUser.verificationStatus === 'verified' },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      {/* Honest Demo Simulation Notice */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
        <div className="text-sm text-indigo-950">
          <p className="font-semibold">Simulated Verification Prototype</p>
          <p className="mt-0.5 text-xs text-indigo-900 leading-relaxed">
            No third-party biometric or government database check is performed here. Do not upload real government IDs — use a sample filename or placeholder image. Authorized reviewers approve status inside the Admin or Examiner workspace.
          </p>
        </div>
      </div>

      {/* Status Summary & Progress */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">Current Verification Status</p>
            <div className="mt-1 flex items-center gap-2">
              {currentUser.verificationStatus === 'verified' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              ) : currentUser.verificationStatus === 'manual_review' ? (
                <ShieldAlert className="w-5 h-5 text-amber-700" />
              ) : (
                <Clock className="w-5 h-5 text-indigo-700" />
              )}
              <span className="font-display text-xl font-bold text-[#0f2042] capitalize">
                {currentUser.verificationStatus.replace('_', ' ')}
              </span>
            </div>
            {currentUser.verificationNote && (
              <p className="mt-1 text-xs text-slate-600">{currentUser.verificationNote}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('system_check')}
            className="px-4 py-2 text-sm font-medium text-[#0f2042] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Proceed to System Check
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-slate-200">
          {steps.map((s, idx) => (
            <div key={s.label} className="flex items-center gap-2.5 text-sm">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                  s.done ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {idx + 1}
              </span>
              <span className={s.done ? 'font-medium text-slate-900' : 'text-slate-500'}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Upload + Live Selfie Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Step 1. Sample Identity Document
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Document type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option>Student Photo ID (Simulated)</option>
              <option>Government ID Card (Simulated)</option>
              <option>Passport Sample (Simulated)</option>
            </select>
          </div>

          <label className="block border border-dashed border-slate-300 hover:border-indigo-400 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50">
            <Upload className="w-6 h-6 text-slate-500 mx-auto" />
            <span className="mt-2 block text-sm font-medium text-slate-900">
              {docName ? docName : 'Choose a sample image or PDF'}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              Only the filename metadata is saved locally in demo mode.
            </span>
            <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={() => setDocName('demo_student_id_sample.png')}
            className="text-xs font-medium text-indigo-700 hover:underline"
          >
            Use sample placeholder ID filename
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#0f2042]">
            Step 2. Live Selfie Check (Explicit Consent)
          </h2>

          <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center relative">
            {cameraActive ? (
              <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
            ) : selfieDataUrl && selfieDataUrl.startsWith('data:image/') ? (
              <img src={selfieDataUrl} alt="Captured selfie preview" className="w-full h-full object-cover" />
            ) : selfieDataUrl === 'SIMULATED_SELFIE_CAPTURED' ? (
              <div className="text-center p-4 text-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="mt-2 text-xs">Simulated selfie step recorded (no webcam image stored)</p>
              </div>
            ) : (
              <div className="text-center p-4 text-slate-400">
                <Camera className="w-8 h-8 mx-auto opacity-60" />
                <p className="mt-2 text-xs">Camera preview stays off until you grant permission.</p>
              </div>
            )}
          </div>

          {cameraError && <p className="text-xs text-amber-800">{cameraError}</p>}

          <div className="flex flex-wrap gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={handleStartCamera}
                className="px-4 py-2 text-xs font-medium text-white bg-[#0f2042] hover:bg-[#173063] rounded-lg"
              >
                Enable Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCaptureSelfie}
                className="px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                Capture Selfie
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setSelfieDataUrl('SIMULATED_SELFIE_CAPTURED');
              }}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Simulate Selfie Step
            </button>
          </div>
        </div>

        <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-1 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
            />
            <span>
              I consent to storing this verification metadata strictly for institutional review. I understand automated matching is simulated in this demo and never shared publicly.
            </span>
          </label>
          <button
            type="submit"
            disabled={!docName.trim() || !consentChecked}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Submit for Review
          </button>
        </div>
      </form>
    </div>
  );
};
