export const MAX_PDF_BYTES = 2 * 1024 * 1024; // 2 MB

export interface ParsedPdfAttachment {
  name: string;
  dataUrl: string | null;
}

const PDF_DATA_URL_REGEX = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/;

export function isPdfFilenameAndMime(name?: string | null, mimeType?: string | null): boolean {
  const cleanName = (name || '').trim().toLowerCase();
  if (!cleanName.endsWith('.pdf')) return false;
  if (mimeType && mimeType.trim() !== '' && mimeType.trim().toLowerCase() !== 'application/pdf') {
    return false;
  }
  return true;
}

export function isValidPdfDataUrl(dataUrl?: string | null): boolean {
  if (!dataUrl || typeof dataUrl !== 'string') return false;
  const match = dataUrl.trim().match(PDF_DATA_URL_REGEX);
  if (!match) return false;
  const base64 = match[1];
  try {
    const decoded =
      typeof atob === 'function'
        ? atob(base64.slice(0, 16))
        : Buffer.from(base64.slice(0, 16), 'base64').toString('binary');
    return decoded.startsWith('%PDF-');
  } catch {
    return false;
  }
}

export function serializePdfAttachment(name: string, dataUrl: string): string {
  const cleanName = name.trim() || 'documento.pdf';
  if (!isPdfFilenameAndMime(cleanName, 'application/pdf')) {
    throw new Error('Solo se permiten archivos con extensión .pdf.');
  }
  if (!isValidPdfDataUrl(dataUrl)) {
    throw new Error('El archivo seleccionado no es un documento PDF válido.');
  }
  return JSON.stringify({ name: cleanName, dataUrl: dataUrl.trim() });
}

export function parsePdfAttachment(raw?: string | null): ParsedPdfAttachment | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { name?: unknown; dataUrl?: unknown };
      if (
        typeof parsed?.name === 'string' &&
        parsed.name.trim() &&
        typeof parsed?.dataUrl === 'string' &&
        isValidPdfDataUrl(parsed.dataUrl)
      ) {
        return {
          name: parsed.name.trim(),
          dataUrl: parsed.dataUrl.trim(),
        };
      }
    } catch {
      // Fallback to treating as filename string
    }
  }

  if (trimmed.startsWith('data:')) {
    if (isValidPdfDataUrl(trimmed)) {
      return { name: 'justificante.pdf', dataUrl: trimmed };
    }
    return null;
  }

  return { name: trimmed, dataUrl: null };
}

export function validateServerPdfAttachment(
  raw: unknown
): { ok: true; value: string | undefined } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'El adjunto debe enviarse en formato PDF válido.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };

  if (trimmed.startsWith('{')) {
    let parsed: { name?: unknown; dataUrl?: unknown };
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: 'Formato de adjunto PDF inválido.' };
    }
    if (
      typeof parsed?.name !== 'string' ||
      !isPdfFilenameAndMime(parsed.name, 'application/pdf') ||
      typeof parsed?.dataUrl !== 'string' ||
      !isValidPdfDataUrl(parsed.dataUrl)
    ) {
      return { ok: false, error: 'Solo se permiten archivos en formato PDF (.pdf) válido.' };
    }
    const base64Part = parsed.dataUrl.trim().split(',')[1] || '';
    const estimatedBytes = Math.floor((base64Part.length * 3) / 4);
    if (estimatedBytes > MAX_PDF_BYTES + 64 * 1024) {
      return { ok: false, error: 'El archivo PDF supera el límite permitido de 2 MB.' };
    }
    return {
      ok: true,
      value: JSON.stringify({ name: parsed.name.trim(), dataUrl: parsed.dataUrl.trim() }),
    };
  }

  if (!isPdfFilenameAndMime(trimmed, null)) {
    return { ok: false, error: 'Solo se permiten archivos en formato PDF (.pdf).' };
  }

  return { ok: true, value: trimmed };
}

export function pdfDataUrlToBlobUrl(dataUrl: string): string | null {
  if (!isValidPdfDataUrl(dataUrl)) return null;
  const base64 = dataUrl.split(',')[1];
  if (!base64) return null;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}
