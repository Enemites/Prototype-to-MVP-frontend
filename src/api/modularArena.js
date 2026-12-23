import { http } from './apiClient';

export const modularArena = {
  get: async (id, signal) =>
    (await http.get(`/modular-arena/${encodeURIComponent(id)}`, { signal }))
      .data,
  generate: async (input) =>
    (await http.post('/v1/problem-generator/generate', input)).data,
  present: async (id, screen) =>
    (
      await http.post(`/modular-arena/${encodeURIComponent(id)}/present`, {
        screen_id: screen.screen_id,
        module_instance_ids: screen.modules.map((m) => m.module_instance_id),
      })
    ).data,
  decide: async (id, command) =>
    (
      await http.post(
        `/modular-arena/${encodeURIComponent(id)}/decision`,
        command
      )
    ).data,
  submit: async (id, screen, outputs) =>
    (
      await http.post(`/modular-arena/${encodeURIComponent(id)}/screen`, {
        screen_number: screen.screen_number,
        screen_id: screen.screen_id,
        module_outputs: outputs,
      })
    ).data,
  results: async (id) =>
    (await http.get(`/assessments/${encodeURIComponent(id)}`)).data,
};

export function arenaSocketUrl() {
  const url = new URL(http.defaults.baseURL, window.location.origin);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/ws/arena';
  url.search = '';
  url.hash = '';
  return url.toString();
}

export function arenaError(error) {
  const code = error.response?.data?.error;
  if (code === 'DOMAIN_POLICY_REQUIRED')
    return 'Arena untuk domain ini belum tersedia. Silakan pilih domain lain atau coba kembali nanti.';
  if (
    ['ENGINE_NOT_CONFIGURED', 'NO_TRANSITION_RULE', 'STATE_ENGINE_DEFERRED'].includes(code)
  )
    return 'Konfirmasi belum tersedia. Pilihan Anda belum diterapkan.';
  if (code === 'SCREEN_PROGRESSION_UNAVAILABLE')
    return 'Kelanjutan layar dan akhir arena belum tersedia. Layar ini belum diselesaikan.';
  return (
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    (error.response?.status === 404 && 'Datanya belum tersedia di server.') ||
    (error.response?.status >= 500 && 'Server sedang bermasalah. Coba lagi sebentar lagi.') ||
    (typeof code === 'string' && /\s/.test(code) ? code : null) ||
    (error.response || !error.message || /network|timeout|status code/i.test(error.message) ? null : error.message) ||
    'Belum terhubung ke server. Periksa koneksi, lalu coba lagi.'
  );
}
