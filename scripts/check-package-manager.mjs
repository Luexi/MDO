// Guarda solo-pnpm (docs/contexto-operativo.md, «Solo pnpm»). Corre en todo
// push (`.github/workflows/controles.yml`) y con `pnpm run check:pnpm`. Revisa
// lo versionado y lo nuevo sin ignorar, para que un lockfile de otro gestor
// falle antes del commit. Solo usa Node y git: no necesita instalar nada.

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

import { erroresDeGestor } from "./lib/solo-pnpm.mjs";

const raiz = process.cwd();
const TOPE_TEXTO = 2 * 1024 * 1024;
const BINARIO = /\.(?:png|jpe?g|gif|webp|avif|ico|pdf|woff2?|ttf|otf|eot|zip|lockb)$/i;

function listar(opciones) {
  return execFileSync("git", ["ls-files", "-z", ...opciones], { cwd: raiz, encoding: "utf8" }).split("\0").filter(Boolean);
}

const borrados = new Set(listar(["--deleted"]));
const rutas = [...new Set(listar(["--cached", "--others", "--exclude-standard"]))].filter((ruta) => !borrados.has(ruta));

const files = rutas.map((ruta) => {
  const completa = path.join(raiz, ruta);
  const legible = !BINARIO.test(ruta) && statSync(completa).size <= TOPE_TEXTO;
  return { path: ruta, text: legible ? readFileSync(completa, "utf8") : "" };
});

const errores = erroresDeGestor({ files, rootPackageJson: JSON.parse(readFileSync(path.join(raiz, "package.json"), "utf8")) });

if (errores.length > 0) {
  console.error("MDO se instala solo con pnpm:");
  for (const error of errores) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`solo-pnpm: sin hallazgos en ${files.length} archivos.`);
