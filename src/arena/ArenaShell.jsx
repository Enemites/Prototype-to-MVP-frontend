import { useState } from 'react';
import { useArena } from './useArena';
import { ArenaScreen } from './ArenaScreen';
import { ExperienceLayer } from '../overlays/ExperienceLayer';
import { ControlSlot } from '../overlays/ControlSlot';
import { FlowEditor } from '../flow-editor/FlowEditor';
import { AssessmentResults } from './AssessmentResults';

export const ArenaShell = ({ arena_instance_id }) => {
  const arena = useArena(arena_instance_id);
  const [editor, setEditor] = useState(null);
  const { arenaState, currentScreen, error, busy, connection } = arena;
  if (!arenaState)
    return (
      <div className="p-8">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => arena.refresh()}>Coba kembali</button>
          </>
        ) : (
          <p role="status">Memuat arena…</p>
        )}
      </div>
    );
  if (arenaState.status !== 'active')
    return (
      <div className="p-8 space-y-4">
        <h1>
          Arena {arenaState.status === 'completed' ? 'selesai' : 'berakhir'}
        </h1>
        <AssessmentResults arenaId={arena_instance_id} />
      </div>
    );
  return (
    <div className="arena-shell">
      <p className="px-6 text-sm" role="status">
        {connection === 'connected'
          ? 'Terhubung'
          : connection === 'reconnecting'
            ? 'Menghubungkan kembali…'
            : 'Menghubungkan…'}
      </p>
      {error && (
        <p className="px-6" role="alert">
          {error}
        </p>
      )}
      <ControlSlot
        screenId={currentScreen?.screen_id}
        measurementState={arenaState.measurement_state}
      />
      <ExperienceLayer
        events={arena.events}
        arenaState={arenaState}
        currentScreen={currentScreen}
        onRendered={arena.acknowledgeExperience}
      />
      {arena.lastResult?.status === 'applied' && (
        <section className="mx-auto max-w-5xl p-6" role="status">
          <h2>Akibat keputusan</h2>
          {Object.entries(arena.lastResult.state ?? {}).map(([key, value]) => (
            <p key={key}>
              {key}: {String(value)}
            </p>
          ))}
        </section>
      )}
      {arena.lastResult?.status === 'pending' && (
        <p className="px-6">Menunggu keputusan yang terkait.</p>
      )}
      <div hidden={!!editor}>
        <ArenaScreen
          key={currentScreen?.screen_id}
          screen={currentScreen}
          onSubmit={arena.submitScreen}
          busy={busy}
          onPresented={arena.presented}
          onComplete={arena.completeScreen}
          onOpenEditor={setEditor}
        />
      </div>
      {editor && (
        <FlowEditor
          key={editor.id}
          moduleId={editor.id}
          payload={editor.payload}
          onCancel={() => setEditor(null)}
          onSave={(value) => {
            editor.onSave(value);
            setEditor(null);
          }}
        />
      )}
    </div>
  );
};
