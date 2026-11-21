import { describe, expect, it } from "vitest";

// Se importa la guarda tal cual la corren el control y el preinstall.
import {
  HISTORIA,
  errorDeInstalador,
  erroresDeGestor,
} from "../../scripts/lib/solo-pnpm.mjs";

/*
 * MDO se instala solo con pnpm (docs/contexto-operativo.md). Formas en que la
 * guarda podria dejar pasar un error, escritas antes del codigo:
 * 1. Vuelve un lockfile de otro gestor (package-lock.json, npm-shrinkwrap.json,
 *    yarn.lock, bun.lock, bun.lockb), en la raiz o en una subcarpeta.
 * 2. Aparece un segundo pnpm-lock.yaml fuera de la raiz, o falta el de la raiz.
 * 3. Un workflow, guion o guia vuelve a `npm ci`, `npm install`, `npm run`,
 *    `npm test` u otro subcomando, tambien con opciones delante
 *    (`npm --prefix x run`, `npm --silent run`).
 * 4. Vuelve `npx`.
 * 5. Un guion lanza "npm" como comando o usa `npm_execpath` (con pnpm 12 apunta
 *    al binario nativo y `node <npm_execpath>` falla).
 * 6. `packageManager` falta, no es pnpm o no es una version exacta.
 * 7. pnpm-workspace.yaml falta, pierde `minimumReleaseAge` o lo baja de 1440,
 *    deja de escribir `strictDepBuilds: true` o gana un atajo o una puerta
 *    (hoisting, excepciones de edad, todos los scripts, auditConfig), tambien
 *    con la clave entre comillas.
 * 8. Una accion de GitHub, tambien `actions/*`, va por etiqueta o SHA corto, o
 *    sin la version en un comentario.
 * 9. La historia declarada (docs/migracion-astro.md) gana una linea con npm, o
 *    un archivo nuevo de docs/ queda exento por estar junto a ella.
 * 10. La instalacion la hace npm, yarn o bun (preinstall).
 * 11. Falsos rojos: pnpm, prosa con «npm», `npm-debug.log`, `npm` entre
 *     comillas en un documento.
 * 12. El mensaje no nombra archivo y linea ni dice que usar.
 * 13. La expresion de npm tarda de forma exponencial con muchas opciones.
 */

const PAQUETE = { packageManager: "pnpm@12.21.0" };
const WORKSPACE = [
  "minimumReleaseAge: 1440",
  "strictDepBuilds: true",
  "allowBuilds:",
  "  esbuild: false",
  "",
].join("\n");

interface Archivo {
  path: string;
  text?: string;
}

interface Contexto {
  paquete?: { packageManager?: string };
  workspace?: string;
}

function errores(
  archivos: Archivo[],
  { paquete = PAQUETE, workspace = WORKSPACE }: Contexto = {},
): string[] {
  const base: Archivo[] = [
    { path: "pnpm-lock.yaml" },
    { path: "pnpm-workspace.yaml", text: workspace },
  ];
  const propios = new Set(archivos.map((archivo) => archivo.path));
  return erroresDeGestor({
    files: [...base.filter((archivo) => !propios.has(archivo.path)), ...archivos].map(
      (archivo) => ({ path: archivo.path, text: archivo.text ?? "" }),
    ),
    rootPackageJson: paquete,
  }) as string[];
}

const lineasNpm = (cuantas: number) =>
  [...Array(cuantas).keys()].map((i) => `- \`npm run paso-${i}\``).join("\n");

