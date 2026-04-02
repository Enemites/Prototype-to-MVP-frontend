/**
 * useArena — Arena State Hook
 */

import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = '/api/modular-arena';

async function fetchArenaState(arenaInstanceId) {
  const res = await axios.get(`${API_BASE}/${arenaInstanceId}`);
  return res.data;
}

async function postStepOutput(arenaInstanceId, stepNumber, moduleOutputs) {
  const res = await axios.post(`${API_BASE}/${arenaInstanceId}/step`, {
    step_number: stepNumber,
    module_outputs: moduleOutputs,
  });
  return res.data;
}

export const useArena = (arena_instance_id) => {
  const [arenaState, setArenaState] = useState(null);
  const [currentStep, setCurrentStep] = useState(null);

  useEffect(() => {
    fetchArenaState(arena_instance_id).then((state) => {
      setArenaState(state);
      setCurrentStep(state.step_history.at(-1) ?? null);
    });
  }, [arena_instance_id]);

  const submitStep = async (module_outputs) => {
    await postStepOutput(arena_instance_id, currentStep.step_number, module_outputs);
    const updated = await fetchArenaState(arena_instance_id);
    setArenaState(updated);
    setCurrentStep(updated.step_history.at(-1) ?? null);
  };

  return { arenaState, currentStep, submitStep };
};
