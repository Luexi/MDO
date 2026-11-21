// Preinstall: MDO se instala solo con pnpm (docs/contexto-operativo.md). Sin
// dependencias: corre antes de instalar, tambien en Vercel.
import { errorDeInstalador } from "./lib/solo-pnpm.mjs";

const error = errorDeInstalador(process.env.npm_config_user_agent);
if (error) {
  console.error(error);
  process.exit(1);
}
