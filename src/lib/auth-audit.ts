import type { AuthChangeEvent } from "@supabase/supabase-js";

export function shouldLogSuccessfulSignIn(event: AuthChangeEvent): boolean {
  return event === "SIGNED_IN";
}