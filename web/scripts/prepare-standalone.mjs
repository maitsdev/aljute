// Copies static assets next to the standalone server (Next.js doesn't do this automatically).
import { cpSync, existsSync } from "node:fs";

const out = ".next/standalone";
if (!existsSync(out)) process.exit(0);
cpSync("public", `${out}/public`, { recursive: true });
cpSync(".next/static", `${out}/.next/static`, { recursive: true });
console.log("standalone bundle ready: node .next/standalone/server.js");
