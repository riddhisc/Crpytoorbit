import type { ButtonHTMLAttributes } from "react";
import { Link, type LinkProps } from "react-router-dom";

export type ButtonVariant = "primary" | "ghost" | "danger";

/** The class string for a pill button. Use it on plain <a> download links so they match <Button>. */
export function btnClass(variant: ButtonVariant = "primary", extra = ""): string {
  return ["btn", variant === "primary" ? "" : variant, extra].filter(Boolean).join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={btnClass(variant, className)} {...props} />;
}

export function LinkButton({ variant = "primary", className = "", ...props }: LinkProps & { variant?: ButtonVariant }) {
  return <Link className={btnClass(variant, className)} {...props} />;
}

/** The black round "+" button on asset and connector cards. */
export function PlusButton({ label, onClick, icon }: { label: string; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button type="button" className="plus" aria-label={label} onClick={onClick}>
      {icon}
    </button>
  );
}
