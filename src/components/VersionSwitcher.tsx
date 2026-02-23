import type { TabResult } from '../api/backend';

interface VersionSwitcherProps {
  tabs: TabResult[];
  selectedTabId: string | null;
  onSelect: (tabId: string) => void;
  disabled?: boolean;
}

export function VersionSwitcher({
  tabs,
  selectedTabId,
  onSelect,
  disabled,
}: VersionSwitcherProps) {
  if (tabs.length <= 1) return null;
  return (
    <div className="version-switcher">
      <label htmlFor="version-select">Version:</label>
      <select
        id="version-select"
        value={selectedTabId ?? tabs[0]?.id ?? ''}
        onChange={(e) => onSelect(e.target.value)}
        disabled={disabled}
      >
        {tabs.map((tab) => (
          <option key={tab.id} value={tab.id}>
            {tab.title} (★ {tab.rating.toFixed(1)})
          </option>
        ))}
      </select>
    </div>
  );
}
