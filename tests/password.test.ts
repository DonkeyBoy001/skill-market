import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "../src/lib/password";

test("密码哈希可校验，且每次加盐不同", async () => {
  const a = await hashPassword("correct horse");
  const b = await hashPassword("correct horse");
  assert.notEqual(a, b);
  assert.ok(await verifyPassword("correct horse", a));
  assert.ok(!(await verifyPassword("wrong horse", a)));
});

test("空哈希或格式不对时校验失败", async () => {
  assert.ok(!(await verifyPassword("x", null)));
  assert.ok(!(await verifyPassword("x", "bcrypt$abc")));
});
