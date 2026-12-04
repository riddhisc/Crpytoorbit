export function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 2v14M2 9h14" />
    </svg>
  );
}

export function LogoMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="13" cy="13" r="4.5" />
      <ellipse cx="13" cy="13" rx="11" ry="5" transform="rotate(-25 13 13)" />
    </svg>
  );
}

export function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10Z" />
      <circle cx="10" cy="10" r="2.5" />
      {off ? <path d="M3 17 17 3" /> : null}
    </svg>
  );
}

export function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="9" cy="6" r="3" />
      <path d="M3 16c0-3 2.7-5 6-5s6 2 6 5" />
    </svg>
  );
}
