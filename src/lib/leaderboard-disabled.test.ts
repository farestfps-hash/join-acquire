import { test } from "node:test";
import assert from "node:assert/strict";
import { isRedirect } from "@tanstack/react-router";
import { Route } from "../routes/leaderboard";

test("disabled leaderboard permanently redirects to portfolio", () => {
  const beforeLoad = Route.options.beforeLoad;
  assert.ok(beforeLoad);
  assert.throws(() => beforeLoad({} as NonNullable<Parameters<typeof beforeLoad>[0]>), (error: unknown) => {
    assert.ok(isRedirect(error));
    assert.equal(error.options.to, "/portfolio");
    assert.equal(error.options.replace, true);
    assert.equal(error.status, 301);
    return true;
  });
});
