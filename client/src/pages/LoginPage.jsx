import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Alert } from '../components/Alert.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { postLoginPath } from '../utils/redirect.js';
import { validateLogin } from '../utils/validation.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateLogin(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setIsSubmitting(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      // Return to the page that required login, if there was one.
      navigate(postLoginPath(location), { replace: true });
    } catch (err) {
      setSubmitError(err.message);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <title>Log in · ApplyTrack</title>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-card__header">
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <h1>Welcome back</h1>
          <p className="muted">Log in to keep your job search on track.</p>
        </div>

        {submitError && <Alert>{submitError}</Alert>}

        <FormField label="Email" error={errors.email}>
          <input
            name="email"
            type="email"
            className="input"
            value={values.email}
            onChange={update('email')}
            autoComplete="email"
            autoFocus
          />
        </FormField>
        <FormField label="Password" error={errors.password}>
          <input
            name="password"
            type="password"
            className="input"
            value={values.password}
            onChange={update('password')}
            autoComplete="current-password"
          />
        </FormField>

        <button type="submit" className="button button--block" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="auth-card__footer">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </main>
  );
}
