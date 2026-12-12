import { STATUS_LABELS } from '../constants/applications.js';

/** Status pill: a colored dot carries identity, the text label carries meaning. */
export function StatusBadge({ status }) {
  return (
    <span className="status-badge">
      <span className={`status-dot status-dot--${status}`} aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
