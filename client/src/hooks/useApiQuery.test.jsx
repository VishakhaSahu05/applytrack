import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useApiQuery } from './useApiQuery.js';

/** A promise we resolve by hand, to control response order. */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useApiQuery', () => {
  it('reports loading, then data', async () => {
    const request = deferred();
    const fetcher = () => request.promise;
    const { result } = renderHook(() => useApiQuery(fetcher));

    expect(result.current.isLoading).toBe(true);
    await act(async () => request.resolve({ total: 3 }));

    expect(result.current).toMatchObject({ isLoading: false, data: { total: 3 }, error: null });
  });

  it('exposes errors', async () => {
    const fetcher = () => Promise.reject(new Error('Boom'));
    const { result } = renderHook(() => useApiQuery(fetcher));

    await waitFor(() => expect(result.current.error?.message).toBe('Boom'));
    expect(result.current.isLoading).toBe(false);
  });

  it('ignores a slow response that was superseded by a newer request', async () => {
    const slow = deferred();
    const fast = deferred();
    const fetchPage1 = (signal) => {
      signal.addEventListener('abort', () =>
        slow.reject(new DOMException('Aborted', 'AbortError')),
      );
      return slow.promise;
    };
    const fetchPage2 = () => fast.promise;

    const { result, rerender } = renderHook(({ fetcher }) => useApiQuery(fetcher), {
      initialProps: { fetcher: fetchPage1 },
    });
    rerender({ fetcher: fetchPage2 });

    await act(async () => fast.resolve('page 2'));
    await act(async () => slow.resolve('page 1')); // arrives late: must be ignored

    expect(result.current.data).toBe('page 2');
    expect(result.current.isLoading).toBe(false);
  });

  it('refetches on reload() while keeping the previous data visible', async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return `result ${calls}`;
    };
    const { result } = renderHook(() => useApiQuery(fetcher));
    await waitFor(() => expect(result.current.data).toBe('result 1'));

    act(() => result.current.reload());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBe('result 1');

    await waitFor(() => expect(result.current.data).toBe('result 2'));
  });
});
