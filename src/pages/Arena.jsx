import { useState } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { modularArena, arenaError } from '../api/modularArena';
import { ArenaShell } from '../arena/ArenaShell';

export default function Arena() {
  const [search, setSearch] = useSearchParams();
  const id = search.get('id');
  const [domain, setDomain] = useState('operations');
  const [level, setLevel] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!apiClient.auth.isAuthenticated())
    return <Navigate to="/login?redirect=/arena" replace />;
  if (id) return <ArenaShell key={id} arena_instance_id={id} />;
  async function generate(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await modularArena.generate({
        domain_tag: domain,
        complexity_level: level,
        environment_tag: 'casual',
      });
      setSearch({ id: result.arena_instance_id });
    } catch (e) {
      setError(arenaError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Arena</h1>
      <p>Pilih konteks keputusan yang ingin Anda eksplorasi.</p>
      <form onSubmit={generate} className="space-y-5">
        <label className="grid gap-2">
          Domain
          <select
            className="rounded-lg border p-3 bg-[var(--paper-2)]"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          >
            {[
              'operations',
              'strategy',
              'startup',
              'energy',
              'crisis_response',
              'finance',
              'general',
            ].map((d) => (
              <option key={d} value={d}>
                {d.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-2">
          Level
          <input
            className="rounded-lg border p-3 bg-[var(--paper-2)]"
            type="number"
            min={1}
            max={10}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          />
        </label>
        <button
          className="rounded-lg bg-[var(--acid-lime)] text-black px-5 py-3 disabled:opacity-50"
          disabled={busy}
        >
          {busy ? 'Menyiapkan arena…' : 'Mulai arena'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
