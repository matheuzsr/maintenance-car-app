import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

const api = process.env.E2E_API_URL ?? 'http://localhost:3100';
const timestamp = new Date(Date.now() - 60_000).toISOString();

test('registers, keeps a session, and shows recent history and consolidated costs', async ({
  page,
  request,
}) => {
  const email = `e2e-${randomUUID()}@example.test`;
  const password = 'test-garage-39517';
  await page.goto('/status');
  await expect(
    page.getByRole('status').filter({ hasText: 'A API está acessível.' }),
  ).toBeVisible();

  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/login');
  await expect(page.locator('#email')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.goto('/register');
  await expect(page.locator('#name')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#name').fill('Motorista de teste');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/vehicles\/new$/);

  await page.locator('#nickname').fill('Primeiro carro');
  await page.locator('#brand').fill('Fiat');
  await page.locator('#model').fill('Uno');
  await page.locator('#year').fill('2018');
  await page.locator('#odometer').fill('10000');
  await page
    .locator('main form')
    .getByRole('button', { name: /cadastrar|salvar/i })
    .click();
  await expect(page).toHaveURL(/\/vehicles\/[\da-f-]{36}$/);
  const firstVehicle = new URL(page.url()).pathname.split('/').at(-1)!;

  await page.reload();
  await page
    .locator(`main a[href="/vehicles/${firstVehicle}/odometer"]`)
    .click();
  await page.locator('#reading').fill('10001');
  await page.getByRole('button', { name: 'Registrar leitura' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Quilometragem atualizada.' }),
  ).toBeVisible();

  const login = await request.post(`${api}/api/v1/auth/login`, {
    data: { email, password },
  });
  expect(login.ok()).toBeTruthy();
  const { accessToken } = (await login.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  async function create(path: string, data: object): Promise<string> {
    const response = await request.post(`${api}/api/v1${path}`, {
      headers,
      data,
    });
    expect(response.status(), await response.text()).toBe(201);
    return ((await response.json()) as { id: string }).id;
  }

  const secondVehicle = await create('/vehicles', {
    nickname: 'Segundo carro',
    brand: 'Ford',
    model: 'Ka',
    year: 2019,
    currentOdometerKm: 20000,
    currentOdometerRecordedAt: timestamp,
  });
  const plan = await create(`/vehicles/${firstVehicle}/maintenance-plans`, {
    name: 'Troca de filtros',
    category: 'FILTERS',
    intervalMonths: 6,
    intervalKm: 5000,
  });
  await page.getByRole('link', { name: 'Agenda', exact: true }).click();
  const agendaItem = page
    .getByRole('article')
    .filter({ hasText: 'Troca de filtros' });
  await expect(agendaItem.locator('.dimensions p')).toHaveCount(2);
  await agendaItem.locator(`a[href$="/${plan}/complete"]`).click();
  await page.locator('#completion-total').fill('100,10');
  await page.getByRole('button', { name: 'Registrar conclusão' }).click();
  await expect(page).toHaveURL(/\/history\/[\da-f-]{36}$/);
  const record = new URL(page.url()).pathname.split('/').at(-1)!;
  await create(`/vehicles/${firstVehicle}/expenses`, {
    category: 'PARTS',
    description: 'Filtro vinculado',
    amount: '20.99',
    incurredAt: timestamp,
    maintenanceRecordId: record,
  });
  await create(`/vehicles/${secondVehicle}/expenses`, {
    category: 'PARTS',
    description: 'Filtro avulso',
    amount: '50.20',
    incurredAt: timestamp,
  });

  await page.getByRole('link', { name: 'Visão geral', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Custo de manutenção' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Troca de filtros' }),
  ).toBeVisible();
  await expect(page.locator('.cost-bars li')).toHaveCount(6);
  await page.getByRole('link', { name: 'Troca de filtros' }).click();
  await expect(page).toHaveURL(new RegExp(`/history/${record}$`));

  await page.getByRole('link', { name: 'Relatórios', exact: true }).click();
  await expect(page.locator('#report-total')).toContainText('100,10');
  await page.locator('#report-scope').click();
  await page.getByRole('option', { name: 'Todos os veículos' }).click();
  await expect(page.locator('#report-total')).toContainText('150,30');
  await expect(page.locator('.report-summary')).toContainText('20,99');

  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const toggle = page.getByRole('button', { name: 'Abrir menu lateral' });
    const sidebar = page.getByRole('dialog', { name: 'Navegação principal' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(
      sidebar.getByRole('link', { name: 'Despesas avulsas' }),
    ).toBeVisible();
    await expect(
      sidebar.getByRole('link', { name: 'Relatórios' }),
    ).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await expect(sidebar).toBeHidden();
    await expect(toggle).toBeFocused();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByRole('button', { name: 'Abrir menu lateral' }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'Preferências' })
    .click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(
    page.getByRole('heading', { name: 'Perfil e preferências' }),
  ).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu lateral' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
});
