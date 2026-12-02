"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { keccak256, type Hex } from "viem";
import {
  downloadDocument,
  hashText,
  importDocument,
  readLocalDocument,
  safeURL,
} from "../lib/documents";
export function DocumentPanel({
  title,
  uri,
  hash,
}: {
  title: string;
  uri: string;
  hash: Hex;
}) {
  const query = useQueryClient();
  const [message, setMessage] = useState("");
  if (!uri) return null;
  const document = readLocalDocument(uri, hash);
  const link = safeURL(uri);
  return (
    <section className="card">
      <h3>{title}</h3>
      <p className="muted">{document.status}</p>
      {link ? (
        <a href={link} target="_blank" rel="noreferrer">
          Open external reference ↗
        </a>
      ) : (
        <p className="hash">{uri}</p>
      )}
      <p className="hash">keccak256: {hash}</p>
      {document.metadata?.reason && <p>{document.metadata.reason}</p>}
      {document.metadata?.references && <p>{document.metadata.references}</p>}
      {document.metadata?.explanation && <p>{document.metadata.explanation}</p>}
      <div className="row">
        {document.text && (
          <button onClick={() => downloadDocument(document.text!)}>
            Export exact bytes
          </button>
        )}
        <label className="button">
          Import document
          <input
            className="sr-only"
            type="file"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                importDocument(await file.text(), hash);
                await query.invalidateQueries({ queryKey: ["trustbond"] });
                setMessage("Imported bytes match the on-chain commitment.");
              } catch (error) {
                setMessage(
                  error instanceof Error ? error.message : "Import failed.",
                );
              }
            }}
          />
        </label>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
export function VerifyResult({ hash }: { hash: Hex }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const check = (actual: Hex) =>
    setResult(
      actual === hash
        ? "Match: these exact bytes match the commitment."
        : "Mismatch: these bytes do not match the commitment.",
    );
  return (
    <section className="card">
      <h3>Verify a result commitment</h3>
      <p className="muted">
        Matching bytes prove commitment integrity, not correctness or safety.
        Text uses UTF-8 with no normalization; files use raw bytes.
      </p>
      <label htmlFor="verify-text">Exact text to verify</label>
      <textarea
        id="verify-text"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button onClick={() => check(hashText(text))}>Verify text</button>
      <label htmlFor="verify-file">Or verify a file</label>
      <input
        id="verify-file"
        type="file"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (file) check(keccak256(new Uint8Array(await file.arrayBuffer())));
        }}
      />
      {result && (
        <p className="notice" role="status">
          {result}
        </p>
      )}
    </section>
  );
}
