export type TourStep = {
  id: string;
  /** The `data-tour` value of the element to point at. Steps without one are shown in the middle. */
  target?: string;
  title: string;
  body: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    title: "Welcome to Orbit Ledger",
    body: "A two-minute tour. Orbit Ledger turns your exchange and wallet exports into one clean ledger, flags what does not add up, and estimates your India crypto tax.",
  },
  {
    id: "import",
    target: "import",
    title: "1. Import your records",
    body: "Start here. Drop in CSV or JSON exports from your exchanges and wallets. Nothing is sent anywhere else.",
  },
  {
    id: "stepper",
    target: "stepper",
    title: "2. Import, Reconcile, Report",
    body: "These three steps are the whole workflow. The highlighted one is what needs your attention next.",
  },
  {
    id: "nav",
    target: "nav",
    title: "3. Find your way around",
    body: "Dashboard for holdings, Reconcile for mismatches to fix, Ledger for every entry, Tax for the estimate, Connections for exchanges.",
  },
  {
    id: "privacy",
    target: "privacy",
    title: "Hide your amounts",
    body: "Sharing your screen? This blurs every amount on every page. Click it again to show them.",
  },
  {
    id: "account",
    target: "account",
    title: "Your account",
    body: "Open your profile to add a picture, change your name or password, or sign out. The tour can be replayed from there.",
  },
  {
    id: "finish",
    title: "You are all set",
    body: "Start by importing a file, or load the sample data from the dashboard to look around first. Tax figures are an ESTIMATE, not tax advice.",
  },
];

export type Box = { top: number; left: number; width: number; height: number };

/**
 * Where to put the tour card: just under the highlighted element (or above it when there is no room),
 * kept inside the window. With no element it is centred.
 */
export function placeCard(
  target: Box | null,
  view: { width: number; height: number },
  card: { width: number; height: number },
  gap = 16,
  margin = 12,
): { top: number; left: number } {
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));
  if (!target) {
    return {
      top: clamp((view.height - card.height) / 2, margin, view.height - card.height - margin),
      left: clamp((view.width - card.width) / 2, margin, view.width - card.width - margin),
    };
  }
  const below = target.top + target.height + gap;
  const fitsBelow = below + card.height + margin <= view.height;
  const top = fitsBelow ? below : target.top - gap - card.height;
  const centre = target.left + target.width / 2 - card.width / 2;
  return {
    top: clamp(top, margin, view.height - card.height - margin),
    left: clamp(centre, margin, view.width - card.width - margin),
  };
}
