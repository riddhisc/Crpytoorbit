/** A small full-page message on the shell background, for loading and server-unreachable states. */
export function Boot({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div className="shell shell-narrow">
      <p role="status">{message}</p>
      {children}
    </div>
  );
}
