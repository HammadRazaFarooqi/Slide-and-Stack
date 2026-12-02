// npm's cmd-shim emits an unquoted SET that splits paths containing "&".
import fs from "node:fs";
if (process.platform === "win32" && process.cwd().includes("&")) {
  for (const file of fs
    .readdirSync("node_modules/.bin")
    .filter((n) => n.endsWith(".cmd"))) {
    const path = "node_modules/.bin/" + file;
    const original = fs.readFileSync(path, "utf8");
    const fixed = original.replace(/^SET dp0=%~dp0\r?$/im, 'SET "dp0=%~dp0"');
    if (original !== fixed) fs.writeFileSync(path, fixed);
  }
}
