import { useState, useEffect, useCallback, useRef } from 'react';
import { modularArena, arenaSocketUrl, arenaError } from '../api/modularArena';

export const useArena = (arenaId) => {
  const [arenaState, setArenaState] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState('connecting');
  const [events, setEvents] = useState([]);
  const epoch = useRef(0);
  const request = useRef(0);
  const socket = useRef(null);
  const submitting = useRef(false);
  const refresh = useCallback(
    async (signal) => {
      const version = ++request.current;
      try {
        const state = await modularArena.get(arenaId, signal);
        if (version === request.current && !signal?.aborted) {
          setArenaState(state);
          setError('');
        }
        return state;
      } catch (e) {
        if (!signal?.aborted && version === request.current)
          setError(arenaError(e));
      }
    },
    [arenaId]
  );
  useEffect(() => {
    const controller = new AbortController();
    const generation = ++epoch.current;
    let retry;
    let ws;
    let attempt = 0;
    setArenaState(null);
    setEvents([]);
    setError('');
    refresh(controller.signal);
    function connect() {
      if (controller.signal.aborted) return;
      setConnection('connecting');
      ws = new WebSocket(arenaSocketUrl());
      socket.current = ws;
      ws.onopen = () => {
        attempt = 0;
        ws.send(
          JSON.stringify({
            type: 'join_arena',
            arena_instance_id: arenaId,
            token: localStorage.getItem('auth_token'),
          })
        );
      };
      ws.onmessage = (message) => {
        if (epoch.current !== generation) return;
        let event;
        try {
          event = JSON.parse(message.data);
        } catch {
          return;
        }
        if (event.type === 'arena_joined') {
          setConnection('connected');
          refresh(controller.signal);
          return;
        }
        if (event.event === 'experience.triggered') {
          if (
            sessionStorage.getItem(`experience-rendered:${event.data.event_id}`)
          ) {
            ws.send(
              JSON.stringify({
                type: 'experience_rendered',
                event_id: event.data.event_id,
              })
            );
            return;
          }
          setEvents((previous) =>
            previous.some((e) => e.event_id === event.data.event_id)
              ? previous
              : [...previous, event.data]
          );
          return;
        }
        if (
          event.event?.startsWith('arena.') ||
          event.event?.startsWith('control.')
        )
          refresh(controller.signal);
        if (event.type === 'error') {
          setError(event.message);
          ws.close();
        }
      };
      ws.onclose = () => {
        if (controller.signal.aborted) return;
        setConnection('reconnecting');
        retry = setTimeout(connect, Math.min(1000 * 2 ** attempt++, 15000));
      };
      ws.onerror = () => ws.close();
    }
    connect();
    return () => {
      controller.abort();
      ++request.current;
      clearTimeout(retry);
      ws?.close();
      if (socket.current === ws) socket.current = null;
    };
  }, [arenaId, refresh]);
  const currentScreen =
    arenaState?.screen_history?.find((s) => !s.completed_at) ??
    arenaState?.screen_history?.at(-1) ??
    null;
  const [lastResult, setLastResult] = useState(null);
  const presented = useCallback(
    (screen) => {
      modularArena
        .present(arenaId, screen)
        .catch((e) => setError(arenaError(e)));
    },
    [arenaId]
  );
  const submitScreen = async (outputs) => {
    if (submitting.current || !currentScreen) return;
    submitting.current = true;
    setBusy(true);
    const generation = epoch.current;
    try {
      if (!outputs.length)
        throw new Error('Pilih atau isi keputusan sebelum konfirmasi.');
      for (const output of outputs) {
        const result = await modularArena.decide(arenaId, {
          request_id: output.request_id,
          screen_id: currentScreen.screen_id,
          module_instance_id: output.module_instance_id,
          action_data: output.value,
        });
        if (epoch.current === generation) setLastResult(result);
      }
      if (epoch.current === generation) {
        await refresh();
        setError('');
      }
    } catch (e) {
      if (epoch.current === generation) setError(arenaError(e));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const completeScreen = async () => {
    if (submitting.current || !currentScreen) return;
    submitting.current = true;
    setBusy(true);
    try {
      const state = await modularArena.submit(arenaId, currentScreen, []);
      setArenaState(state);
      setLastResult(null);
      setError('');
    } catch (e) {
      setError(arenaError(e));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };
  const acknowledgeExperience = (event) => {
    if (socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(
        JSON.stringify({
          type: 'experience_rendered',
          event_id: event.event_id,
        })
      );
  };
  return {
    arenaState,
    currentScreen,
    error,
    busy,
    connection,
    events,
    lastResult,
    presented,
    submitScreen,
    completeScreen,
    refresh,
    acknowledgeExperience,
  };
};
