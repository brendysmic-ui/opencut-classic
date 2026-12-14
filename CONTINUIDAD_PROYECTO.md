# VideoStudioAI · Continuidad del proyecto

Último hito experimental validado el 13 de diciembre de 2026 · BUILD-01-B.5

**Uso exclusivamente local. Next.js 16.2.4 es una referencia experimental. No es la versión definitiva ni está autorizada para producción.** El build de producción todavía falla en BUILD-02. BUILD-01-C queda pendiente de autorización.

## Punto de partida para una nueva sesión de Codex

Leer AGENTS.md y este documento. Verificar rama, HEAD, estado del árbol y remotos antes de intervenir. La rama de continuidad es continuity/build-01-b5 del fork brendysmic-ui/opencut-classic. Parte de build/vendor-green-wasm en c527170ecbc77ea4ceb4d2c7bfec8c5bdd9f6f7b. main (cf5e79e9) y develop (2bb65daa) se mantienen intactas. No hacer merge, publicar, desplegar ni iniciar otras fases sin autorización.

El historial posterior a la base separa tres cambios. El primero (DEP-01, web-only) conserva Next 16.1.3 en web. El segundo unifica experimentalmente Next en 16.2.4. El tercero añade esta guía. Identificarlos con el siguiente comando desde la raíz.

~~~powershell
git log --reverse --oneline c527170ecbc77ea4ceb4d2c7bfec8c5bdd9f6f7b..HEAD
~~~

Para comparar DEP-01 de forma independiente se puede abrir un worktree separado en el primer commit de ese intervalo. La antigua rama local fix/next-version-alignment solo contenía un cambio parcial de versión. No es necesaria al clonar la continuidad.

GitHub conserva código, lockfiles y el tarball versionado. No incluye proyectos personales, archivos multimedia, perfiles, sesiones, claves ni resultados locales de compilación. Los proyectos usan IndexedDB y los medios usan OPFS por navegador, perfil y origen. Las preferencias utilizan almacenamiento local. Clonar el repositorio no los recupera.

## Arquitectura y correcciones

