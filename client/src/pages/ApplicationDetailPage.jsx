import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { Alert } from '../components/Alert.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { StatusSelect } from '../components/StatusSelect.jsx';
import { STATUS_LABELS, WORK_MODE_LABELS } from '../constants/applications.js';
import { useApiQuery } from '../hooks/useApiQuery.js';
import { useToast } from '../hooks/useToast.js';
import { describeDueDate, formatDate, formatDateTime } from '../utils/dates.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const fetchApplication = useCallback((signal) => applicationsApi.get(id, signal), [id]);
  const { data: application, error, isLoading, reload } = useApiQuery(fetchApplication);

  if (error?.status === 404 || error?.status === 400) {
    return <NotFoundPage message="This application does not exist or was deleted." />;
  }
  if (error) {
    return (
      <Alert
        title="Could not load the application"
        action={
          <button type="button" className="button button--secondary button--small" onClick={reload}>
            Retry
          </button>
        }
      >
        {error.message}
      </Alert>
    );
  }
  if (!application || (isLoading && application.id !== id))
    return <Spinner label="Loading application…" />;

  async function changeStatus(status) {
    setIsBusy(true);
    try {
      await applicationsApi.update(id, { status });
      toast.success(`Status changed to ${STATUS_LABELS[status]}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete() {
    setIsBusy(true);
    try {
      await applicationsApi.remove(id);
      toast.success('Application deleted');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setIsBusy(false);
      setConfirmingDelete(false);
    }
  }

  const history = [...application.statusHistory].reverse();

  return (
    <>
      <title>{`${application.company} · ApplyTrack`}</title>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/applications">Applications</Link> <span aria-hidden="true">/</span>{' '}
        {application.company}
      </nav>

      <div className="page-header">
        <div>
          <h1>{application.position}</h1>
          <p className="lead">{application.company}</p>
        </div>
        <div className="page-header__actions">
          <StatusSelect
            value={application.status}
            onChange={changeStatus}
            disabled={isBusy}
            label="Change status"
          />
          <Link to={`/applications/${id}/edit`} className="button button--secondary">
            Edit
          </Link>
          <button
            type="button"
            className="button button--ghost-danger"
            onClick={() => setConfirmingDelete(true)}
            disabled={isBusy}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <section className="card" aria-labelledby="details-title">
          <h2 id="details-title" className="card__title">
            Details
          </h2>
          <dl className="details">
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={application.status} />
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{application.location || '—'}</dd>
            </div>
            <div>
              <dt>Work mode</dt>
              <dd>{WORK_MODE_LABELS[application.workMode] ?? '—'}</dd>
            </div>
            <div>
              <dt>Applied on</dt>
              <dd>{formatDate(application.appliedAt)}</dd>
            </div>
            <div>
              <dt>Follow up on</dt>
              <dd>
                {formatDate(application.followUpAt)}
                {application.followUpAt && (
                  <span className="muted small"> ({describeDueDate(application.followUpAt)})</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Job posting</dt>
              <dd>
                {application.jobUrl ? (
                  <a
                    href={application.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all"
                  >
                    {application.jobUrl}
                  </a>
                ) : (
                  '—'
                )}
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(application.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDateTime(application.updatedAt)}</dd>
            </div>
          </dl>

          <h3 className="card__subtitle">Notes</h3>
          {application.notes ? (
            <p className="notes">{application.notes}</p>
          ) : (
            <p className="muted">No notes yet.</p>
          )}
        </section>

        <section className="card" aria-labelledby="history-title">
          <h2 id="history-title" className="card__title">
            Status history
          </h2>
          <ol className="timeline">
            {history.map((entry, index) => (
              <li
                key={`${entry.status}-${entry.changedAt}`}
                className={index === 0 ? 'timeline__item is-current' : 'timeline__item'}
              >
                <span className={`status-dot status-dot--${entry.status}`} aria-hidden="true" />
                <div>
                  <strong>{STATUS_LABELS[entry.status]}</strong>
                  <div className="muted small">{formatDateTime(entry.changedAt)}</div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this application?"
          confirmLabel="Delete"
          isBusy={isBusy}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        >
          <p>
            <strong>{application.company}</strong> – {application.position} and its history will be
            permanently removed.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
