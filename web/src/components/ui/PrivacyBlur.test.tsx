import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PrivacyBlur, PrivacyToggle } from "./PrivacyBlur";
import { useUi } from "@/stores/ui";

describe("privacy", () => {
  beforeEach(() => useUi.setState({ privacy: false }));
  it("toggles data-blur and aria-pressed", async () => {
    render(<><PrivacyToggle /><PrivacyBlur>₹1,000</PrivacyBlur></>);
    const amount = screen.getByText("₹1,000");
    expect(amount).toHaveAttribute("data-blur", "false");
    const button = screen.getByRole("button", { name: "Hide amounts" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    expect(amount).toHaveAttribute("data-blur", "true");
    expect(screen.getByRole("button", { name: "Show amounts" })).toHaveAttribute("aria-pressed", "true");
  });
});
