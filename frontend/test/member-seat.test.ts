import assert from "node:assert/strict";
import test from "node:test";

import { resolveMemberLimit, resolveUsedSeats } from "../src/pages/console/manager/member-seat.ts";

test("Member management gives priority to license seat limit", () => {
  assert.equal(resolveMemberLimit(5, { seats: 12 }), 12);
  assert.equal(resolveMemberLimit(5, { seats: 12, limits: { max_members: 20 } }), 20);
});

test("Member management gives priority to using licenses and used seats.", () => {
  assert.equal(resolveUsedSeats(3, { used_seats: 8 }), 8);
});
