export default function Field({ label, error, className = '', ...props }) {
  return <label className={`block ${className}`}><span className="mb-2 block text-[13px] font-semibold text-ink">{label}</span><input className={`field ${error ? 'field-error' : ''}`} {...props} />{error && <span className="mt-1.5 block text-xs text-red-600">{error}</span>}</label>;
}
