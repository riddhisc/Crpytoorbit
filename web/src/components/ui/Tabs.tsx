import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export type TabItem = { id: string; label: string };

/**
 * A tab strip with roving tabindex. Arrow keys, Home and End move focus; Enter or Space picks the tab
 * (activation is manual because picking a tab navigates to another screen).
 */
export function Tabs({
  items,
  value,
  onSelect,
  label,
}: {
  items: TabItem[];
  value: string | null;
  onSelect: (id: string) => void;
  label: string;
}) {
  const selectedIndex = items.findIndex((item) => item.id === value);
  const [focusIndex, setFocusIndex] = useState(Math.max(selectedIndex, 0));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (selectedIndex >= 0) setFocusIndex(selectedIndex);
  }, [selectedIndex]);

  function move(next: number) {
    const index = (next + items.length) % items.length;
    setFocusIndex(index);
    refs.current[index]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      move(0);
    } else if (event.key === "End") {
      event.preventDefault();
      move(items.length - 1);
    }
  }

  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((item, index) => (
        <button
          key={item.id}
          ref={(node) => {
            refs.current[index] = node;
          }}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          tabIndex={index === focusIndex ? 0 : -1}
          onClick={() => onSelect(item.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
