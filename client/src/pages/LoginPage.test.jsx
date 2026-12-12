import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { jsonResponse, mockFetch, renderWithProviders } from '../test/utils.jsx';
import { LoginPage } from './LoginPage.jsx';

const notLoggedIn = () =>
  jsonResponse({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, 401);

describe('<LoginPage>', () => {
  it('logs in and navigates to the dashboard', async () => {
    const fetchMock = mockFetch({
      'GET /api/auth/me': notLoggedIn,
      'POST /api/auth/login': () =>
        jsonResponse({ user: { id: '1', name: 'Asha', email: 'asha@example.com' } }),
    });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, {
      route: '/login',
      path: '/login',
      extraRoutes: [{ path: '/', element: <p>Dashboard page</p> }],
    });

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    const [, loginOptions] = fetchMock.mock.calls.find(([url]) => url.endsWith('/auth/login'));
    expect(JSON.parse(loginOptions.body)).toEqual({
      email: 'asha@example.com',
      password: 'Password123',
    });
  });

  it('shows the server message when credentials are wrong', async () => {
    mockFetch({
      'GET /api/auth/me': notLoggedIn,
      'POST /api/auth/login': () =>
        jsonResponse(
          { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
          401,
        ),
    });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('validates before calling the API', async () => {
    const fetchMock = mockFetch({ 'GET /api/auth/me': notLoggedIn });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/auth/login'))).toBe(false);
  });

  it('explains when the server cannot be reached', async () => {
    mockFetch({
      'GET /api/auth/me': notLoggedIn,
      'POST /api/auth/login': () => Promise.reject(new TypeError('Failed to fetch')),
    });
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Cannot reach the server/);
  });
});
