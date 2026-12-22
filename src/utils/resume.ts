export const RESUME_PDF_PATH = '/resume/Nagarjuna_Shiva_A_Resume.pdf';
export const RESUME_PDF_FILENAME = 'Nagarjuna_Shiva_A_Resume.pdf';

/**
 * Programmatically triggers a clean browser download for the official Resume PDF.
 */
export function downloadResumePdf(): void {
  if (typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = RESUME_PDF_PATH;
  link.download = RESUME_PDF_FILENAME;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
