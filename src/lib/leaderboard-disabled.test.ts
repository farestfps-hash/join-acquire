import { test } from "node:test";
import assert from "node:assert/strict";
import { Route } from "../routes/leaderboard";

test("disabled leaderboard stays on its own page without fetching user records", () => {
  assert.equal(Route.options.beforeLoad, undefined);
  assert.equal(Route.options.loader, undefined);
  assert.ok(Route.options.component);
});
