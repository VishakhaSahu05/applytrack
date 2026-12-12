import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { HttpError } from '../api/http.js';
import { Alert } from '../components/Alert.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { validateRegistration } from '../utils/validation.js';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const update = (field) => (event) => setValues((v) => ({ ...v, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);
    const validationErrors = validateRegistration(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length) return;

    setIsSubmitting(true);
    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`Welcome, ${user.name}! Add your first application to get started.`);
      navigate('/', { replace: true });
    } catch (err) {
      const fieldErrors = err instanceof HttpError ? err.fieldErrors : {};
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      else setSubmitError(err.message);
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <title>Create account · ApplyTrack</title>
      <form className="card auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-card__header">
          <img src="/favicon.svg" alt="" width="40" height="40" />
          <h1>Create your account</h1>
          <p className="muted">Track applications, follow-ups and interviews in one place.</p>
        </div>

        {submitError && <Alert>{submitError}</Alert>}

        <FormField label="Name" error={errors.name}>
          <input
            name="name"
            className="input"
            value={values.name}
            onChange={update('name')}
            autoComplete="name"
            autoFocus
          />
        </FormField>
        <FormField label="Email" error={errors.email}>
          <input
            name="email"
            type="email"
            className="input"
            value={values.email}
            onChange={update('email')}
            autoComplete="email"
          />
        </FormField>
        <FormField
          label="Password"
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          <input
            name="password"
            type="password"
            className="input"
            value={values.password}
            onChange={update('password')}
            autoComplete="new-password"
          />
        </FormField>
        <FormField label="Confirm password" error={errors.confirmPassword}>
          <input
            name="confirmPassword"
            type="password"
            className="input"
            value={values.confirmPassword}
            onChange={update('confirmPassword')}
            autoComplete="new-password"
          />
        </FormField>

        <button type="submit" className="button button--block" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="auth-card__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </main>
  );
}
