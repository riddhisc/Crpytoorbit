import { api } from "@/api/client";
import { useUi } from "@/stores/ui";

/**
 * Load the bundled sample data. A failure (for example a sleeping free-tier server or a dropped
 * connection) becomes a toast instead of an unhandled promise rejection and a button that seems dead.
 * Resolves to true when the data loaded.
 */
export async function loadSampleData(): Promise<boolean> {
  try {
    await api.loadDemo();
    return true;
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message : "Could not load the sample data.";
    useUi.getState().pushToast(`${message} Please try again in a moment.`);
    return false;
  }
}
