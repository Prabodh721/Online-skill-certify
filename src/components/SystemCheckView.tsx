import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SystemCheckResult } from '../types';

type CheckState = 'pass' | 'warn' | 'fail';

export const SystemCheckView: React.FC = () => {
  const { lastSystemCheck, setLastSystemCheck, navigate } = useApp();
  const [running, setRunning] = useState(false);

  const runDiagnostics = async () => {
    setRunning(true);
    let camera: CheckState = 'warn';
    let cameraDetail = 'Camera permission not granted yet. You can still review instructions and grant access later.';
    let microphone: CheckState = 'warn';
    let microphoneDetail = 'Microphone permission not granted yet. Audio is never recorded continuously.';

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        camera = 'pass';
        cameraDetail = 'Webcam detected and accessible.';
        microphone = 'pass';
        microphoneDetail = 'Microphone detected and accessible.';
        stream.getTracks().forEach((t) => t.stop());
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError') {
          camera = 'fail';
          cameraDetail = 'Camera permission denied. Allow camera access in your browser address bar, then re-run check.';
          microphone = 'fail';
          microphoneDetail = 'Microphone permission denied. Allow access in site settings if required by your institution.';
        } else {
          camera = 'warn';
          cameraDetail = 'No hardware camera detected on this device. You can proceed in demo simulation mode.';
          microphone = 'warn';
          microphoneDetail = 'No microphone detected. This does not block you from continuing.';
        }
      }
    } else {
      camera = 'warn';
      cameraDetail = 'Browser does not expose mediaDevices API (possibly insecure context). Use HTTPS or localhost.';
      microphone = 'warn';
      microphoneDetail = 'MediaDevices API unavailable in this browser environment.';
    }

    const ua = navigator.userAgent;
    const isModern = /Chrome|Firefox|Safari|Edg/.test(ua);
    const browser: CheckState = isModern ? 'pass' : 'warn';
    const browserDetail = isModern
      ? `Compatible modern browser detected.`
      : 'Unrecognized browser. Latest Chrome, Firefox, Edge, or Safari is recommended.';

    const online = navigator.onLine;
    const network: CheckState = online ? 'pass' : 'fail';
    const networkDetail = online
      ? 'Internet connection active. Exam answers also auto-save locally to survive temporary drops.'
      : 'Device appears offline. Reconnect before final submission; local exam recovery stays enabled.';

    const w = window.innerWidth;
    const h = window.innerHeight;
    const resolution: CheckState = w >= 1024 && h >= 640 ? 'pass' : w >= 768 ? 'warn' : 'warn';
    const resolutionDetail =
      w >= 1024
        ? `${w} × ${h}px — optimal layout for exam palette and webcam preview.`
        : `${w} × ${h}px — usable, though a laptop screen (≥1024px wide) is more comfortable.`;

    const states = [camera, microphone, browser, network, resolution];
    const readiness: CheckState = states.includes('fail')
      ? 'warn'
      : states.includes('warn')
        ? 'warn'
        : 'pass';
    const readinessDetail =
      readiness === 'pass'
        ? 'All device checks passed. Your laptop is ready for the examination.'
        : 'Some checks need attention or optional permission. You are NOT automatically rejected and may proceed when ready.';

    const result: SystemCheckResult = {
      camera,
      cameraDetail,
      microphone,
      microphoneDetail,
      browser,
      browserDetail,
      network,
      networkDetail,
      resolution,
      resolutionDetail,
      readiness,
      readinessDetail,
      checkedAt: new Date().toISOString(),
    };
    setLastSystemCheck(result);
    setRunning(false);
  };

  const renderBadge = (status: CheckState) => {
    if (status === 'pass') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          Ready
        </span>
      );
    }
    if (status === 'warn') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Review
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800">
        <XCircle className="w-4 h-4 text-red-600" />
        Blocked
      </span>
    );
  };

  const rows = lastSystemCheck
    ? [
        { label: 'Camera availability', status: lastSystemCheck.camera, detail: lastSystemCheck.cameraDetail },
        { label: 'Microphone availability', status: lastSystemCheck.microphone, detail: lastSystemCheck.microphoneDetail },
        { label: 'Browser compatibility', status: lastSystemCheck.browser, detail: lastSystemCheck.browserDetail },
        { label: 'Internet connectivity', status: lastSystemCheck.network, detail: lastSystemCheck.networkDetail },
        { label: 'Screen resolution', status: lastSystemCheck.resolution, detail: lastSystemCheck.resolutionDetail },
        { label: 'Overall device readiness', status: lastSystemCheck.readiness, detail: lastSystemCheck.readinessDetail },
      ]
    : [];

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0f2042]">
            Pre-Examination System Check
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verify camera, microphone, browser, and connectivity. Failed checks display remediation tips and never automatically disqualify candidates.
          </p>
        </div>
        <button
          type="button"
          onClick={runDiagnostics}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0f2042] hover:bg-[#173063] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Checking...' : lastSystemCheck ? 'Re-run Check' : 'Run System Check'}
        </button>
      </div>

      {lastSystemCheck ? (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {rows.map((row) => (
            <div key={row.label} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{row.label}</p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{row.detail}</p>
              </div>
              <div className="shrink-0">{renderBadge(row.status)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            Click <span className="font-semibold text-slate-900">Run System Check</span> to test your laptop hardware and browser readiness.
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => navigate('exam_instructions')}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
        >
          Continue to Exam Instructions
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
