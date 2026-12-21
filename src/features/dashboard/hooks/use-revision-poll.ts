'use client';

import * as React from 'react';
import { projectsApi } from '@/shared/api/endpoints/projects';

const REVISION_POLL_BASE_MS = 10_000;
const REVISION_POLL_MAX_MS = 30_000;
const REVISION_POLL_BACKOFF = 1.5;

export function useRevisionPoll({
  enabled,
  selectedProjectIdParam,
  authHeaders,
  onChanged,
}: {
  enabled: boolean;
  selectedProjectIdParam: string;
  authHeaders: Record<string, string>;
  onChanged: () => Promise<void>;
}) {
  const lastRevisionRef = React.useRef<string | null>(null);
  const probeInFlightRef = React.useRef(false);
  const pollDelayRef = React.useRef(REVISION_POLL_BASE_MS);

  React.useEffect(() => {
    lastRevisionRef.current = null;
    pollDelayRef.current = REVISION_POLL_BASE_MS;
  }, [selectedProjectIdParam]);

  const checkRevision = React.useCallback(async () => {
    if (!enabled || probeInFlightRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;

    probeInFlightRef.current = true;
    try {
      const data = await projectsApi.getRevision(selectedProjectIdParam || undefined, {
        headers: authHeaders,
      });

      if (lastRevisionRef.current !== null && data.revision !== lastRevisionRef.current) {
        await onChanged();
      }
      pollDelayRef.current =
        data.revision !== lastRevisionRef.current
          ? REVISION_POLL_BASE_MS
          : Math.min(pollDelayRef.current * REVISION_POLL_BACKOFF, REVISION_POLL_MAX_MS);
      lastRevisionRef.current = data.revision;
    } catch {
      // ignore transient network polling errors
    } finally {
      probeInFlightRef.current = false;
    }
  }, [enabled, selectedProjectIdParam, authHeaders, onChanged]);

  React.useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNext = () => {
      timer = setTimeout(async () => {
        await checkRevision();
        scheduleNext();
      }, pollDelayRef.current);
    };
    scheduleNext();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        pollDelayRef.current = REVISION_POLL_BASE_MS;
        if (timer) clearTimeout(timer);
        scheduleNext();
        void checkRevision();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, checkRevision]);
}