describe("solo pnpm: lockfiles", () => {
  it.each([
    "package-lock.json",
    "docs/package-lock.json",
    "npm-shrinkwrap.json",
    "yarn.lock",
    "scripts/yarn.lock",
    "bun.lock",
    "bun.lockb",
  ])("rechaza %s y dice que usar", (lockfile) => {
    const hallados = errores([{ path: lockfile }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(lockfile);
    expect(hallados[0]).toContain("pnpm install");
  });

  it("da un solo error por un lockfile ajeno, aunque su contenido nombre npm", () => {
    const texto = '      "engines": {\n        "npm": ">=7.0.0"\n      }\n';
    const hallados = errores([{ path: "package-lock.json", text: texto }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain("lockfile de otro gestor");
  });

  it("rechaza un segundo pnpm-lock.yaml fuera de la raiz", () => {
    const hallados = errores([{ path: "src/pnpm-lock.yaml" }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain("src/pnpm-lock.yaml");
  });

  it("exige el pnpm-lock.yaml de la raiz", () => {
    const hallados = erroresDeGestor({
      files: [{ path: "pnpm-workspace.yaml", text: WORKSPACE }],
      rootPackageJson: PAQUETE,
    }) as string[];
    expect(hallados.join("\n")).toContain("pnpm-lock.yaml: falta");
  });
});

describe("solo pnpm: comandos", () => {
  const casos: Array<[string, string, string]> = [
    [".github/workflows/deploy.yml", "        run: npm ci", "pnpm install --frozen-lockfile"],
    [".github/workflows/deploy.yml", "        run: npm --prefix=sitio ci", "pnpm install --frozen-lockfile"],
    [".github/workflows/deploy.yml", "        run: npm clean-install", "pnpm install --frozen-lockfile"],
    [".github/workflows/deploy.yml", "        run: npm test", "pnpm run test"],
    ["README.md", "npm install", "pnpm install"],
    ["README.md", "npm --no-audit install", "pnpm install"],
    ["README.md", "npm i", "pnpm install"],
    ["README.md", "npm add astro", "pnpm add"],
    ["README.md", "Ejecuta `npm run lint`.", "pnpm run"],
    ["package.json", '    "check": "npm --silent run lint",', "pnpm --silent run"],
    ["package.json", '    "build": "npm --prefix sitio run build",', "pnpm --dir sitio run"],
    ["docs/guia-edicion-y-mantenimiento.md", "Corre `npm t`.", "pnpm run test"],
    ["docs/despliegue-github-pages.md", "PUBLIC_BASE_PATH=/ npm run build", "pnpm run"],
    ["AGENTS.md", "Arranca con `npm start`.", "pnpm run start"],
    ["README.md", "`npm exec astro check`", "pnpm exec"],
    ["README.md", "`npm x astro check`", "pnpm exec"],
    ["README.md", "`npm update astro`", "pnpm update"],
    ["README.md", "`npm audit --omit=dev`", "pnpm audit --prod"],
    ["README.md", "`npm rebuild sharp`", "pnpm rebuild"],
    ["README.md", "`npx astro add react`", "pnpm exec"],
    ["scripts/algo.mjs", "// npx --yes madge@8 src", "pnpm dlx"],
    ["scripts/algo.mjs", 'execFileSync("npm", ["run", "build"]);', "pnpm"],
    ["scripts/algo.mjs", "const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';", "pnpm"],
    ["scripts/algo.mjs", "spawn(process.execPath, [process.env.npm_execpath, 'run', 'build']);", "pnpm"],
    ["src/lib/algo.ts", "const { npm_execpath } = process.env;", "pnpm"],
  ];

  it.each(casos)("%s: rechaza «%s»", (archivo, linea, reemplazo) => {
    const hallados = errores([{ path: archivo, text: `primera\n${linea}\n` }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(`${archivo}:2`);
    expect(hallados[0]).toContain(reemplazo);
  });

  it("no confunde pnpm ni la prosa con npm", () => {
    const texto = [
      "pnpm install --frozen-lockfile",
      "pnpm run build",
      "pnpm --silent run lint",
      "pnpm exec astro check",
      "pnpm dlx madge@8 src",
      "pnpm test",
      "PUBLIC_BASE_PATH=/ pnpm run build",
      "Scripts npm actualizados a `astro dev/build/preview`.",
      "npm lo contaba como desarrollo; el registro de npm; npm --version lo dice.",
      "`npm` ya no instala este sitio.",
      "La guarda rechaza npm i18n? No: i18n no es un subcomando.",
    ].join("\n");
    expect(errores([{ path: "README.md", text: texto }])).toEqual([]);
  });

  it("no toma la clave npm de engines por un comando", () => {
    expect(errores([{ path: "package.json", text: '  "engines": { "npm": ">=10" },\n' }])).toEqual([]);
  });

  it("acepta los nombres de log de npm en .gitignore", () => {
    expect(errores([{ path: ".gitignore", text: "npm-debug.log*\n" }])).toEqual([]);
  });

  it("no revisa la propia guarda, su prueba ni el lockfile", () => {
    const texto = "npm ci\nnpx astro\n";
    expect(
      errores([
        { path: "scripts/lib/solo-pnpm.mjs", text: texto },
        { path: "src/test/soloPnpm.test.ts", text: texto },
        { path: "pnpm-lock.yaml", text: texto },
      ]),
    ).toEqual([]);
  });

  it("es lineal con muchas opciones seguidas", () => {
    const linea = `npm ${Array(40).fill("--opcion").join(" ")} fin`;
    const inicio = performance.now();
    errores([{ path: "README.md", text: linea }]);
    expect(performance.now() - inicio).toBeLessThan(200);
  });
});

describe("solo pnpm: historia declarada", () => {
  const archivo = "docs/migracion-astro.md";
  const tope = HISTORIA[archivo] as number;

  it("tiene un tope fijo", () => {
    expect(tope).toBe(4);
    expect(Object.keys(HISTORIA)).toEqual([archivo]);
  });

  it("acepta la historia con su tope exacto", () => {
    expect(errores([{ path: archivo, text: lineasNpm(tope) }])).toEqual([]);
  });

  it("rechaza una linea nueva con npm en la historia", () => {
    const hallados = errores([{ path: archivo, text: lineasNpm(tope + 1) }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(`tope de la historia es ${tope}`);
  });

  it("pide bajar el tope si la historia se reduce", () => {
    const hallados = errores([{ path: archivo, text: lineasNpm(tope - 1) }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(`baja HISTORIA["${archivo}"]`);
  });

  it("revisa un documento nuevo de docs/ como cualquier otro", () => {
    const hallados = errores([{ path: "docs/migracion-otra.md", text: "npm run build\n" }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain("docs/migracion-otra.md:1");
  });
});

describe("solo pnpm: packageManager", () => {
  it.each([
    [undefined, "falta"],
    ["npm@11.8.0", "npm@11.8.0"],
    ["pnpm@^12.21.0", "pnpm@^12.21.0"],
    ["pnpm@12", "pnpm@12"],
  ])("rechaza %s", (valor, detalle) => {
    const hallados = errores([], { paquete: valor === undefined ? {} : { packageManager: valor } });
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(detalle);
    expect(hallados[0]).toContain("pnpm@12.21.0");
  });
});

describe("solo pnpm: pnpm-workspace.yaml", () => {
  it("exige el archivo", () => {
    const hallados = erroresDeGestor({
      files: [{ path: "pnpm-lock.yaml", text: "" }],
      rootPackageJson: PAQUETE,
    }) as string[];
    expect(hallados.join("\n")).toContain("pnpm-workspace.yaml: falta");
  });

  it("acepta un comentario tras minimumReleaseAge", () => {
    const workspace = WORKSPACE.replace("1440", "1440 # un dia");
    expect(errores([], { workspace })).toEqual([]);
  });

  it.each([
    ["sin minimumReleaseAge", WORKSPACE.replace("minimumReleaseAge: 1440\n", ""), "falta minimumReleaseAge"],
    ["minimumReleaseAge bajo", WORKSPACE.replace("1440", "60"), "vale 60"],
    ["sin strictDepBuilds", WORKSPACE.replace("strictDepBuilds: true\n", ""), "strictDepBuilds"],
    ["strictDepBuilds: false", WORKSPACE.replace("strictDepBuilds: true", "strictDepBuilds: false"), "strictDepBuilds"],
    ["shamefullyHoist", `${WORKSPACE}shamefullyHoist: true\n`, "shamefullyHoist"],
    ["nodeLinker: hoisted", `${WORKSPACE}nodeLinker: hoisted\n`, "nodeLinker"],
    ["publicHoistPattern", `${WORKSPACE}publicHoistPattern: ['*']\n`, "publicHoistPattern"],
    ["minimumReleaseAgeExclude", `${WORKSPACE}minimumReleaseAgeExclude: [astro]\n`, "minimumReleaseAgeExclude"],
    ["dangerouslyAllowAllBuilds", `${WORKSPACE}dangerouslyAllowAllBuilds: true\n`, "dangerouslyAllowAllBuilds"],
    ["clave entre comillas", `${WORKSPACE}"dangerouslyAllowAllBuilds": true\n`, "dangerouslyAllowAllBuilds"],
    ["auditConfig", `${WORKSPACE}auditConfig:\n  ignoreGhsas: []\n`, "auditConfig"],
  ])("rechaza %s", (_caso, workspace, detalle) => {
    const hallados = errores([], { workspace });
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain("pnpm-workspace.yaml");
    expect(hallados[0]).toContain(detalle);
  });
});

describe("solo pnpm: acciones de GitHub", () => {
  const sha = "11bd71901bbe5b1630ceea73d27597364c9af683";
  const workflow = ".github/workflows/deploy.yml";

  it.each([
    `      - uses: actions/checkout@${sha} # v4.2.2`,
    `        uses: "pnpm/action-setup@${sha}" # v6.1.1`,
    "      - uses: ./.github/actions/local",
  ])("acepta %s", (linea) => {
    expect(errores([{ path: workflow, text: linea }])).toEqual([]);
  });

  it.each([
    "      - uses: actions/checkout@v4",
    "        uses: actions/setup-node@v4.4.0",
    "        uses: pnpm/action-setup@v6.1.1",
    "        uses: 'actions/deploy-pages@v4'",
    "        uses: actions/checkout@11bd719",
    "        uses: actions/checkout@11bd719 # v4.2.2",
    `        uses: actions/checkout@${sha}`,
  ])("rechaza %s", (linea) => {
    const hallados = errores([{ path: workflow, text: `primera\n${linea}\n` }]);
    expect(hallados).toHaveLength(1);
    expect(hallados[0]).toContain(`${workflow}:2`);
    expect(hallados[0]).toContain("SHA completo");
  });
});

describe("solo pnpm: preinstall", () => {
  it.each([
    "pnpm/12.21.0 npm/? node/v26.13.1 win32 x64",
    "pnpm/11.1.0 npm/? node/v24.16.0 linux x64",
  ])("acepta %s", (agente) => {
    expect(errorDeInstalador(agente)).toBeNull();
  });

  it.each([
    ["npm/11.8.0 node/v24.16.0 win32 x64 workspaces/false", "npm/11.8.0"],
    ["yarn/1.22.22 npm/? node/v24.16.0 linux x64", "yarn/1.22.22"],
    ["bun/1.3.0 npm/? node/v24.3.0 linux x64", "bun/1.3.0"],
    [undefined, "desconocido"],
    ["", "desconocido"],
  ])("rechaza %s", (agente, detectado) => {
    const motivo = errorDeInstalador(agente);
    expect(motivo).toContain("pnpm install");
    expect(motivo).toContain(detectado);
  });
});
