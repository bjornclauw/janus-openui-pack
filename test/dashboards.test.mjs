import assert from "node:assert/strict";
import test from "node:test";
import { checkDashboards } from "../scripts/check-dashboards.mjs";

test("dashboard presets parse, render and cover several audiences", async () => {
  const { dashboards, errors } = await checkDashboards();
  assert.deepEqual(errors, []);
  assert.ok(dashboards.length >= 4, `expected at least four dashboards, found ${dashboards.length}`);

  const ids = dashboards.map(dashboard => dashboard.id);
  assert.equal(new Set(ids).size, ids.length, "dashboard ids are unique");
  for (const dashboard of dashboards) {
    assert.ok(dashboard.program.trim().startsWith("root ="), `${dashboard.id} has no root program`);
    assert.ok(dashboard.description.length > 10, `${dashboard.id} needs a description`);
  }
});
