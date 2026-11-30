import React, { useEffect, useState } from 'react';
import { FileText, Download, Eye, Paperclip, X } from 'lucide-react';
import { parsePdfAttachment, pdfDataUrlToBlobUrl } from '../utils/attachments';

interface PdfAttachmentBadgeProps {
  rawAttachment?: string | null;
  compact?: boolean;
}

export const PdfAttachmentBadge: React.FC<PdfAttachmentBadgeProps> = ({
  rawAttachment,
  compact = false,
}) => {
  const parsed = parsePdfAttachment(rawAttachment);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!parsed?.dataUrl) {
      setBlobUrl(null);
      return;
    }
    const url = pdfDataUrlToBlobUrl(parsed.dataUrl);
    setBlobUrl(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [parsed?.dataUrl]);

  if (!parsed) return null;

  return (
    <>
      <div
        className={`inline-flex flex-wrap items-center gap-2 ${
          compact ? 'mt-1.5' : 'mt-1.5'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-[#0C5528]">
          {parsed.dataUrl ? (
            <FileText className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Paperclip className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="max-w-[180px] truncate">{parsed.name}</span>
        </span>

        {blobUrl && (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E6E2] bg-white hover:bg-[#F6F7F5] text-[11px] font-semibold text-[#141E19] transition-ui cursor-pointer"
            >
              <Eye className="w-3 h-3 text-[#0C5528]" />
              <span>Ver PDF</span>
            </button>
            <a
              href={blobUrl}
              download={parsed.name}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E6E2] bg-white hover:bg-[#F6F7F5] text-[11px] font-semibold text-[#0C5528] transition-ui"
            >
              <Download className="w-3 h-3" />
              <span>Descargar</span>
            </a>
          </div>
        )}
      </div>

      {previewOpen && blobUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 animate-backdrop-fade">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-[#E2E6E2] flex flex-col max-h-[90vh] animate-modal-pop">
            <div className="bg-[#0A361C] text-white px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-sm font-semibold truncate">{parsed.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={blobUrl}
                  download={parsed.name}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-ui"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar PDF</span>
                </a>
                <button
                  type="button"
                  aria-label="Cerrar vista previa del PDF"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-ui cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[#F6F7F5] flex-1 min-h-[420px]">
              <iframe
                title={`Vista previa ${parsed.name}`}
                src={blobUrl}
                className="w-full h-[70vh] border-0"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