- Monorepositorio Bun con workspaces apps/* y packages/*. apps/web usa React, Next.js y Turbopack. apps/desktop usa GPUI. La lógica portable migra a rust/ según AGENTS.md.
- apps/web/src/core agrupa EditorCore y sus gestores de reproducción, línea de tiempo, medios, comandos y renderizado. El visor y la exportación usan el compositor de apps/web/src/services/renderer y el paquete opencut-wasm. El navegador necesita WebGPU para las funciones gráficas validadas.
- 1A (a291abda) corrigió la edición de títulos con useElementPreview y el ciclo previewElements/commitPreview. 1B.1 (2bb65daa) libera el bloqueo del visor tras errores y evita marcar fotogramas fallidos como completados.
- 1B.2 (740bc9e5 y d5d9385b) añadió pruebas y corrigió Serde. El contrato externo de escena exige effectPassGroups en camelCase, obligatorio y bidimensional. Rust mantiene snake_case interno. No introducir alias ni valores predeterminados para encubrir datos incompletos. Mantener el contrato de capa.
- F.4 (8bfe0148, 6a593273 y c527170e) incorporó el tarball GREEN de producción, su procedencia y los verificadores. No sustituir binarios manualmente. No hace falta descargar artefactos temporales de Actions.
- DEP-01. Bun 1.2.18 podía fallar con ENOENT al recalcular las rutas relativas del workspace. Dos declaraciones con rutas distintas producían dos resoluciones. Solo apps/web/package.json declara ahora file:../../vendor/opencut-wasm/0.2.10-vsa.1/opencut-wasm-0.2.10-vsa.1.tgz. Se fijó @types/bun en 1.3.13 para evitar actualizaciones implícitas de latest. El lockfile se generó mediante Bun.
- Tanto solo raíz como solo web pasaron la instalación completa y el ensayo de mantenimiento con nanoid fijado temporalmente en su versión resuelta 5.1.9. Ese cambio instrumental no forma parte de la solución. Se eligió web-only por ser web el consumidor directo. Bun instaló una sola copia física en la raíz, también accesible desde web y los verificadores. No se han validado otros gestores ni instalaciones parciales.
- BUILD-01. Next 16.1.3 en web y 16.2.4 en raíz definían NextConfigComplete de forma incompatible por adapterPath. BotID y Content Collections resolvían la copia raíz. Unificar en 16.2.4 eliminó exclusivamente TS2345 de apps/web/next.config.ts sin tocar esa configuración.

## Instalación desde GitHub en Windows

Usar una carpeta nueva y PowerShell. No reutilizar node_modules, cachés ni perfiles antiguos. Herramientas de referencia Git 2.56.0, Node.js 24.20.0 y Bun 1.2.18. Tener acceso a las fuentes oficiales de dependencias. Verificar las versiones antes de instalar. Si la rama aún no está publicada, detenerse en vez de usar otra rama como equivalente.

~~~powershell
git clone --branch continuity/build-01-b5 https://github.com/brendysmic-ui/opencut-classic.git VideoStudioAI
if ($LASTEXITCODE) { throw 'No se pudo clonar la rama de continuidad' }
Set-Location VideoStudioAI
git status -sb
git remote -v
git rev-parse HEAD
if ((node -v) -ne 'v24.20.0' -or (bun --version) -ne '1.2.18') { throw 'Revisar las herramientas' }
$lock = (Get-FileHash bun.lock -Algorithm SHA256).Hash
node scripts/verify-wasm.mjs pre
if ($LASTEXITCODE) { throw 'Revisar el paquete versionado' }
bun install --frozen-lockfile --no-progress --backend copyfile
if ($LASTEXITCODE -or (Get-FileHash bun.lock).Hash -ne $lock) { throw 'Revisar instalación y lockfile' }
node scripts/verify-wasm.mjs post
if ($LASTEXITCODE) { throw 'Instalación GREEN no válida' }
node --test scripts/verify-wasm.test.mjs
if ($LASTEXITCODE) { throw 'Fallaron las comprobaciones de integridad' }
node --experimental-wasm-modules --test rust/wasm/tests/frame-contract.mjs
if ($LASTEXITCODE) { throw 'Falló el contrato' }
~~~

El remoto upstream de referencia es https://github.com/OpenCut-app/opencut-classic.git. Clonar el fork basta para iniciar el editor.

### Servidor de desarrollo aislado

Para pruebas sintéticas sin cuentas, usar estas variables solo en una sesión nueva de PowerShell, desde la raíz del clon. Reservar 3185 para el editor y dejar 3186 sin servicios. Los marcadores no proporcionan autenticación, base de datos, Redis, Marble ni Freesound. Ver apps/web/src/env/web.ts y apps/web/.env.example. No subir .env.local.

~~~powershell
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:3185'
$env:NEXT_PUBLIC_MARBLE_API_URL = 'http://127.0.0.1:3186'
$env:DATABASE_URL = 'postgres://127.0.0.1:3186/synthetic'
$env:BETTER_AUTH_SECRET = [guid]::NewGuid().ToString()
$env:UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:3186'
$env:UPSTASH_REDIS_REST_TOKEN = 'synthetic'
$env:MARBLE_WORKSPACE_KEY = 'synthetic'
$env:FREESOUND_CLIENT_ID = 'synthetic'
$env:FREESOUND_API_KEY = 'synthetic'
Set-Location apps/web
bun run dev --hostname 127.0.0.1 --port 3185
~~~

Abrir http://127.0.0.1:3185/projects en un perfil de prueba actualizado de Edge o Brave. No exponer el servidor a la red. Verificar aceleración gráfica y WebGPU en la nueva computadora. Detener con Ctrl+C.

### Integridad y herramientas

GREEN 0.2.10-vsa.1. SHA-256 esperados para el archivo versionado y el binario instalado o recibido por el navegador.

~~~text
F9946D9691C7D723B4227D85984C5FF558913933BE131CAF9C18DB51C170030B  vendor/opencut-wasm/0.2.10-vsa.1/opencut-wasm-0.2.10-vsa.1.tgz
F3BF3257BC6D5B21FF76A7CDB42C7F6AB383F5914950A3662F32FDD74D8BE2A6  node_modules/opencut-wasm/opencut_wasm_bg.wasm
~~~

Versiones conservadas en B.5: React y React DOM 19.2.5, TypeScript raíz 6.0.3 y web 5.9.3, @types/bun y bun-types 1.3.13, BotID 1.5.11, Content Collections para Next 0.2.11, OpenNext Cloudflare 1.19.4 y AWS 3.10.4. FFmpeg y ffprobe 9.0.2 se usaron para diagnóstico. Python 3.14.7 fue auxiliar.

El editor usa el tarball incluido. Solo para reconstrucción futura del motor se usaron Rust y Cargo 1.94.1, wasm32-unknown-unknown, wasm-pack 0.15.0, wasm-bindgen 0.2.116 y Binaryen 117 en Ubuntu 24.04. La compilación local anterior fue bloqueada por Smart App Control. No desactivar protecciones ni ejecutar bun link, cargo update o workflows para la restauración.

## Resultados históricos de B.5 y bloqueos

- Instalación congelada unificada de 963 paquetes. Una copia efectiva de Next y una de GREEN. Integridad 9/9. Contrato directo 7/7. Otros cinco casos quedaron omitidos por requerir el probe Rust de pruebas. No contarlos como satisfactorios.
- Con tipos de rutas generados y TypeScript web 5.9.3, los 13 diagnósticos bajaron a 12 sin errores nuevos. Desde apps/web, node node_modules/typescript/bin/tsc --noEmit --incremental false --pretty false terminó con código 2. El análisis desde la raíz usa otro tsconfig y no es equivalente.
- bun run build desde apps/web compiló los módulos con Turbopack y terminó con salida 1 en la comprobación de tipos. BUILD-02 comienza en src/actions/keybindings/persistence.ts:2 por isShortcutKey ausente. Quedan cuatro diagnósticos de atajos, incluidos isActionWithOptionalArgs y ShortcutKey. BUILD-03 tiene cinco de migraciones, BUILD-04 uno de stickers y BUILD-05 dos de MediaTime en pruebas. BUILD-06 será la compilación completa. No usar ignoreBuildErrors ni conversiones inseguras.
- Edge y Brave recibieron GREEN correcto. Hubo WebGPU activo, edición y persistencia de títulos, deshacer y rehacer, cambio de imágenes, audio y Blur. Tras retirar Blur volvió el detalle. La equivalencia exacta de capturas posteriores en Brave no quedó acreditada. Se observaron advertencias de hidratación y accesibilidad.
- Cuatro exportaciones sintéticas MP4 H.264/AAC y WebM VP9/Opus, 640×360, 30 FPS, 120 fotogramas. Desfase máximo estimado de 7,75 ms en un corte a los dos segundos. No extrapolar a proyectos largos. Mantener TEMP-01 como incidencia independiente.

## Hoja de ruta

1. Restaurar en la nueva computadora y comparar con esta línea base usando proyectos sintéticos. No modificar main ni develop.
2. BUILD-01-C, tras autorización, revisar avisos de seguridad y compatibilidad, elegir una versión corregida de Next y probarla en otra rama. No asumir que 16.2.4 es apta para publicar.
3. Aislar BUILD-02 a BUILD-05 y cerrar BUILD-06 con regresión y compilación completa. Proteger los proyectos antes de tocar migraciones. Investigar TEMP-01 por separado.
4. Mejorar destino y nombre de exportación, ampliar efectos, ajustes, animaciones y transiciones. Validar proyectos musicales Full HD de larga duración.
5. Diseñar automatización sobre comandos reversibles y un asistente en español con procesamiento local cuando sea viable. Evaluar sincronización musical, subtítulos y generación de planes de edición sin duplicar lógica entre interfaces.
