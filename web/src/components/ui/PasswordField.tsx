import { useState } from "react";
import { EyeIcon } from "@/components/ui/icons";

/** A password input with a show/hide eye. The label is the visible field name. */
export function PasswordField({
  label = "Password",
  value,
  onChange,
  autoComplete,
  minLength,
  describedBy,
  name = "password",
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
  describedBy?: string;
  name?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <label className="field">
      <span>{label}</span>
      <span className="pw-wrap">
        <input
          type={shown ? "text" : "password"}
          name={name}
          autoComplete={autoComplete}
          required
          minLength={minLength}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="pw-toggle"
          aria-label={shown ? "Hide password" : "Show password"}
          title={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        >
          <EyeIcon off={shown} />
        </button>
      </span>
    </label>
  );
}
