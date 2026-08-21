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

async function postScreenOutput(arenaInstanceId, screenNumber, moduleOutputs) {
  const res = await axios.post(`${API_BASE}/${arenaInstanceId}/screen`, {
    screen_number: screenNumber,
    module_outputs: moduleOutputs,
  });
  return res.data;
}

export const useArena = (arena_instance_id) => {
  const [arenaState, setArenaState] = useState(null);
  const [currentScreen, setCurrentScreen] = useState(null);

  useEffect(() => {
    fetchArenaState(arena_instance_id).then((state) => {
      setArenaState(state);
      setCurrentScreen(state.screen_history.at(-1) ?? null);
    });
  }, [arena_instance_id]);

  const submitScreen = async (module_outputs) => {
    await postScreenOutput(arena_instance_id, currentScreen.screen_number, module_outputs);
    const updated = await fetchArenaState(arena_instance_id);
    setArenaState(updated);
    setCurrentScreen(updated.screen_history.at(-1) ?? null);
  };

  return { arenaState, currentScreen, submitScreen };
};
