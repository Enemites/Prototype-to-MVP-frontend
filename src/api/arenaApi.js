const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function getApiRoot() {
  if (!rawBaseUrl) return '/api';
  return rawBaseUrl.endsWith('/api') ? rawBaseUrl : `${rawBaseUrl}/api`;
}

const ARENA_BASE_URL = `${getApiRoot()}/modular-arena`;

export class ArenaApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ArenaApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(`${ARENA_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      throw new ArenaApiError(
        data?.error || `Arena request failed with ${response.status}`,
        response.status,
        data
      );
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ArenaApiError('Arena request timed out', 0, null);
    }
    if (error instanceof ArenaApiError) throw error;
    throw new ArenaApiError(error.message || 'Arena request failed', 0, null);
  } finally {
    window.clearTimeout(timeout);
  }
}

export function startArena({ arenaDefId, userId }) {
  return request('/start', {
    method: 'POST',
    body: JSON.stringify({
      arena_def_id: arenaDefId,
      user_id: userId,
    }),
  });
}

export function fetchArenaState(arenaInstanceId) {
  return request(`/${arenaInstanceId}`);
}

export function submitArenaStep(arenaInstanceId, stepNumber, moduleOutputs) {
  return request(`/${arenaInstanceId}/step`, {
    method: 'POST',
    body: JSON.stringify({
      step_number: stepNumber,
      module_outputs: moduleOutputs,
    }),
  });
}

export function updateArenaStatus(arenaInstanceId, status) {
  return request(`/${arenaInstanceId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function fetchArenaSteps(arenaInstanceId) {
  return request(`/${arenaInstanceId}/steps`);
}

export { ARENA_BASE_URL };
