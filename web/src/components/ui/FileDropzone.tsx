import { useState } from "react";

/**
 * Drag-and-drop or click to choose CSV / JSON files. The real <input> is visually hidden but still
 * focusable, so the zone shows a focus ring when it is reached with the keyboard.
 */
export function FileDropzone({ onFiles, disabled = false }: { onFiles: (files: File[]) => void; disabled?: boolean }) {
  const [dragging, setDragging] = useState(false);
  return (
    <label
      className={`drop${dragging ? " dragging" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!disabled) onFiles(Array.from(event.dataTransfer.files));
      }}
    >
      Drag CSV or JSON files here or <span className="link">choose files</span>
      <input
        type="file"
        multiple
        disabled={disabled}
        accept=".csv,.json,.txt,text/csv,application/json"
        onChange={(event) => {
          const chosen = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (chosen.length) onFiles(chosen);
        }}
      />
    </label>
  );
}
