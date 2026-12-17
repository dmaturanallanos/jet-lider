# Verificación de la entrega

## Actualización: recepción de boletas — 17 de diciembre de 2026

- Migración nueva `202612170017_boleta_receipts.sql` aplicada localmente en PostgreSQL embebido: fecha y actor de recepción, función de administrador limitada al espacio, control de versión y auditoría. El propietario informó su aplicación en Supabase; se verificaron los dos campos, la función disponible y el rechazo de llamadas anónimas (42501). No se marcaron recepciones reales para comprobarla ni se eliminaron pagos.
- 111 pruebas locales aprobadas y una integración Supabase omitida. Cobertura nueva: preparación previa obligatoria, fecha/actor del servidor, aislamiento de roles y espacios, semanas independientes, rechazo de contrato, reenvíos/versiones, corrección de marca y protección de ajustes recibidos. Se generó/reabrió XLSX con estado/fecha y se comprobó que la recepción no altera los totales.
- Seis pruebas Playwright aprobadas en escritorio/móvil: pendientes/recibidas/todas, preparación bloqueada al recibir, revisión y demostración de solo lectura, navegación responsive y preparación semanal/mensual existente. No se marcaron recepciones reales ni se enviaron documentos o pagos para probar.

## Actualización: filtros rápidos de Turnos — 17 de diciembre de 2026

- Filtros combinables por tipo configurado y por días (todos, lunes a viernes, sábado/domingo), persistidos en la URL. La consulta de turnos filtra en servidor con intervalos de America/Santiago; no requiere migraciones. La cuadrícula/agenda, subtotales y selección múltiple respetan los filtros; el Excel semanal conserva su alcance de semana completa.
- Dos pruebas unitarias aprobadas: combinación de tipo/día, diferencia entre fecha UTC y Chile, fines de semana mensuales y duración de 47 horas al adelantar el reloj. Pruebas Playwright aprobadas en escritorio y móvil para combinación/limpieza/persistencia, vistas día/mes/cuadrícula, navegación y asistencia múltiple. Tipos, lint y build verificados antes de publicar.
- Consulta remota de solo lectura (`HEAD`, sin recuperar registros) aceptada por Supabase con el filtro de fechas. No se modificaron turnos ni asistencias para probar los botones.

## Actualización: asistencia múltiple — 5 de diciembre de 2026

