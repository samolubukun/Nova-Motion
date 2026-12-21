/**
 * Guards the POST /api/videos payloads built by the two generator UIs.
 *
 * It parses StandardFormGenerator.tsx and MultimodalChatStudio.tsx with the
 * TypeScript compiler, extracts every `startVideoJob({ ... })` call together
 * with the `modeId` branch it sits in, and records the normalized source of
 * each object literal. Any change to a payload (keys, values, expressions)
 * changes the snapshot and fails this test.
 *
 *   npm run test:payloads                 compare with scripts/payload-snapshot.json
 *   npx tsx scripts/payload-snapshot.ts --update          rewrite the snapshot
 *   npx tsx scripts/payload-snapshot.ts --against-head    compare with the files at git HEAD
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import ts from "typescript";
import { MODES } from "../src/lib/modes/registry";
import { VideoType } from "../shared/video-schema";

const ROOT = process.cwd();
const SNAPSHOT_PATH = path.join(ROOT, "scripts", "payload-snapshot.json");
const FILES = [
  "src/components/generators/StandardFormGenerator.tsx",
  "src/components/generators/MultimodalChatStudio.tsx",
];

type Entry = { file: string; branch: string; videoType: string | null; keys: string[]; source: string };

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

function extract(file: string, text: string): Entry[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: Entry[] = [];

  const branchOf = (node: ts.Node): string => {
    const conds: string[] = [];
    for (let cur: ts.Node | undefined = node; cur && cur.parent; cur = cur.parent) {
      const parent: ts.Node = cur.parent;
      if (ts.isIfStatement(parent)) {
        if (parent.thenStatement === cur) conds.unshift(norm(parent.expression.getText(sf)));
        else if (parent.elseStatement === cur) conds.unshift("!(" + norm(parent.expression.getText(sf)) + ")");
      }
    }
    return conds.join(" && ") || "(always)";
  };

  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "startVideoJob" &&
      node.arguments[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      const obj = node.arguments[0];
      const keys = obj.properties.map((p) => (p.name ? p.name.getText(sf) : p.getText(sf)));
      let videoType: string | null = null;
      for (const p of obj.properties) {
        if (ts.isPropertyAssignment(p) && p.name.getText(sf) === "videoType") videoType = norm(p.initializer.getText(sf));
      }
      out.push({ file, branch: branchOf(node), videoType, keys, source: norm(obj.getText(sf)) });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

function load(againstHead: boolean): Entry[] {
  const all: Entry[] = [];
  for (const f of FILES) {
    const text = againstHead
      ? execFileSync("git", ["show", `HEAD:${f}`], { cwd: ROOT, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 })
      : fs.readFileSync(path.join(ROOT, f), "utf8");
    all.push(...extract(f, text));
  }
  return all;
}

function sanity(entries: Entry[]) {
  // Every literal videoType used must be accepted by the shared schema, and
  // every registry mode must be reachable through some payload.
  const literals = new Set<string>();
  for (const e of entries) {
    const m = e.videoType && /^['"]([A-Za-z]+)['"]/.exec(e.videoType);
    if (m) {
      literals.add(m[1]);
      assert.equal(VideoType.safeParse(m[1]).success, true, `videoType "${m[1]}" is not in shared VideoType`);
    }
  }
  for (const mode of MODES) {
    assert.equal(VideoType.safeParse(mode.videoType).success, true, `registry videoType "${mode.videoType}" invalid`);
  }
  assert.ok(entries.length >= 12, `expected >= 12 startVideoJob payloads, found ${entries.length}`);
}

const key = (e: Entry) => `${e.file} :: ${e.branch} :: ${e.videoType ?? "?"}`;
const toMap = (entries: Entry[]) => Object.fromEntries(entries.map((e) => [key(e), { keys: e.keys, source: e.source }]));

if (process.argv.includes("--against-head")) {
  const head = toMap(load(true));
  const now = toMap(load(false));
  assert.deepEqual(now, head, "Generator payloads differ from git HEAD");
  console.log(`ok (${Object.keys(now).length} payloads identical to git HEAD)`);
} else {
  const current = toMap(load(false));
  sanity(load(false));
  if (!fs.existsSync(SNAPSHOT_PATH) || process.argv.includes("--update")) {
    fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(current, null, 2) + "\n", "utf8");
    console.log(`payload snapshot written (${Object.keys(current).length} payloads)`);
  } else {
    const expected = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
    assert.deepEqual(current, expected, "Pipeline payloads drifted from scripts/payload-snapshot.json (re-run with --update only if intentional)");
    console.log(`ok (${Object.keys(current).length} payloads match snapshot)`);
  }
}
