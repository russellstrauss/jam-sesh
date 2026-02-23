interface AutoScrollControlsProps {
  enabled: boolean;
  speed: number;
  onToggle: (enabled: boolean) => void;
  onSpeedChange: (speed: number) => void;
}

export function AutoScrollControls({
  enabled,
  speed,
  onToggle,
  onSpeedChange,
}: AutoScrollControlsProps) {
  return (
    <div className="auto-scroll-controls">
      <label>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
        />
        Auto-scroll
      </label>
      <label className="speed-label">
        Speed:
        <input
          type="range"
          min={20}
          max={120}
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
        />
        <span>{speed}</span>
      </label>
    </div>
  );
}
