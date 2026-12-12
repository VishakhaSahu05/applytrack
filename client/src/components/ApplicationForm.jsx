import { useRef, useState } from 'react';
import { HttpError } from '../api/http.js';
import { NOTES_MAX_LENGTH, STATUSES, WORK_MODES } from '../constants/applications.js';
import { toFormValues, toPayload } from '../utils/applicationForm.js';
import { todayInputValue } from '../utils/dates.js';
import { validateApplication } from '../utils/validation.js';
import { Alert } from './Alert.jsx';
import { FormField } from './FormField.jsx';

const FIELD_ORDER = [
  'company',
  'position',
  'status',
  'location',
  'workMode',
  'jobUrl',
  'appliedAt',
  'followUpAt',
  'notes',
];

export function ApplicationForm({ initialValues, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(initialValues));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formRef = useRef(null);

  function update(field) {
    return (event) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [field]: value }));
      // Clear a field's error as soon as the user edits it.
      if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
    };
  }

  function focusFirstError(fieldErrors) {
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    formRef.current?.elements.namedItem(first)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(null);

    const clientErrors = validateApplication(values);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      focusFirstError(clientErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(toPayload(values));
    } catch (err) {
      const serverErrors = err instanceof HttpError ? err.fieldErrors : {};
      if (Object.keys(serverErrors).length) {
        setErrors(serverErrors);
        focusFirstError(serverErrors);
      } else {
        setSubmitError(err.message);
      }
      setIsSubmitting(false);
    }
  }

  return (
    <form ref={formRef} className="card form" onSubmit={handleSubmit} noValidate>
      {submitError && <Alert title="Could not save the application">{submitError}</Alert>}

      <div className="form__grid">
        <FormField label="Company" error={errors.company} required>
          <input
            name="company"
            className="input"
            value={values.company}
            onChange={update('company')}
            maxLength={100}
            autoComplete="organization"
          />
        </FormField>

        <FormField label="Position" error={errors.position} required>
          <input
            name="position"
            className="input"
            value={values.position}
            onChange={update('position')}
            maxLength={120}
          />
        </FormField>

        <FormField label="Status" error={errors.status}>
          <select
            name="status"
            className="select"
            value={values.status}
            onChange={update('status')}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Work mode" error={errors.workMode}>
          <select
            name="workMode"
            className="select"
            value={values.workMode}
            onChange={update('workMode')}
          >
            <option value="">Not specified</option>
            {WORK_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Location" error={errors.location}>
          <input
            name="location"
            className="input"
            value={values.location}
            onChange={update('location')}
            maxLength={100}
            placeholder="e.g. Bengaluru or Remote"
          />
        </FormField>

        <FormField label="Job posting URL" error={errors.jobUrl}>
          <input
            name="jobUrl"
            type="url"
            className="input"
            value={values.jobUrl}
            onChange={update('jobUrl')}
            placeholder="https://"
            inputMode="url"
          />
        </FormField>

        <FormField
          label="Applied on"
          error={errors.appliedAt}
          hint={
            values.status === 'applied' && !values.appliedAt
              ? 'Leave empty to use today.'
              : undefined
          }
        >
          <input
            name="appliedAt"
            type="date"
            className="input"
            value={values.appliedAt}
            onChange={update('appliedAt')}
            max={todayInputValue()}
          />
        </FormField>

        <FormField
          label="Follow up on"
          error={errors.followUpAt}
          hint="Shows up on the dashboard when it is due."
        >
          <input
            name="followUpAt"
            type="date"
            className="input"
            value={values.followUpAt}
            onChange={update('followUpAt')}
          />
        </FormField>
      </div>

      <FormField
        label="Notes"
        error={errors.notes}
        hint={`${values.notes.length} / ${NOTES_MAX_LENGTH} characters`}
      >
        <textarea
          name="notes"
          className="input textarea"
          rows={5}
          value={values.notes}
          onChange={update('notes')}
          placeholder="Contacts, interview prep, salary discussions…"
        />
      </FormField>

      <div className="form__actions">
        <button
          type="button"
          className="button button--secondary"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button type="submit" className="button" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
