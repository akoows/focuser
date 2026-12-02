import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import './Notice.css';

const icons = { success: CircleCheck, warning: TriangleAlert, error: CircleAlert, info: Info };

export default function Notice({ variant = 'info', title, children, action, onDismiss, announce = variant === 'error' ? 'alert' : 'status' }) {
  if (children == null || children === false || children === '') return null;
  const Icon = icons[variant];
  return (
    <div className="ui-notice" data-variant={variant}>
      <Icon className="ui-notice-icon" size={20} aria-hidden="true" />
      <div className="ui-notice-content" role={announce ?? undefined}>
        {title && <strong className="ui-notice-title">{title}</strong>}
        <div>{children}</div>
      </div>
      {(action || onDismiss) && <div className="ui-notice-actions">
        {action}
        {onDismiss && <button className="ui-notice-dismiss" type="button" aria-label="Dispensar aviso" onClick={onDismiss}><X size={18} aria-hidden="true" /></button>}
      </div>}
    </div>
  );
}

