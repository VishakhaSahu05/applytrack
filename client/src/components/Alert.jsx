const ICONS = { error: '!', warning: '!', info: 'i', success: '✓' };

/** Inline message. Tone is shown with an icon and text, never with color alone. */
export function Alert({ tone = 'error', title, children, action }) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span className="alert__icon" aria-hidden="true">
        {ICONS[tone]}
      </span>
      <div className="alert__body">
        {title && <strong className="alert__title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  );
}
