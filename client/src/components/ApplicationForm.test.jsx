import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../api/http.js';
import { ApplicationForm } from './ApplicationForm.jsx';

function setup(props = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onCancel = vi.fn();
  render(
    <ApplicationForm
      submitLabel="Save application"
      onSubmit={onSubmit}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onSubmit, onCancel, user: userEvent.setup() };
}

describe('<ApplicationForm>', () => {
  it('shows inline errors and does not submit when required fields are empty', async () => {
    const { onSubmit, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Save application' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Position is required')).toBeInTheDocument();
    // The first invalid field receives focus and is marked invalid for screen readers.
    expect(screen.getByLabelText(/Company/)).toHaveFocus();
    expect(screen.getByLabelText(/Company/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('rejects a non-http job URL', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/Company/), 'Acme');
    await user.type(screen.getByLabelText(/Position/), 'Engineer');
    await user.type(screen.getByLabelText(/Job posting URL/), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: 'Save application' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid http(s) URL')).toBeInTheDocument();
  });

  it('submits a clean payload with trimmed values and nulls for empty fields', async () => {
    const { onSubmit, user } = setup();

    await user.type(screen.getByLabelText(/Company/), '  Acme  ');
    await user.type(screen.getByLabelText(/Position/), 'Engineer');
    await user.selectOptions(screen.getByLabelText('Status'), 'applied');
    await user.click(screen.getByRole('button', { name: 'Save application' }));

    expect(onSubmit).toHaveBeenCalledWith({
      company: 'Acme',
      position: 'Engineer',
      status: 'applied',
      location: '',
      workMode: null,
      jobUrl: null,
      appliedAt: null,
      followUpAt: null,
      notes: '',
    });
  });

  it('shows server-side field errors next to the matching input', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new HttpError('Some fields are invalid', {
        status: 400,
        details: [{ field: 'position', message: 'Position is too similar to another' }],
      }),
    );
    const { user } = setup({ onSubmit });

    await user.type(screen.getByLabelText(/Company/), 'Acme');
    await user.type(screen.getByLabelText(/Position/), 'Engineer');
    await user.click(screen.getByRole('button', { name: 'Save application' }));

    expect(await screen.findByText('Position is too similar to another')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save application' })).toBeEnabled();
  });

  it('shows a general error when the request fails without field details', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new HttpError('Cannot reach the server.'));
    const { user } = setup({ onSubmit });

    await user.type(screen.getByLabelText(/Company/), 'Acme');
    await user.type(screen.getByLabelText(/Position/), 'Engineer');
    await user.click(screen.getByRole('button', { name: 'Save application' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
  });

  it('pre-fills values when editing', () => {
    setup({
      initialValues: {
        company: 'Globex',
        position: 'Backend Dev',
        status: 'interviewing',
        followUpAt: '2027-01-05T00:00:00.000Z',
      },
    });

    expect(screen.getByLabelText(/Company/)).toHaveValue('Globex');
    expect(screen.getByLabelText('Status')).toHaveValue('interviewing');
    expect(screen.getByLabelText('Follow up on')).toHaveValue('2027-01-05');
  });
});
