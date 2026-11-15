// PLATFORM · a scene on a stage screen: the big, contextual people (Scene)
// framed like a still from the situation, arriving with a small spring.
// The small profiles (Person) stay where they are; this one is for attention,
// so it carries no text beyond an optional one-line caption.

import { motion } from 'framer-motion';
import { Scene } from '../people/Scene';

export function SceneCard({ scene, height = 200, className = '', delay = 0, caption, label }) {
  if (!scene?.cast?.length) return null;
  return (
    <motion.figure
      className={`relative m-0 rounded-[14px] overflow-hidden border ${className}`}
      style={{ borderColor: 'var(--xp-line)', background: '#141210' }}
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: 'spring', stiffness: 120, damping: 18 }}
    >
      <Scene setting={scene.setting} cast={scene.cast} height={height} label={label} />
      {caption && (
        <figcaption className="absolute left-3 bottom-2.5 xp-mono text-[10.5px] tracking-[0.04em] rounded-full px-2.5 py-1" style={{ background: 'rgba(13,13,12,0.72)', color: 'var(--xp-ink-2)' }}>
          {caption}
        </figcaption>
      )}
    </motion.figure>
  );
}
