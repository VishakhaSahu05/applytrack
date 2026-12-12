import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { Alert } from '../components/Alert.jsx';
import { ApplicationForm } from '../components/ApplicationForm.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { useApiQuery } from '../hooks/useApiQuery.js';
import { useToast } from '../hooks/useToast.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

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
  if (!application || isLoading) return <Spinner label="Loading application…" />;

  async function handleSubmit(payload) {
    await applicationsApi.update(id, payload);
    toast.success('Changes saved');
    navigate(`/applications/${id}`, { replace: true });
  }

  return (
    <>
      <title>{`Edit ${application.company} · ApplyTrack`}</title>
      <div className="page-header">
        <div>
          <h1>Edit application</h1>
          <p className="muted">
            {application.company} – {application.position}
          </p>
        </div>
      </div>
      {/* key: a different application resets the form's internal state */}
      <ApplicationForm
        key={application.id}
        initialValues={application}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/applications/${id}`)}
      />
    </>
  );
}
