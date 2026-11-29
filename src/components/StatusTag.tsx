import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock, Minus } from 'lucide-react';
import { SemanticTone } from '../utils/formatters';

interface StatusTagProps {
  label: string;
  tone: SemanticTone;
}

export const StatusTag: React.FC<StatusTagProps> = ({ label, tone }) => {
  const config: Record<
    SemanticTone,
    { text: string; Icon: React.FC<{ className?: string }> }
  > = {
    success: { text: 'text-emerald-800', Icon: CheckCircle2 },
    warning: { text: 'text-amber-700', Icon: AlertTriangle },
    danger: { text: 'text-red-700', Icon: XCircle },
    info: { text: 'text-sky-700', Icon: Clock },
    neutral: { text: 'text-slate-600', Icon: Minus },
  };

  const { text, Icon } = config[tone] || config.neutral;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${text}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
};
