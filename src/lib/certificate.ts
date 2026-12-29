import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { CertificateRecord } from '../types';

export function buildCertificateVerifyUrl(certificateId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://skillcertify.edu';
  return `${origin}/?verify=${encodeURIComponent(certificateId)}`;
}

export async function generateCertificateQrDataUrl(certificateId: string): Promise<string> {
  const url = buildCertificateVerifyUrl(certificateId);
  return QRCode.toDataURL(url, {
    width: 220,
    margin: 1,
    color: {
      dark: '#0f2042',
      light: '#ffffff',
    },
  });
}

export function generateCertificateId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `SC-${year}-FSWD-${suffix}`;
}

export async function downloadCertificatePdf(cert: CertificateRecord): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Outer institutional frame
  doc.setFillColor(250, 251, 253);
  doc.rect(0, 0, w, h, 'F');

  doc.setDrawColor(15, 32, 66);
  doc.setLineWidth(3);
  doc.rect(28, 28, w - 56, h - 56);

  doc.setDrawColor(109, 40, 217);
  doc.setLineWidth(0.8);
  doc.rect(36, 36, w - 72, h - 72);

  // Header
  doc.setTextColor(15, 32, 66);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SKILLCERTIFY  ·  INSTITUTIONAL CERTIFICATION BOARD', w / 2, 92, { align: 'center' });

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(cert.institution.toUpperCase(), w / 2, 114, { align: 'center' });

  // Title
  doc.setTextColor(15, 32, 66);
  doc.setFont('times', 'bold');
  doc.setFontSize(40);
  doc.text('Certificate of Achievement', w / 2, 182, { align: 'center' });

  // Subtitle
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('This certifies that', w / 2, 224, { align: 'center' });

  // Candidate name
  doc.setTextColor(67, 56, 202);
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.text(cert.candidateName, w / 2, 268, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(w / 2 - 170, 282, w / 2 + 170, 282);

  // Description
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.text('has successfully completed the proctored examination and earned the credential', w / 2, 316, {
    align: 'center',
  });

  // Exam Title
  doc.setTextColor(15, 32, 66);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(cert.examTitle, w / 2, 352, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Final Score: ${cert.percentage}%  ·  Issued: ${cert.issueDate}  ·  Status: ${cert.status.toUpperCase()}`, w / 2, 380, {
    align: 'center',
  });

  // Signature block
  doc.setDrawColor(148, 163, 184);
  doc.line(86, 488, 276, 488);
  doc.setTextColor(15, 32, 66);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(cert.issuedBy || 'Authorized Signatory', 181, 506, { align: 'center' });
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Authorized Signature', 181, 521, { align: 'center' });

  // Certificate ID block
  doc.setTextColor(15, 32, 66);
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(`ID: ${cert.certificateId}`, w / 2, 496, { align: 'center' });
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Scan QR code to verify authenticity online', w / 2, 513, { align: 'center' });

  // QR code
  const qrDataUrl = await generateCertificateQrDataUrl(cert.certificateId);
  doc.addImage(qrDataUrl, 'PNG', w - 196, 434, 108, 108);

  doc.save(`${cert.certificateId}.pdf`);
}
