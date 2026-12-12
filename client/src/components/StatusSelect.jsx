import { STATUSES } from '../constants/applications.js';

export function StatusSelect({ value, onChange, disabled = false, label = 'Status' }) {
  return (
    <select
      className="select select--compact"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      aria-label={label}
    >
      {STATUSES.map((status) => (
        <option key={status.value} value={status.value}>
          {status.label}
        </option>
      ))}
    </select>
  );
}
