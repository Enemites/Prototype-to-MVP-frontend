import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchArenaState, submitArenaStep, updateArenaStatus } from '../api/arenaApi.js';
import { applyLocalSubmission, createLocalArenaState } from './demoArena.js';

function getCurrentStep(arenaState) {
  if (!arenaState?.step_history?.length) return null;

  const incomplete = arenaState.step_history.find((step) => !step.completed_at);
  return incomplete || arenaState.step_history.at(-1) || null;
}

export function useArena(arenaInstanceId, { mode = 'remote' } = {}) {
  const [arenaState, setArenaState] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(mode !== 'local');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadArena = useCallback(async () => {
    setError('');

    if (mode === 'local') {
      setArenaState(createLocalArenaState());
      setIsLoading(false);
      return;
    }

    if (!arenaInstanceId) {
      setArenaState(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const state = await fetchArenaState(arenaInstanceId);
      setArenaState(state);
    } catch (requestError) {
      setError(requestError.message || 'Failed to load arena');
      setArenaState(null);
    } finally {
      setIsLoading(false);
    }
  }, [arenaInstanceId, mode]);

  useEffect(() => {
    loadArena();
  }, [loadArena]);

  const currentStep = useMemo(() => getCurrentStep(arenaState), [arenaState]);

  const submitStep = useCallback(
    async (moduleOutputs) => {
      if (!arenaState || !currentStep) return null;
      setError('');
      setIsSubmitting(true);

      try {
        if (mode === 'local') {
          const updated = applyLocalSubmission(arenaState, moduleOutputs);
          setArenaState(updated);
          return updated;
        }

        const updated = await submitArenaStep(
          arenaState.arena_instance_id,
          currentStep.step_number,
          moduleOutputs
        );
        setArenaState(updated);
        return updated;
      } catch (requestError) {
        setError(requestError.message || 'Failed to submit step');
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [arenaState, currentStep, mode]
  );

  const setStatus = useCallback(
    async (status) => {
      if (!arenaState || mode === 'local') return null;
      setError('');

      try {
        const updated = await updateArenaStatus(arenaState.arena_instance_id, status);
        setArenaState(updated);
        return updated;
      } catch (requestError) {
        setError(requestError.message || 'Failed to update arena status');
        return null;
      }
    },
    [arenaState, mode]
  );

  return {
    arenaState,
    currentStep,
    error,
    isLoading,
    isSubmitting,
    reload: loadArena,
    submitStep,
    setStatus,
  };
}
