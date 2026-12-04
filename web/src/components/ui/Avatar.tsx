import type { SessionUser } from "@/api/client";
import { UserIcon } from "@/components/ui/icons";

/** The person's picture, or the first letter of their name or email, or a generic icon. */
export function Avatar({ user }: { user?: Pick<SessionUser, "email" | "display_name" | "avatar_url"> }) {
  if (user?.avatar_url) return <img className="avatar-img" src={user.avatar_url} alt="" />;
  const letter = (user?.display_name || user?.email || "").trim().charAt(0).toUpperCase();
  return <>{letter || <UserIcon />}</>;
}
