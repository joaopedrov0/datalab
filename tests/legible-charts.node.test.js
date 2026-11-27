import test from "node:test";
import assert from "node:assert/strict";

import { requiredWidth, keepChartsLegible } from "../src/modules/chapter/shell/legibleCharts.js";

test("alarga o gráfico só quando o texto ficaria ilegível", () => {
  // viewBox 760 com texto 13: em 320 px o texto teria 5,5 px.
  assert.equal(requiredWidth({ viewBoxWidth: 760, smallestFont: 13, availableWidth: 320 }), 527);
  assert.equal(requiredWidth({ viewBoxWidth: 760, smallestFont: 13, availableWidth: 700 }), 0);
  assert.equal(requiredWidth({ viewBoxWidth: 0, smallestFont: 13, availableWidth: 320 }), 0);
});

test("não faz nada sem um navegador", () => {
  assert.equal(keepChartsLegible({}), null);
});
