import { useEffect, useRef, useCallback } from 'react';
import DOMPurify from 'dompurify';

interface ChordViewerProps {
  content: string;
  type: 'html' | 'text';
  autoScroll: boolean;
  speed: number;
}

export function ChordViewer({ content, type, autoScroll, speed }: ChordViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | undefined>(undefined);
  const lastRef = useRef(0);

  const tick = useCallback((_time: number) => {
    const el = containerRef.current;
    if (!el || !autoScroll) return;
    const now = performance.now();
    const dt = (now - lastRef.current) / 1000;
    lastRef.current = now;
    el.scrollTop += speed * dt * 60;
    rafRef.current = requestAnimationFrame(tick);
  }, [autoScroll, speed]);

  useEffect(() => {
    lastRef.current = performance.now();
    if (autoScroll) rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [autoScroll, tick]);

  if (!content) {
    return (
      <div className="chord-viewer empty">
        <p>Select a track to view chords.</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="chord-viewer">
      {type === 'html' ? (
        <div
          className="chord-content chord-html"
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(content, { ALLOWED_TAGS: ['p', 'br', 'span', 'pre', 'code', 'b', 'i'] }),
          }}
        />
      ) : (
        <pre className="chord-content chord-text">{content}</pre>
      )}
    </div>
  );
}
