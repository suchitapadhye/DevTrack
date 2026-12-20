import { Layers3 } from 'lucide-react';

export default function Brand({ compact = false }) {
  return <div className="flex items-center gap-2.5"><span className="brand-mark"><Layers3 size={19} strokeWidth={2.4} /></span>{!compact && <span className="text-[18px] font-bold tracking-[-.045em] text-ink">devtrack<span className="text-forest">.</span></span>}</div>;
}
