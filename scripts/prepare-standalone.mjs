import { access, cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const rootDir = process.cwd();
const standaloneDir = path.join(rootDir, ".next", "standalone");
const standaloneNextDir = path.join(standaloneDir, ".next");

async function pathExists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function copyIntoStandalone(sourceRelativePath, destinationRelativePath) {
  const sourcePath = path.join(rootDir, sourceRelativePath);
  const destinationPath = path.join(standaloneDir, destinationRelativePath);

  if (!(await pathExists(sourcePath))) {
    return;
  }

  await rm(destinationPath, { recursive: true, force: true });
  await mkdir(path.dirname(destinationPath), { recursive: true });
  await cp(sourcePath, destinationPath, { recursive: true });
}

if (!(await pathExists(standaloneDir))) {
  throw new Error(
    "Standalone output not found. Run `next build` before preparing the standalone bundle."
  );
}

await mkdir(standaloneNextDir, { recursive: true });
await copyIntoStandalone(path.join(".next", "static"), path.join(".next", "static"));
await copyIntoStandalone("public", "public");

console.log("Prepared standalone bundle with static assets and public files.");
