import { Link } from 'react-router';
import { STATUSES } from '../constants/applications.js';

// Blocks narrower than this share show no inline label (hover/legend still give it).
const MIN_SHARE_FOR_LABEL = 9;

/**
 * Segmented bar: all applications as one whole, split by status in pipeline
 * order. The legend beneath lists every status with its count, so the exact
 * numbers never depend on reading colors (it doubles as the table view).
 */
export function PipelineBar({ byStatus, total }) {
  const parts = STATUSES.map((status) => {
    const count = byStatus[status.value] ?? 0;
    return { ...status, count, share: total ? Math.round((count / total) * 100) : 0 };
  });

  return (
    <div className="pipeline">
      <div className="pipeline__bar" role="list" aria-label="Applications by status">
        {parts
          .filter((part) => part.count > 0)
          .map((part) => (
            <div
              key={part.value}
              role="listitem"
              tabIndex={0}
              className={`pipeline__block status-fill--${part.value}`}
              style={{ flexGrow: part.count }}
              aria-label={`${part.label}: ${part.count} (${part.share}%)`}
            >
              {part.share >= MIN_SHARE_FOR_LABEL && (
                <span className="pipeline__share" aria-hidden="true">
                  {part.share}%
                </span>
              )}
              <span className="pipeline__tooltip" aria-hidden="true">
                {part.label} · {part.count} ({part.share}%)
              </span>
            </div>
          ))}
      </div>

      <ul className="pipeline__legend">
        {parts.map((part) => (
          <li key={part.value}>
            <Link to={`/applications?status=${part.value}`} className="pipeline__legend-item">
              <span className={`status-dot status-dot--${part.value}`} aria-hidden="true" />
              <span className="pipeline__legend-label">{part.label}</span>
              <span className="pipeline__legend-count">{part.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
