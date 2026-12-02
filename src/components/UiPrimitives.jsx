import { useId } from 'react';

export function Button({ variant = 'secondary', loading = false, selected, disabled, className = '', ...props }) {
  return <button type="button" {...props} className={`pilot-button button button-${variant}${selected ? ' selected' : ''} ${className}`.trim()} aria-pressed={selected} aria-busy={loading || undefined} disabled={disabled || loading} />;
}

export function IconButton({ label, loading = false, disabled, selected, className = '', ...props }) {
  return <button type="button" {...props} className={`pilot-icon-button ${className}`.trim()} aria-label={label} title={label} aria-busy={loading || undefined} aria-pressed={selected} disabled={disabled || loading} />;
}

export function Field({ label, help, error, disabled, children }) {
  const id = useId();
  return (
    <div className="pilot-field-group">
      <label htmlFor={id}>{label}</label>
      {children({
        id, disabled,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
      })}
      {help && <small className="pilot-field-help" id={`${id}-help`}>{help}</small>}
      {error && <small className="pilot-field-error" id={`${id}-error`}>{error}</small>}
    </div>
  );
}
