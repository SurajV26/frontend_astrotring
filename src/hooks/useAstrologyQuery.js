import { useCallback, useEffect, useState } from "react";
import { astrologyError, fetchAstrology } from "@/lib/personalAstrology";

export default function useAstrologyQuery(path) {
  const [version, setVersion] = useState(0);
  const [response, setResponse] = useState(null);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const key = `${path}:${version}`;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();

    fetchAstrology(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResponse({ key, path, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResponse((current) => ({ key, path, data: current?.path === path ? current.data : null, error: astrologyError(error) }));
        }
      });

    return () => controller.abort();
  }, [path, key]);

  return {
    data: response && response.path === path ? response.data : null,
    error: response?.key === key ? response.error : null,
    loading: Boolean(path && response?.key !== key),
    refresh,
  };
}
