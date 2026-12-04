import { create } from "zustand";

export type Toast = { id: number; message: string; undo?: () => void };

const PRIVACY_KEY = "orbit-privacy";

function readPrivacy(): boolean {
  try {
    return window.sessionStorage.getItem(PRIVACY_KEY) === "1";
  } catch {
    return false;
  }
}

function writePrivacy(on: boolean): void {
  try {
    window.sessionStorage.setItem(PRIVACY_KEY, on ? "1" : "0");
  } catch {
    /* Storage can be blocked; the toggle still works for this page view. */
  }
}

type UiState = {
  /** When true, money and quantities are blurred everywhere. */
  privacy: boolean;
  togglePrivacy: () => void;
  palette: boolean;
  setPalette: (open: boolean) => void;
  importOpen: boolean;
  /** Optional line of context shown at the top of the import panel (for example the connector name). */
  importHint: string | null;
  openImport: (hint?: string) => void;
  closeImport: () => void;
  /** Selected financial year, such as "FY 2025-26". Null means "the latest one the server knows". */
  fy: string | null;
  setFy: (fy: string | null) => void;
  /** True while the first-time tour is on screen (it opens by itself for new accounts, or on request). */
  tourOpen: boolean;
  setTourOpen: (open: boolean) => void;
  toasts: Toast[];
  pushToast: (message: string, undo?: () => void) => void;
  dismissToast: (id: number) => void;
};

let nextToastId = 1;

export const useUi = create<UiState>((set, get) => ({
  privacy: readPrivacy(),
  togglePrivacy: () => {
    const next = !get().privacy;
    writePrivacy(next);
    set({ privacy: next });
  },
  palette: false,
  setPalette: (palette) => set({ palette }),
  importOpen: false,
  importHint: null,
  openImport: (hint) => set({ importOpen: true, importHint: hint ?? null }),
  closeImport: () => set({ importOpen: false, importHint: null }),
  fy: null,
  setFy: (fy) => set({ fy }),
  tourOpen: false,
  setTourOpen: (tourOpen) => set({ tourOpen }),
  toasts: [],
  pushToast: (message, undo) => {
    const id = nextToastId++;
    set({ toasts: [...get().toasts, { id, message, undo }] });
    window.setTimeout(() => get().dismissToast(id), 5000);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
}));
