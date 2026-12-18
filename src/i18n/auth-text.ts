import type { Dictionary } from "./get-dictionary";
import type { AuthText } from "@/components/forms/auth-forms";

export function authText(dict: Dictionary): AuthText {
  return { common: dict.common, auth: dict.auth };
}
