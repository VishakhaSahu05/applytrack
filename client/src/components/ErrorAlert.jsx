import { Alert } from './Alert.jsx';

/** Error alert for a failed load, with a button to try again. */
export function ErrorAlert({ title, error, onRetry }) {
  return (
    <Alert
      title={title}
      action={
        <button type="button" className="button button--secondary button--small" onClick={onRetry}>
          Retry
        </button>
      }
    >
      {error.message}
    </Alert>
  );
}
