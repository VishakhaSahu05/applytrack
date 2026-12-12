import { Link } from 'react-router';

export function NotFoundPage({ message = 'The page you are looking for does not exist.' }) {
  return (
    <div className="not-found">
      <title>Not found · ApplyTrack</title>
      <p className="not-found__code">404</p>
      <h1>Not found</h1>
      <p className="muted">{message}</p>
      <Link to="/" className="button">
        Back to dashboard
      </Link>
    </div>
  );
}
