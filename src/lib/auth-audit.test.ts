import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shouldLogSuccessfulSignIn } from "./auth-audit";

describe("shouldLogSuccessfulSignIn", () => {
  it("logs a successful sign-in event", () => {
    assert.equal(shouldLogSuccessfulSignIn("SIGNED_IN"), true);
  });

  for (const event of ["INITIAL_SESSION", "SIGNED_OUT", "TOKEN_REFRESHED", "USER_UPDATED"] as const) {
    it(`does not log ${event} as a new sign-in`, () => {
      assert.equal(shouldLogSuccessfulSignIn(event), false);
    });
  }
});