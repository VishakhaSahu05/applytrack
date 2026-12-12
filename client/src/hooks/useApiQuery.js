import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `fetcher(signal)` whenever the fetcher changes (wrap it in useCallback
 * with the inputs it depends on) and exposes `{ data, error, isLoading, reload }`.
 *
 * - Each response is tagged with the request it answers. `isLoading` is
 *   derived: the latest stored result does not belong to the current request.
 * - The previous `data` is kept while a new request is in flight, so tables
 *   do not flash empty between pages.
 * - Superseded requests are aborted, so a slow old response can never
 *   overwrite a newer one.
 */
export function useApiQuery(fetcher) {
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({
    fetcher: null,
    reloadCount: -1,
    data: undefined,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    fetcher(controller.signal).then(
      (data) => setResult({ fetcher, reloadCount, data, error: null }),
      (error) => {
        if (error.name === 'AbortError') return;
        setResult((prev) => ({ fetcher, reloadCount, data: prev.data, error }));
      },
    );

    return () => controller.abort();
  }, [fetcher, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const isLoading = result.fetcher !== fetcher || result.reloadCount !== reloadCount;

  return { data: result.data, error: isLoading ? null : result.error, isLoading, reload };
}
