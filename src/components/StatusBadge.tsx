import { CheckCircle2, Clock, CircleDot } from 'lucide-react';
import type { InstallmentStatus } from '../types/loan';

interface StatusBadgeProps {
  status: InstallmentStatus;
}

const BADGE_MAP: Record<
  InstallmentStatus,
  {
    label: string;
    classes: string;
    Icon: typeof CheckCircle2;
  }
> = {
  PAID: {
    label: 'Pagada',
    classes: 'bg-emerald-50 text-[#10B981] border-emerald-200',
    Icon: CheckCircle2,
  },
  NEXT: {
    label: 'Próxima',
    classes: 'bg-amber-50 text-[#D97706] border-amber-200',
    Icon: CircleDot,
  },
  PENDING: {
    label: 'Pendiente',
    classes: 'bg-slate-100 text-[#64748B] border-slate-200',
    Icon: Clock,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, classes, Icon } = BADGE_MAP[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
