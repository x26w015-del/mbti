/**
 * このファイルは何か：ビルドスクリプト（npm run build で動く）。
 *
 * やること：
 *   1. src/scripts/main.js から import をたどって、JavaScript を1つにまとめる（esbuild）
 *   2. src/styles/*.css を決まった順番でつなげる
 *   3. src/index.html の目印の位置に 1 と 2 を埋めこみ、リポジトリ直下の index.html に書き出す
 *   4. src/sw.js にキャッシュの版番号を入れて、直下の sw.js に書き出す
 *
 * こうしてできた index.html は、それ1つだけで動く（外部の JS・CSS ファイルを読まない）。
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fromRoot = (...parts) => join(root, ...parts);

// CSS は後ろのファイルほど優先されるので、この順番を変えると見た目が変わる
const STYLE_FILES = [
  "base.css",
  "header.css",
  "device.css",
  "controls.css",
  "dialog.css",
  "screens.css",
  "intro.css",
  "effects.css",
];

/** JavaScript を1つにまとめる。ブラウザで直接動く形（IIFE）にする */
async function bundleScripts() {
  const result = await build({
    entryPoints: [fromRoot("src/scripts/main.js")],
    bundle: true,
    format: "iife",
    target: "es2020",
    charset: "utf8",
    legalComments: "none",
    write: false,
  });
  return result.outputFiles[0].text;
}

/** CSS をつなげる */
async function joinStyles() {
  const parts = await Promise.all(
    STYLE_FILES.map((name) => readFile(fromRoot("src/styles", name), "utf8")),
  );
  return parts.join("\n");
}

async function main() {
  const [template, script, styles] = await Promise.all([
    readFile(fromRoot("src/index.html"), "utf8"),
    bundleScripts(),
    joinStyles(),
  ]);
  // "</script" がスクリプトの中にあると HTML が途中で切れてしまうので念のため確認する
  if (/<\/script/i.test(script)) throw new Error("スクリプトに </script が含まれています");

  // 置きかえ先の文字列に $ が入っていても壊れないよう、関数で置きかえる
  const html = template
    .replace("<!-- @inline-styles -->", () => `<style>\n${styles}</style>`)
    .replace("<!-- @inline-script -->", () => `<script>\n${script}</script>`);
  await writeFile(fromRoot("index.html"), html);

  const version = createHash("sha256").update(html).digest("hex").slice(0, 10);
  const serviceWorker = await readFile(fromRoot("src/sw.js"), "utf8");
  await writeFile(fromRoot("sw.js"), serviceWorker.replace("__CACHE_VERSION__", version));

  console.log(`index.html を作りました（${Math.round(html.length / 1024)} KB、版 ${version}）`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
