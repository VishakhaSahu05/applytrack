import { Link } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { Alert } from '../components/Alert.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { PipelineBar } from '../components/PipelineBar.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { StatTile } from '../components/StatTile.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useApiQuery } from '../hooks/useApiQuery.js';
import { useAuth } from '../hooks/useAuth.js';
import { describeDueDate, formatDate, timeAgo } from '../utils/dates.js';

// Module-level, so the fetcher identity is stable and the query runs once per mount.
const fetchStats = (signal) => applicationsApi.stats(signal);

export function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, error, isLoading, reload } = useApiQuery(fetchStats);
  const firstName = user.name.split(' ')[0];

  return (
    <>
      <title>Dashboard · ApplyTrack</title>
      <div className="page-header">
        <div>
          <h1>Hi, {firstName}</h1>
          <p className="muted">Here is where your job search stands today.</p>
        </div>
      </div>

      {error && (
        <Alert
          title="Could not load your dashboard"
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

      {!stats && isLoading && <Spinner label="Loading your dashboard…" />}

      {stats && stats.total === 0 && (
        <EmptyState
          title="No applications yet"
          action={
            <Link to="/applications/new" className="button">
              Add your first application
            </Link>
          }
        >
          Save jobs you are interested in, track where you have applied and never miss a follow-up.
        </EmptyState>
      )}

      {stats && stats.total > 0 && <DashboardContent stats={stats} />}
    </>
  );
}

function DashboardContent({ stats }) {
  return (
    <div className="dashboard">
      <section className="stat-grid" aria-label="Key numbers">
        <StatTile
          label="Total applications"
          value={stats.total}
          sub={`${stats.byStatus.wishlist} on the wishlist`}
        />
        <StatTile label="Active" value={stats.active} sub="Still in progress" />
        <StatTile
          label="Interviewing"
          value={stats.byStatus.interviewing}
          sub={`${stats.byStatus.offer} with an offer`}
        />
        <StatTile
          label="Response rate"
          value={`${stats.responseRate}%`}
          sub={`Of ${stats.submitted} submitted`}
        />
      </section>

      <section className="card dashboard__pipeline" aria-labelledby="pipeline-title">
        <div className="card__header">
          <h2 id="pipeline-title">Pipeline</h2>
          <Link to="/applications">View all</Link>
        </div>
        <PipelineBar byStatus={stats.byStatus} total={stats.total} />
      </section>

      <section className="card" aria-labelledby="followups-title">
        <div className="card__header">
          <h2 id="followups-title">Follow-ups this week</h2>
          <Link to="/applications?sort=followUp">See schedule</Link>
        </div>
        {stats.overdueFollowUps > 0 && (
          <Alert tone="warning">
            {stats.overdueFollowUps} follow-up{stats.overdueFollowUps === 1 ? ' is' : 's are'}{' '}
            overdue.
          </Alert>
        )}
        {stats.upcomingFollowUps.length === 0 ? (
          <p className="muted">Nothing due in the next 7 days.</p>
        ) : (
          <ul className="item-list">
            {stats.upcomingFollowUps.map((app) => (
              <li key={app.id}>
                <Link to={`/applications/${app.id}`} className="item-list__row">
                  <span className="item-list__main">
                    <strong>{app.company}</strong>
                    <span className="muted">{app.position}</span>
                  </span>
                  <span className="item-list__meta">
                    <span className="due">{describeDueDate(app.followUpAt)}</span>
                    <span className="muted small">{formatDate(app.followUpAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="recent-title">
        <div className="card__header">
          <h2 id="recent-title">Recently updated</h2>
        </div>
        <ul className="item-list">
          {stats.recent.map((app) => (
            <li key={app.id}>
              <Link to={`/applications/${app.id}`} className="item-list__row">
                <span className="item-list__main">
                  <strong>{app.company}</strong>
                  <span className="muted">{app.position}</span>
                </span>
                <span className="item-list__meta">
                  <StatusBadge status={app.status} />
                  <span className="muted small">{timeAgo(app.updatedAt)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
