// MDO se instala solo con pnpm (docs/contexto-operativo.md, seccion «Solo
// pnpm»): un pnpm-lock.yaml en la raiz, ningun comando de npm en workflows,
// guiones ni guias vigentes, un pnpm-workspace.yaml sin atajos y acciones de
// GitHub fijadas por SHA. Puro: recibe las rutas y textos que lista
// `scripts/check-package-manager.mjs`. `errorDeInstalador` lo usa el
// preinstall (`scripts/solo-pnpm-preinstall.mjs`). Adaptada de la de Condo.

const LOCKFILES_AJENOS = new Set(["package-lock.json", "npm-shrinkwrap.json", "yarn.lock", "bun.lock", "bun.lockb"]);

// Historia declarada con npm: lista fija de archivos (nunca una carpeta) y
// cuantas lineas con npm conservan. El tope no crece (lo nuevo va con pnpm) y
// baja cuando la historia se reduce.
export const HISTORIA = { "docs/migracion-astro.md": 4 };

// La guarda y su prueba nombran lo prohibido; el lockfile es datos.
const PROPIOS = new Set(["scripts/lib/solo-pnpm.mjs", "src/test/soloPnpm.test.ts", "pnpm-lock.yaml"]);

// `npm` como comando o `npm_execpath` solo cuentan en codigo, no en prosa.
const CODIGO = /\.(?:[cm]?js|tsx?|astro|json|ya?ml)$/;

