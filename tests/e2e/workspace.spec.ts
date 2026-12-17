import { test, expect } from '@playwright/test';
test('boletas recibidas se separan de pendientes y la demo permite revisar sin guardar', async ({
  page,
}) => {
  await page.goto('/demo/pagos?date=2026-11-02');
  const filters = page.getByRole('navigation', {
    name: 'Filtrar recepción de boletas',
    exact: true,
  });
  const camila = page.getByRole('region', { name: 'Pago de Camila Rojas', exact: true });
  const valentina = page.getByRole('region', { name: 'Pago de Valentina Soto', exact: true });
  await expect(camila).toBeVisible();
  await expect(valentina).toHaveCount(0);
  await filters.getByRole('link', { name: 'Recibidas', exact: true }).click();
  await expect(valentina).toBeVisible();
  await expect(camila).toHaveCount(0);
  await expect(
    valentina.getByRole('button', { name: 'Preparar pago', exact: true }),
  ).toBeDisabled();
  await valentina.getByRole('button', { name: 'Volver a pendientes', exact: true }).click();
  await valentina
    .getByRole('button', { name: 'Confirmar vuelta a pendientes', exact: true })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await expect(valentina).toBeVisible();
  await filters.getByRole('link', { name: 'Todas', exact: true }).click();
  await expect(camila).toBeVisible();
  await expect(valentina).toBeVisible();
  await filters.getByRole('link', { name: 'Pendientes de recibir', exact: true }).click();
  await expect(valentina).toHaveCount(0);
  await camila.getByRole('button', { name: 'Marcar boleta recibida', exact: true }).click();
  await camila.getByRole('button', { name: 'Confirmar recepción', exact: true }).click();
  await expect(camila).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    filters.getByRole('link', { name: 'Pendientes de recibir', exact: true }),
  ).toHaveAttribute('aria-current', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});
