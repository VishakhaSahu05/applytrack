import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { Alert } from '../components/Alert.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { StatusSelect } from '../components/StatusSelect.jsx';
import {
  PAGE_SIZE,
  SORT_OPTIONS,
  STATUSES,
  STATUS_LABELS,
  WORK_MODE_LABELS,
} from '../constants/applications.js';
import { useApiQuery } from '../hooks/useApiQuery.js';
import { useToast } from '../hooks/useToast.js';
import { daysFromToday, formatDate } from '../utils/dates.js';

const SEARCH_DEBOUNCE_MS = 300;
const CLOSED_STATUSES = ['rejected', 'withdrawn'];

const sameText = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();

export function ApplicationsPage() {
  const toast = useToast();
  // Filters live in the URL, so they survive reloads and work with the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const search = searchParams.get('search') ?? '';
  const sort = searchParams.get('sort') ?? 'recent';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(search);
  const searchTimer = useRef(null);
  const [pendingId, setPendingId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const fetchApplications = useCallback(
    (signal) => applicationsApi.list({ status, search, sort, page, limit: PAGE_SIZE }, signal),
    [status, search, sort, page],
  );
  const { data, error, isLoading, reload } = useApiQuery(fetchApplications);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  /** Updates URL params; any filter change returns to page 1. */
  function updateParams(changes) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value === '' || value === null || (key === 'page' && value === 1)) next.delete(key);
        else next.set(key, value);
      }
      if (!('page' in changes)) next.delete('page');
      return next;
    });
  }

  function handleSearchChange(event) {
    const { value } = event.target;
    setSearchInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(
      () => updateParams({ search: value.trim() }),
      SEARCH_DEBOUNCE_MS,
    );
  }

  async function handleStatusChange(application, newStatus) {
    setPendingId(application.id);
    try {
      await applicationsApi.update(application.id, { status: newStatus });
      toast.success(`${application.company} moved to ${STATUS_LABELS[newStatus]}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPendingId(null);
    }
  }

  async function handleDelete() {
    setPendingId(toDelete.id);
    try {
      await applicationsApi.remove(toDelete.id);
      toast.success(`Deleted ${toDelete.company} – ${toDelete.position}`);
      // Deleting the last row of a page would leave an empty page: step back.
      if (data.items.length === 1 && page > 1) updateParams({ page: page - 1 });
      else reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPendingId(null);
      setToDelete(null);
    }
  }

  const hasFilters = Boolean(status || search);
  const items = data?.items ?? [];

  return (
    <>
      <title>Applications · ApplyTrack</title>
      <div className="page-header">
        <div>
          <h1>Applications</h1>
          <p className="muted">
            {data
              ? `${data.pagination.total} ${hasFilters ? 'matching' : 'in total'}`
              : 'Your job applications'}
          </p>
        </div>
        <Link to="/applications/new" className="button">
          + New application
        </Link>
      </div>

      <div className="toolbar" role="search">
        <input
          type="search"
          className="input toolbar__search"
          placeholder="Search company, position or location"
          aria-label="Search applications"
          value={searchInput}
          onChange={handleSearchChange}
          maxLength={100}
        />
        <select
          className="select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => updateParams({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          className="select"
          aria-label="Sort by"
          value={sort}
          onChange={(e) =>
            updateParams({ sort: e.target.value === 'recent' ? '' : e.target.value })
          }
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <Alert
          title="Could not load applications"
          action={
            <button
              type="button"
              className="button button--secondary button--small"
              onClick={reload}
            >
              Retry
            </button>
          }
        >
          {error.message}
        </Alert>
      )}

      {!data && isLoading && <Spinner label="Loading applications…" />}

      {data &&
        items.length === 0 &&
        (hasFilters ? (
          <EmptyState
            title="No matching applications"
            action={
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams({});
                }}
              >
                Clear filters
              </button>
            }
          >
            Try a different search term or status.
          </EmptyState>
        ) : (
          <EmptyState
            title="No applications yet"
            action={
              <Link to="/applications/new" className="button">
                Add your first application
              </Link>
            }
          >
            Every job you save or apply to will show up here.
          </EmptyState>
        ))}

      {items.length > 0 && (
        <div
          className={isLoading ? 'card table-card is-refreshing' : 'card table-card'}
          aria-busy={isLoading}
        >
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Company &amp; position</th>
                <th scope="col">Status</th>
                <th scope="col" className="hide-sm">
                  Location
                </th>
                <th scope="col" className="hide-sm">
                  Applied
                </th>
                <th scope="col">Follow-up</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((app) => {
                const followUpDays = app.followUpAt ? daysFromToday(app.followUpAt) : null;
                const isOverdue =
                  followUpDays !== null &&
                  followUpDays < 0 &&
                  !CLOSED_STATUSES.includes(app.status);
                return (
                  <tr key={app.id}>
                    <td>
                      <Link to={`/applications/${app.id}`} className="table__primary">
                        {app.company}
                      </Link>
                      <div className="muted small">{app.position}</div>
                    </td>
                    <td>
                      <StatusSelect
                        value={app.status}
                        onChange={(next) => handleStatusChange(app, next)}
                        disabled={pendingId === app.id}
                        label={`Status of ${app.company}`}
                      />
                    </td>
                    <td className="hide-sm">
                      {app.location || '—'}
                      {app.workMode && !sameText(app.location, WORK_MODE_LABELS[app.workMode]) && (
                        <div className="muted small">{WORK_MODE_LABELS[app.workMode]}</div>
                      )}
                    </td>
                    <td className="hide-sm nowrap">{formatDate(app.appliedAt)}</td>
                    <td className="nowrap" data-label="Follow-up">
                      {formatDate(app.followUpAt)}
                      {isOverdue && <div className="overdue">! Overdue</div>}
                    </td>
                    <td className="table__actions">
                      <Link
                        to={`/applications/${app.id}/edit`}
                        className="button button--ghost button--small"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="button button--ghost-danger button--small"
                        onClick={() => setToDelete(app)}
                        disabled={pendingId === app.id}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          onPageChange={(next) => updateParams({ page: next })}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this application?"
          confirmLabel="Delete"
          isBusy={pendingId === toDelete.id}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        >
          <p>
            <strong>{toDelete.company}</strong> – {toDelete.position} and its history will be
            permanently removed.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
