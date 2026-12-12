import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { AuthProvider } from '../context/AuthProvider.jsx';
import { ToastProvider } from '../context/ToastProvider.jsx';

/** Builds a JSON Response like the API would return. */
export function jsonResponse(body, status = 200) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Stubs global fetch with a router: `routes` maps "METHOD /api/path" to a
 * handler returning a Response. Unmatched requests fail the test loudly.
 */
export function mockFetch(routes) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    const { pathname } = new URL(url, 'http://localhost');
    const key = `${options.method ?? 'GET'} ${pathname}`;
    const handler = routes[key];
    if (!handler) throw new Error(`Unexpected request: ${key}`);
    return handler(options);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Renders a page inside the real providers and a memory router. */
export function renderWithProviders(ui, { route = '/', path = '/', extraRoutes = [] } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path={path} element={ui} />
            {extraRoutes.map(({ path: p, element }) => (
              <Route key={p} path={p} element={element} />
            ))}
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}