const CONGELADA = "pnpm install --frozen-lockfile";
const INSTALAR = "pnpm install (o pnpm add <paquete>)";
const CORRER = "pnpm run <script> (los argumentos van sin `--` delante; en silencio, pnpm --silent run; -s es --sequential)";
const SUBCOMANDOS = {
  ci: CONGELADA,
  "clean-install": CONGELADA,
  ic: CONGELADA,
  install: INSTALAR,
  i: INSTALAR,
  add: INSTALAR,
  run: CORRER,
  "run-script": CORRER,
  exec: "pnpm exec <binario>",
  x: "pnpm exec <binario>",
  test: "pnpm run test",
  t: "pnpm run test",
  start: "pnpm run start",
  audit: "pnpm audit --prod",
  update: "pnpm update",
  rebuild: "pnpm rebuild",
};
const SUBCOMANDO = Object.keys(SUBCOMANDOS).join("|");
// `npm`, opciones (`-x`, `--x`, `--x=valor`, `--prefix valor`) y un
// subcomando. `\w[\w-]*` y no `[\w-]+`: asi no hay retroceso exponencial.
const COMANDO_NPM = new RegExp(
  String.raw`\bnpm(?:\.cmd)?((?:\s+-{1,2}\w[\w-]*(?:=\S*)?(?:\s+(?![-"'\x60])(?!(?:${SUBCOMANDO})\b)[^\s"'\x60]+)?)*)\s+(${SUBCOMANDO})\b`,
);
const OPCION_CARPETA = /(?:^|\s)(?:--prefix|-C|--dir)(?:=|\s+)(\S+)/;
const NPX = /\bnpx\b/;
// Sin `:` detras: la clave `"npm"` de `engines` no es un comando.
const NPM_COMO_COMANDO = /["'`]npm(?:\.cmd)?["'`](?!\s*:)/;
const NPM_EXECPATH = /\bnpm_execpath\b/;
const PNPM_POR_PATH = 'pnpm por el PATH (shell: process.platform === "win32" en Windows)';

function reemplazoDeComando(archivo, linea) {
  const npm = COMANDO_NPM.exec(linea);
  if (npm) {
    const [, opciones, subcomando] = npm;
    const carpeta = OPCION_CARPETA.exec(opciones)?.[1];
    return SUBCOMANDOS[subcomando] === CORRER && carpeta ? `pnpm --dir ${carpeta} run <script>` : SUBCOMANDOS[subcomando];
  }
  if (NPX.test(linea)) return "pnpm exec <binario> (o pnpm dlx <paquete>@<version> si no es dependencia)";
  if (!CODIGO.test(archivo)) return null;
  if (NPM_COMO_COMANDO.test(linea) || NPM_EXECPATH.test(linea)) return PNPM_POR_PATH;
  return null;
}

// Toda accion de GitHub, tambien `actions/*`, por SHA completo y con la
// version en un comentario: una etiqueta se puede mover. Las locales (`./`) no.
const ACCION = /^\s*(?:-\s+)?uses:\s*["']?(?!\.\/|docker:\/\/)([^\s"'@#]+)@([^\s"'#]+)["']?\s*(#.*)?$/;
const SHA_COMPLETO = /^[0-9a-f]{40}$/;

function errorDeAccion(archivo, linea) {
  if (!archivo.startsWith(".github/workflows/")) return null;
  const accion = ACCION.exec(linea);
  if (!accion) return null;
  const [, , referencia, comentario] = accion;
  if (SHA_COMPLETO.test(referencia) && /^#\s*v\d/.test(comentario ?? "")) return null;
  return "el SHA completo del commit de la etiqueta, con la version en un comentario (uses: <accion>@<sha> # vX.Y.Z; comprueba el SHA con git ls-remote)";
}

const PNPM_EXACTO = /^pnpm@\d+\.\d+\.\d+(?:\+sha\d+\.[\w=+/-]+)?$/;
const EDAD_MINIMA = 1440;
const clave = (nombre) => String.raw`^["']?${nombre}["']?\s*:`;
// Ajustes que abren la puerta que el workspace cierra.
const AJUSTES_PROHIBIDOS = [
  [new RegExp(clave("shamefullyHoist"), "m"), "shamefullyHoist (hoisting de compatibilidad)"],
  [new RegExp(`${clave("nodeLinker")}\\s*["']?hoisted\\b`, "m"), "nodeLinker: hoisted (hoisting de compatibilidad)"],
  [new RegExp(clave("publicHoistPattern"), "m"), "publicHoistPattern (hoisting de compatibilidad)"],
  [new RegExp(clave("minimumReleaseAgeExclude"), "m"), "minimumReleaseAgeExclude (excepcion a la edad minima)"],
  [new RegExp(clave("dangerouslyAllowAllBuilds"), "m"), "dangerouslyAllowAllBuilds (todos los scripts de instalacion)"],
  [new RegExp(clave("auditConfig"), "m"), "auditConfig (lista de excepciones de audit)"],
];

/**
 * @param {{ files: Array<{ path: string, text: string }>, rootPackageJson: { packageManager?: string } }} entrada
 *   `files`: todo lo versionado o por versionar, con rutas relativas a la raiz y `/`.
 * @returns {string[]} un error por hallazgo, con el reemplazo
 */
export function erroresDeGestor({ files, rootPackageJson }) {
  const workspace = files.find((archivo) => archivo.path === "pnpm-workspace.yaml")?.text;
  return [
    ...erroresDeLockfile(files.map((archivo) => archivo.path)),
    ...erroresDePackageManager(rootPackageJson),
    ...erroresDeWorkspace(workspace),
    ...files.flatMap(erroresDeComandos),
  ];
}

/**
 * Preinstall: solo pnpm instala. npm instalaria sin lockfile.
 * @param {string | undefined} agente `npm_config_user_agent` del instalador
 * @returns {string | null} el motivo del rechazo, o null si es pnpm
 */
export function errorDeInstalador(agente) {
  if (typeof agente === "string" && agente.startsWith("pnpm/")) return null;
  const detectado = agente?.trim().split(/\s+/)[0] || "desconocido";
  return `MDO se instala solo con pnpm: corre pnpm install --frozen-lockfile. Instalador detectado: ${detectado}.`;
}

function erroresDeLockfile(rutas) {
  const errores = [];
  for (const ruta of rutas) {
    const nombre = ruta.split("/").pop();
    if (LOCKFILES_AJENOS.has(nombre)) {
      errores.push(`${ruta}: lockfile de otro gestor. Borralo; el unico lockfile es pnpm-lock.yaml en la raiz (pnpm install).`);
    } else if (nombre === "pnpm-lock.yaml" && ruta !== "pnpm-lock.yaml") {
      errores.push(`${ruta}: segundo pnpm-lock.yaml. Borralo; el unico es el de la raiz (pnpm install desde la raiz).`);
    }
  }
  if (!rutas.includes("pnpm-lock.yaml")) {
    errores.push("pnpm-lock.yaml: falta en la raiz. Generalo con pnpm install desde la raiz.");
  }
  return errores;
}

function erroresDePackageManager(paquete) {
  const valor = paquete.packageManager;
  if (typeof valor === "string" && PNPM_EXACTO.test(valor)) return [];
  const detalle = valor === undefined ? "falta" : `vale ${valor}`;
  return [`package.json: packageManager ${detalle}. Fija pnpm con version exacta: "packageManager": "pnpm@12.21.0".`];
}

function erroresDeWorkspace(workspace) {
  if (workspace === undefined) return ["pnpm-workspace.yaml: falta en la raiz. Ahi van los ajustes de pnpm (minimumReleaseAge, strictDepBuilds, allowBuilds)."];
  const errores = [];
  const edad = new RegExp(`${clave("minimumReleaseAge")}\\s*(\\d+)\\s*(?:#.*)?$`, "m").exec(workspace);
  if (!edad) {
    errores.push(`pnpm-workspace.yaml: falta minimumReleaseAge. Ponlo en ${EDAD_MINIMA} o mas (minutos; ninguna version de menos de 1 dia).`);
  } else if (Number(edad[1]) < EDAD_MINIMA) {
    errores.push(`pnpm-workspace.yaml: minimumReleaseAge vale ${edad[1]}. Debe ser ${EDAD_MINIMA} o mas (ninguna version de menos de 1 dia).`);
  }
  if (!new RegExp(`${clave("strictDepBuilds")}\\s*true\\s*(?:#.*)?$`, "m").test(workspace)) {
    errores.push("pnpm-workspace.yaml: escribe strictDepBuilds: true, para que un script de instalacion sin decidir haga fallar la instalacion.");
  }
  for (const [patron, nombre] of AJUSTES_PROHIBIDOS) {
    if (patron.test(workspace)) errores.push(`pnpm-workspace.yaml: ${nombre}. Quitalo; si una dependencia falla, declarala en package.json.`);
  }
  return errores;
}

function erroresDeComandos({ path: archivo, text }) {
  // Un lockfile ajeno ya tiene su error; su contenido es ruido.
  if (PROPIOS.has(archivo) || LOCKFILES_AJENOS.has(archivo.split("/").pop())) return [];
  const hallazgos = [];
  text.split(/\r?\n/).forEach((linea, indice) => {
    const usa = reemplazoDeComando(archivo, linea) ?? errorDeAccion(archivo, linea);
    if (usa) hallazgos.push(`${archivo}:${indice + 1}: ${linea.trim()} -> usa ${usa}.`);
  });
  const tope = HISTORIA[archivo];
  if (tope === undefined) return hallazgos;
  if (hallazgos.length > tope) {
    return [`${archivo}: ${hallazgos.length} lineas con npm y el tope de la historia es ${tope}. Lo nuevo se escribe con pnpm (pnpm run <script>).`];
  }
  if (hallazgos.length < tope) {
    return [`${archivo}: quedan ${hallazgos.length} lineas con npm; baja HISTORIA["${archivo}"] de ${tope} a ${hallazgos.length} en scripts/lib/solo-pnpm.mjs.`];
  }
  return [];
}