- Mejora posterior: selección de varias fechas de la semana o período mensual, agrupación por trabajador, búsqueda, selección por persona y de todos los visibles, filtros opcionales y selección persistente con aviso de filas ocultas. Cuatro pruebas de navegador aprobadas (flujo y navegación en escritorio/móvil), tipos, lint y build correctos; capturas de selección y revisión inspeccionadas. Reutiliza la migración 16, sin cambios nuevos de base de datos. La migración 16 ya se verificó disponible en Supabase, con acceso anónimo rechazado; no se marcaron asistencias reales para comprobar la interfaz.
- Migración nueva `202612050016_bulk_attendance.sql` aplicada en PostgreSQL embebido de pruebas; tipos generados desde el catálogo migrado. Pendiente de aplicación y verificación en Supabase remoto; no se modificaron asistencias reales.
- 105 pruebas locales aprobadas, una integración Supabase omitida por falta de entorno de prueba. La selección múltiple cubre transacción completa o reversión, notas, auditoría, versiones, reenvíos, duplicados, límites, futuros, cancelados y permisos entre espacios y roles. No se simularon solicitudes concurrentes en un PostgreSQL remoto.
- 38 pruebas Playwright aprobadas en escritorio y móvil, incluida selección, revisión, reinicio al cambiar fecha y demostración de solo lectura. Lint y build de producción con TypeScript correctos. Capturas locales en `artifacts/asistencia-multiple-*.png` (no publicadas).
- Actualización compatible de Next.js y eslint-config-next de 16.4.3 a 16.4.6 tras el aviso del build, y cross-spawn a la versión corregida del lockfile. [Aviso oficial de Next.js](https://github.com/vercel/next.js/security/advisories/GHSA-f3mh-rxg3-f5g2). La auditoría npm posterior registra 14 avisos moderados, sin avisos altos ni críticos; no se aplicaron cambios incompatibles con `audit fix --force`.

Los apartados siguientes conservan el resultado histórico de la entrega inicial.

Fecha: 1 de noviembre de 2026. Entorno: Windows, Node.js 24.15.0. No había repositorio ni código previo, `.env.local`, Docker o plataforma Supabase conectada.

Actualización posterior: se recibieron credenciales, se configuró `.env.local` y se verificaron consultas reales de solo lectura a REST, Auth y Storage. Los resultados y pendientes actuales están en [SUPABASE_ESTADO.md](SUPABASE_ESTADO.md). Las limitaciones indicadas abajo corresponden a las pruebas completas, que todavía no se han ejecutado contra el backend remoto.

## Controles locales ejecutados

| Control | Resultado |
| --- | --- |
| Generación desde PostgreSQL migrado: `node scripts/generate-types.mjs` | Correcto; las diez migraciones se aplicaron en una base embebida vacía |
| `npm run typecheck` | Correcto, TypeScript estricto |
| `npm run lint` | Correcto, sin errores ni advertencias |
| `npm test` | 46 pruebas aprobadas; una prueba Supabase real omitida por configuración externa |
| `npm run test:e2e` | 14 pruebas aprobadas, escritorio y móvil Chromium |
| `npm run build` | Correcto, build de producción de Next.js 16.4.3 |
| `npm audit --omit=dev` | Cero vulnerabilidades de producción reportadas |
| Revisión visual | Capturas de calendario en escritorio y agenda móvil inspeccionadas; sin desbordamiento de página en los tamaños probados |

Las pruebas cubren validación de imágenes/cuerpos HTTP, períodos y cambios de horario chilenos, copias/repeticiones, turnos nocturnos y consecutivos, restricciones de superposición, lotes atómicos e idempotentes, ausencias, trabajadores sin cuenta, vinculación repetida, privacidad, administrador único, desactivación con claims previos, permisos de tareas/evidencias, moderación de bitácora, versiones y auditoría. El seed SQL opcional se ejecutó en una base embebida de prueba y rechazó una segunda carga.

Las pruebas de navegador cubren acceso cerrado sin configurar backend, navegación, vistas del calendario, detalle accesible de tareas, demostración de solo lectura, persistencia del tema, manifest/iconos, caché exclusivamente pública y respaldo sin conexión.

## No ejecutado contra servicios reales

- Auth/GoTrue, entrega de invitaciones y SMTP.
- Supabase REST, Storage y firmas de archivos como servicios HTTP reales.
- Realtime conectado a Supabase.
- Solicitudes simultáneas desde conexiones PostgreSQL independientes. El aislamiento, los bloqueos y la exclusión están implementados; el test multiconexión está preparado en `tests/supabase.live.test.ts` y se omitió.
- Instalación física Android/iOS, Safari/WebKit y transición de actualización entre dos despliegues.
- Migración de una base remota existente o despliegue público.

PGlite ejecutó las migraciones y RLS reales con roles/claims de prueba y tablas que representan el contrato SQL de Auth/Storage. Eso valida la lógica SQL, pero no reemplaza las integraciones indicadas. Las pruebas de navegador usaron demostración, no una sesión autenticada contra Supabase.

## Pendientes externos para operar

1. Crear/conectar Supabase, aplicar migraciones y completar `.env.local`.
2. Deshabilitar signup público, configurar SMTP, URL de la aplicación, redirecciones y plantillas.
3. Crear/verificar la cuenta personal del administrador y ejecutar el bootstrap.
4. Ejecutar en un entorno de prueba la integración real, invitar a un trabajador y verificar ambos roles.
5. Validar archivos, Realtime e instalación/actualización PWA en los dispositivos de uso.

Las instrucciones exactas están en el README. No se crearon cuentas externas ni se modificaron bases existentes. El árbol de herramientas de desarrollo conserva 16 avisos moderados de dependencias transitivas; no afectan al resultado del audit de producción y requieren revisar la compatibilidad de la actualización de esas herramientas.
