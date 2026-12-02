import { describe, it, expect } from "vitest";
import { deploymentAddress, scanStart } from "../../lib/deployments";
describe("safe deployment configuration", () => {
  it("keeps missing, placeholder and zero addresses unconfigured", () => {
    for (const value of [
      undefined,
      "",
      "0xYOUR_ADDRESS",
      "0x0000000000000000000000000000000000000000",
    ])
      expect(deploymentAddress(value)).toBeUndefined();
  });
  it("accepts a valid deployment address", () =>
    expect(
      deploymentAddress("0x1111111111111111111111111111111111111111"),
    ).toBe("0x1111111111111111111111111111111111111111"));
  it("bounds task and event scans without claiming full history", () => {
    expect(scanStart(10n, 100n)).toBe(1n);
    expect(scanStart(1000n, 100n)).toBe(901n);
    expect(scanStart(0n, 100n)).toBe(1n);
  });
});
