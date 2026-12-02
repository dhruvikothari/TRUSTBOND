import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  hashText,
  importDocument,
  readLocalDocument,
  saveDocument,
  settlement,
} from "../../lib/documents";
beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
});
describe("browser-local documents", () => {
  it("saves exact bytes and makes hosting scope explicit in its URI", () => {
    const saved = saveDocument({ version: 1, title: "Public terms" });
    expect(saved.uri).toBe(`local://${saved.hash}`);
    expect(readLocalDocument(saved.uri, saved.hash)).toMatchObject({
      metadata: { title: "Public terms" },
      text: saved.text,
    });
  });
  it("reports absent metadata honestly", () =>
    expect(
      readLocalDocument("local://missing", hashText("missing")).status,
    ).toContain("unavailable"));
  it("does not label external references as uploaded or verified", () =>
    expect(
      readLocalDocument("https://example.com/terms", hashText("{}")).metadata,
    ).toBeUndefined());
  it("rejects imported mismatches and corrupt local bytes", () => {
    const hash = hashText("{}");
    expect(() => importDocument("wrong", hash)).toThrow("do not match");
    localStorage.setItem(`trustbond:${hash}`, "wrong");
    expect(readLocalDocument(`local://${hash}`, hash).status).toContain(
      "mismatch",
    );
  });
  it("imports exact bytes and removes unsafe metadata shapes", () => {
    const text = '{"title":123,"description":"Public","criteria":["One",2]}';
    const hash = hashText(text);
    importDocument(text, hash);
    expect(readLocalDocument(`local://${hash}`, hash).metadata).toEqual({
      description: "Public",
    });
  });
  it("distinguishes malformed JSON and non-object JSON", () => {
    for (const text of ["not json", "[]"]) {
      const hash = hashText(text);
      importDocument(text, hash);
      expect(
        readLocalDocument(`local://${hash}`, hash).metadata,
      ).toBeUndefined();
    }
  });
  it.each([-1, 10001, 0.5])(
    "rejects invalid settlement basis points %s",
    (bps) => expect(() => settlement(1n, bps, 0n)).toThrow(),
  );
});
it("reads verified created or imported bytes even when the declared URI is external", () => {
  const saved = saveDocument(
    { version: 1, displayName: "External provider" },
    "https://example.com/profile.json",
  );
  expect(readLocalDocument(saved.uri, saved.hash)).toMatchObject({
    metadata: { displayName: "External provider" },
    text: saved.text,
  });
});