test('filtros rápidos combinan tipo y días, conservan selección y se limpian', async ({ page }) => {
  await page.goto('/demo/turnos?date=2020-11-02&mode=grid');
  const types = page.getByRole('navigation', { name: 'Filtro rápido por tipo', exact: true });
  const days = page.getByRole('navigation', { name: 'Filtro rápido por días', exact: true });
  await types.getByRole('link', { name: 'Tarde', exact: true }).click();
  await expect(types.getByRole('link', { name: 'Tarde', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(page.getByLabel('Filtrar tipo de turno')).toHaveValue(
    '00000000-0000-4000-8000-000000000201',
  );
  const shifts = page.locator('table.calendar button.shift');
  expect(await shifts.count()).toBeGreaterThan(0);
  for (const text of await shifts.allTextContents()) expect(text).toContain('Tarde');
  await days.getByRole('link', { name: 'Fin de semana', exact: true }).click();
  await expect(page).toHaveURL(/days=weekend/);
  await expect(types.getByRole('link', { name: 'Tarde', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(page.locator('table.calendar th')).toHaveCount(3);
  await expect(shifts).toHaveCount(0);
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  await expect(page).toHaveURL(/days=weekend/);
  await types.getByRole('link', { name: 'Todos los tipos', exact: true }).click();
  await expect(shifts).toHaveCount(1);
  await expect(shifts.first()).toContainText('09:00');
  await page.reload();
  await expect(days.getByRole('link', { name: 'Fin de semana', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.getByRole('link', { name: 'Limpiar', exact: true }).click();
  await expect(page.locator('table.calendar th')).toHaveCount(8);
  await expect(days.getByRole('link', { name: 'Todos los días', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await days.getByRole('link', { name: 'Lunes a viernes', exact: true }).click();
  await expect(page.locator('table.calendar th')).toHaveCount(6);
  await days.getByRole('link', { name: 'Fin de semana', exact: true }).click();
  await expect(days.getByRole('link', { name: 'Fin de semana', exact: true })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await page.getByRole('link', { name: 'Día', exact: true }).click();
  await expect(
    page.getByText('Este día está fuera del filtro seleccionado', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Ver semana filtrada', exact: true }).click();
  await page.getByRole('link', { name: 'Mes', exact: true }).click();
  await expect(page.locator('.monthgrid .monthday')).toHaveCount(42);
  await expect(page.getByText('Fuera del filtro', { exact: true })).toHaveCount(30);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});
test('asistencia múltiple selecciona distintas fechas y trabajadores conservando los filtros', async ({
  page,
}) => {
  await page.goto('/demo/turnos?date=2020-11-02&mode=day');
  await page.getByRole('button', { name: 'Marcar asistencia múltiple', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByRole('heading', { name: 'Asistencia múltiple', exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Revisar selección', exact: true }),
  ).toBeDisabled();
  const camila = dialog.getByRole('region', { name: 'Turnos de Camila Rojas', exact: true });
  const checkboxes = camila.getByRole('checkbox');
  expect(await checkboxes.count()).toBeGreaterThan(1);
  await checkboxes.nth(0).check();
  await checkboxes.nth(1).check();
  await expect(dialog.getByText('2 turnos seleccionados', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Revisar selección', exact: true }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await expect(dialog.getByRole('listitem').nth(0)).toContainText(/lun/i);
  await expect(dialog.getByRole('listitem').nth(1)).toContainText(/mar/i);
  await dialog.getByRole('button', { name: 'Confirmar que asistieron', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Volver a seleccionar', exact: true }).click();
  await dialog.getByRole('button', { name: 'Quitar selección', exact: true }).click();
  await expect(
    dialog.getByRole('button', { name: 'Revisar selección', exact: true }),
  ).toBeDisabled();
  await camila.getByRole('button', { name: 'Seleccionar 5 turnos', exact: true }).click();
  await expect(dialog.getByText('5 turnos seleccionados', { exact: true })).toBeVisible();
  await camila.getByRole('button', { name: 'Quitar turnos', exact: true }).click();
  await expect(dialog.getByText('0 turnos seleccionados', { exact: true })).toBeVisible();
  await dialog.getByLabel('Buscar en la selección').fill('Camila');
  await dialog.getByRole('button', { name: 'Seleccionar todos los visibles', exact: true }).click();
  await expect(dialog.getByText('5 turnos seleccionados', { exact: true })).toBeVisible();
  await dialog.getByLabel('Buscar en la selección').fill('Matías');
  await expect(dialog.getByText(/5 seleccionados están fuera del filtro actual/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Seleccionar todos los visibles', exact: true }).click();
  await expect(dialog.getByText('10 turnos seleccionados', { exact: true })).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Revisar selección', exact: true }),
  ).toBeEnabled();
  await dialog.getByText('Filtrar por fecha o estado', { exact: true }).click();
  await dialog.getByLabel('Desde', { exact: true }).fill('2020-11-06');
  await expect(dialog.getByText('10 turnos seleccionados', { exact: true })).toBeVisible();
  await dialog
    .getByRole('combobox', { name: 'Estado de asistencia', exact: true })
    .selectOption('absent');
  await expect(
    dialog.getByText(
      'No hay turnos que coincidan. Cambia los filtros o el período del calendario.',
      {
        exact: true,
      },
    ),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Revisar selección', exact: true }).click();
  await expect(dialog.getByRole('listitem')).toHaveCount(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
});
test('equipo separa activos e inactivos y ofrece acciones protegidas por trabajador', async ({
  page,
}) => {
  await page.goto('/demo/equipo?date=2026-11-02');
  await expect(page.getByRole('link', { name: 'Activos', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const worker = page.getByRole('region', { name: 'Camila Rojas', exact: true });
  await expect(worker).toBeVisible();
  await worker.getByRole('button', { name: 'Desactivar trabajador', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await worker.getByRole('button', { name: 'Eliminar trabajador', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirmar eliminación' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Inactivos', exact: true }).click();
  await expect(page).toHaveURL(/active=false/);
  await expect(page.getByRole('link', { name: 'Inactivos', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    page.getByText('No hay trabajadores inactivos en esta consulta', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('Buscar trabajador').fill('Camila');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page).toHaveURL(/active=false/);
  await expect(page.getByRole('region', { name: 'Camila Rojas', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Activos', exact: true }).click();
  await expect(worker).toBeVisible();
});
test('el ingreso admite contraseñas existentes de menos de doce caracteres', async ({ page }) => {
  await page.goto('/acceso');
  await page.getByText('Usar contraseña de mi cuenta', { exact: true }).click();
  const password = page.getByLabel('Contraseña', { exact: true });
  await password.fill('ocho1234');
  expect(await password.evaluate((input: HTMLInputElement) => input.validity.tooShort)).toBe(false);
  await expect(page.getByRole('button', { name: 'Olvidé mi contraseña' })).toBeVisible();
});
test('la recuperación sin enlace no permite cambiar una contraseña', async ({ page }) => {
  await page.goto('/restablecer-contrasena');
  await expect(page.getByRole('heading', { name: 'Restablecer contraseña' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Abre el enlace de recuperación');
  await expect(page.getByRole('button', { name: 'Guardar nueva contraseña' })).toHaveCount(0);
});
test('un enlace de recuperación dirigido al inicio se lleva a la pantalla correcta y limpia sus tokens', async ({
  page,
}) => {
  await page.route('**/auth/v1/**', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'invalid_token', msg: 'Test token' }),
    }),
  );
  await page.goto('/#type=recovery&access_token=test-only-invalid&refresh_token=test-only-invalid');
  await expect(page.getByRole('heading', { name: 'Restablecer contraseña' })).toBeVisible();
  await expect.poll(() => new URL(page.url()).hash).toBe('');
  await expect(page.getByRole('button', { name: 'Guardar nueva contraseña' })).toHaveCount(0);
});
test('acceso cerrado y sin registro público', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/acceso/);
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await expect(page.getByText('Sin registro público.')).toBeVisible();
});
test('navegación operativa responsive sin desbordamiento de página', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const view of [
    '',
    'turnos',
    'tareas',
    'bitacora',
    'equipo',
    'pagos',
    'configuracion',
    'mas',
  ]) {
    await page.goto(`/demo/${view}?date=2026-11-02`);
    await expect(page.getByText('Demostración · solo lectura.', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const size = await page.evaluate(() => ({
      width: innerWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    expect(size.scroll, view).toBeLessThanOrEqual(size.width + 1);
    if (view === 'turnos')
      await page.screenshot({
        path: `artifacts/calendario-${info.project.name}.png`,
        fullPage: true,
      });
  }
  expect(errors).toEqual([]);
});
test('calendario permite navegar y consultar día, mes y cuadrícula', async ({ page }) => {
  await page.goto('/demo/turnos?date=2026-11-02');
  await page.getByRole('link', { name: 'Día', exact: true }).click();
  await expect(page).toHaveURL(/mode=day/);
  await expect(page.getByRole('heading', { name: /lunes,? 2 de noviembre/i })).toBeVisible();
  await page.getByRole('link', { name: 'Mes', exact: true }).click();
  await expect(page.locator('.monthgrid')).toBeVisible();
  await page.getByRole('link', { name: 'Cuadrícula', exact: true }).click();
  await expect(page.locator('table.calendar')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: /Equipo/ })).toBeVisible();
});
test('demostración no presenta mutaciones ficticias como guardadas', async ({ page }) => {
  await page.goto('/demo/turnos?date=2026-11-02');
  await page.getByRole('button', { name: 'Nuevo turno', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('el detalle ofrece eliminar turno y la demostración impide borrados', async ({ page }) => {
  await page.goto('/demo/turnos?date=2026-11-02&mode=grid');
  await page.locator('button.shift').first().click();
  await page.getByRole('button', { name: 'Eliminar turno', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar eliminación' })).toHaveCount(0);
  await expect(page.getByRole('dialog')).toBeVisible();
});
test('asistencia diaria, Excel y borrado de observaciones están disponibles y la demo no guarda', async ({
  page,
}) => {
  await page.goto('/demo/turnos?date=2020-11-02&mode=day');
  await expect(page.getByRole('button', { name: 'Excel semanal de asistencia' })).toBeVisible();
  await page.locator('button.shift').first().click();
  await expect(
    page.getByRole('heading', { name: 'Asistencia del turno', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Resultado de asistencia').selectOption('present');
  await page.getByRole('button', { name: 'Guardar asistencia', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await page.goto('/demo/bitacora?date=2020-11-02');
  await page.locator('a.panel.note').first().click();
  await page.getByRole('button', { name: 'Eliminar observación', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
});
test('Excel requiere sesión y no devuelve información privada sin autenticar', async ({
  request,
}) => {
  const result = await request.get('/api/reports/attendance?week=2020-11-02');
  expect(result.status()).toBe(401);
  expect(result.headers()['cache-control']).toContain('no-store');
});
test('pagos muestra tarifas líquidas, HE manuales y contratos sin guardar datos ficticios', async ({
  page,
}) => {
  await page.goto('/demo/pagos?date=2026-11-02');
  await expect(
    page.getByRole('heading', { name: 'Preparación de pagos', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('$28.500 líquidos por día', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver tasa SII', exact: true })).toHaveAttribute(
    'href',
    'https://www.sii.cl/destacados/boletas_honorarios/index.html',
  );
  await page.getByRole('button', { name: 'Preparar pago', exact: true }).first().click();
  await expect(page.getByLabel('Cantidad de horas extra')).toBeVisible();
  await page.getByLabel('Cantidad de horas extra').fill('0');
  await page.getByRole('button', { name: '+30 min', exact: true }).click();
  await expect(page.getByLabel('Cantidad de horas extra')).toHaveValue('0:30');
  await page.getByRole('button', { name: 'Guardar preparación de pago', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('link', { name: 'Contratos · mensual', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Contratos · sueldo mensual y anticipo' }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Ingresar sueldo mensual', exact: true }).first().click();
  await expect(page.getByLabel('Sueldo líquido total del mes (CLP, incluye HE)')).toBeVisible();
});
test('planilla de pagos rechaza descargas sin sesión', async ({ request }) => {
  const response = await request.get('/api/reports/payments?week=2026-11-02&issueDate=2026-11-03');
  expect(response.status()).toBe(401);
  expect(response.headers()['cache-control']).toContain('no-store');
});
test('planilla mensual exige sesión y usa respuesta privada', async ({ request }) => {
  const r = await request.get('/api/reports/contracts?month=2026-11-01');
  expect(r.status()).toBe(401);
  expect(r.headers()['cache-control']).toContain('no-store');
});
test('tareas con detalle accesible y tablero', async ({ page }) => {
  await page.goto('/demo/tareas?date=2026-11-02');
  await page.getByRole('link', { name: /Preparar despacho de primera ruta/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Comentarios' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Tablero', exact: true }).click();
  await expect(page.locator('.boardcol')).toHaveCount(4);
});
test('administradores muestra el alcance de permisos y exige confirmación explícita', async ({
  page,
}) => {
  await page.goto('/demo/configuracion');
  await expect(
    page.getByRole('heading', { name: 'Espacios independientes', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Nombre del nuevo administrador').fill('Administrador de prueba');
  await page.getByLabel('Correo de su cuenta').fill('test@example.test');
  const confirm = page.getByRole('checkbox', { name: /Confirmo que esta persona/ });
  await expect(confirm).not.toBeChecked();
  await confirm.check();
  await page.getByRole('button', { name: 'Agregar administrador', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Demostración de solo lectura.' }),
  ).toBeVisible();
});
test('tema persiste y la PWA no almacena respuestas operativas', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/demo/configuracion');
  await page.getByLabel('Tema visual').selectOption('dark');
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const urls: string[] = [];
    for (const k of keys) {
      for (const r of await (await caches.open(k)).keys()) urls.push(new URL(r.url).pathname);
    }
    return urls;
  });
  expect(cached).toContain('/offline.html');
  expect(cached.every((x) => x === '/offline.html' || x.startsWith('/icons/'))).toBe(true);
  const manifest = await context.request.get('/manifest.webmanifest');
  expect((await manifest.json()).display).toBe('standalone');
  for (const size of [192, 512])
    expect((await context.request.get(`/icons/jet-${size}.png`)).ok()).toBe(true);
  expect(errors).toEqual([]);
});
test('sin conexión muestra aviso y navegación segura de respaldo', async ({ page, context }) => {
  await page.goto('/demo');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await expect(page.getByText(/Sin conexión. Necesitas internet/)).toBeVisible();
  await page.goto('/demo/turnos');
  await expect(page.getByRole('heading', { name: 'Sin conexión', exact: true })).toBeVisible();
  await context.setOffline(false);
});
