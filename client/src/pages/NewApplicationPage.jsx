import { useNavigate } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { ApplicationForm } from '../components/ApplicationForm.jsx';
import { useToast } from '../hooks/useToast.js';

export function NewApplicationPage() {
  const navigate = useNavigate();
  const toast = useToast();

  async function handleSubmit(payload) {
    const created = await applicationsApi.create(payload);
    toast.success(`Added ${created.company}`);
    navigate(`/applications/${created.id}`, { replace: true });
  }

  return (
    <>
      <title>New application · ApplyTrack</title>
      <div className="page-header">
        <div>
          <h1>New application</h1>
          <p className="muted">Fields marked * are required. Everything else can be added later.</p>
        </div>
      </div>
      <ApplicationForm
        submitLabel="Save application"
        onSubmit={handleSubmit}
        onCancel={() => navigate(-1)}
      />
    </>
  );
}
