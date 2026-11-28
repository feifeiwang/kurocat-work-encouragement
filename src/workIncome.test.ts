import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_WORK_INCOME_SETTINGS,
  PURCHASE_CATALOG,
  calculateWorkIncome,
  formatDuration,
  formatMoney,
  getPurchaseQuantity,
  getShiftDurationHours,
  getWorkIncomeRates,
  getWorkIncomeValidationError,
  normalizeWorkIncomeSettings,
  pickPurchaseItem,
  type PurchaseItem,
} from './workIncome.js';

const at = (time: string) => new Date(`2026-11-28T${time}`);

test('default rates derive from salary, work days and paid hours', () => {
  const rates = getWorkIncomeRates(DEFAULT_WORK_INCOME_SETTINGS);
  assert.ok(Math.abs(rates.dailyPay - 10000 / 22) < 1e-10);
  assert.ok(Math.abs(rates.hourlyPay - 10000 / 22 / 8) < 1e-10);
  assert.ok(Math.abs(rates.perSecondPay - 10000 / 22 / 8 / 3600) < 1e-10);
});

test('income accrues per second and is capped at daily pay', () => {
  const settings = { ...DEFAULT_WORK_INCOME_SETTINGS, workStartTime: '09:00', workEndTime: '18:00', dailyWorkHours: 8 };
  const first = calculateWorkIncome(settings, at('10:00:00'));
  const second = calculateWorkIncome(settings, at('10:00:01'));
  assert.equal(first.status, 'working');
  assert.ok(Math.abs(second.earned - first.earned - first.rates.perSecondPay) < 1e-10);
  assert.equal(calculateWorkIncome(settings, at('17:30:00')).earned, first.rates.dailyPay);
  assert.equal(calculateWorkIncome(settings, at('18:00:00')).status, 'after');
  assert.equal(calculateWorkIncome(settings, at('18:00:00')).remainingSeconds, 0);
});

test('before work shows zero income and a countdown to start', () => {
  const result = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('08:30:00'));
  assert.equal(result.status, 'before');
  assert.equal(result.earned, 0);
  assert.equal(result.remainingSeconds, 1800);
});

test('overnight shifts attribute early morning to the previous start', () => {
  const settings = { ...DEFAULT_WORK_INCOME_SETTINGS, workStartTime: '22:00', workEndTime: '06:00', dailyWorkHours: 8 };
  const result = calculateWorkIncome(settings, at('02:00:00'));
  assert.equal(result.status, 'working');
  assert.equal(result.remainingSeconds, 4 * 3600);
  assert.ok(Math.abs(result.earned - result.rates.hourlyPay * 4) < 1e-10);
});

test('invalid and missing settings are normalized safely', () => {
  assert.equal(getShiftDurationHours({ workStartTime: '09:00', workEndTime: '09:00' }), 24);
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, workStartTime: '09:00', workEndTime: '09:00' }), 'time');
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, dailyWorkHours: 9 }), 'schedule');
  const normalized = normalizeWorkIncomeSettings({ monthlySalary: Number.NaN, monthlyWorkDays: 0, dailyWorkHours: -1 });
  assert.deepEqual(normalized, DEFAULT_WORK_INCOME_SETTINGS);
});

test('formatters keep four currency decimals and fractional purchases', () => {
  assert.equal(formatMoney(12.3), '¥12.3000');
  assert.equal(formatDuration(3661), '01:01:01');
  const bicycle = PURCHASE_CATALOG.find((item) => item.id === 'bicycle')!;
  assert.equal(getPurchaseQuantity(4, bicycle), 0.005);
});

test('random catalogue handles both boundaries', () => {
  assert.equal(pickPurchaseItem(10, () => 0)?.id, PURCHASE_CATALOG[0].id);
  assert.equal(pickPurchaseItem(10, () => 0.999999)?.id, PURCHASE_CATALOG.at(-1)!.id);
});

test('random catalogue excludes quantities below 0.2 and above 8', () => {
  const catalog: PurchaseItem[] = [
    { id: 'too_many', price: 1, nameKey: 'name', unitKey: 'unit' },
    { id: 'fit', price: 10, nameKey: 'name', unitKey: 'unit' },
    { id: 'too_few', price: 100, nameKey: 'name', unitKey: 'unit' },
  ];
  assert.equal(pickPurchaseItem(5, () => 0, catalog)?.id, 'too_many');
  assert.equal(pickPurchaseItem(5, () => 0.999999, catalog)?.id, 'fit');
  assert.equal(pickPurchaseItem(0, () => 0, catalog), null);
  assert.equal(pickPurchaseItem(1.99, () => 0, [catalog[1]]), null);
  assert.equal(pickPurchaseItem(2, () => 0, [catalog[1]])?.id, 'fit');
  assert.equal(pickPurchaseItem(80, () => 0, [catalog[1]])?.id, 'fit');
  assert.equal(pickPurchaseItem(80.01, () => 0, [catalog[1]]), null);
});

test('catalogue includes gadgets and monthly memberships', () => {
  const ids = new Set(PURCHASE_CATALOG.map((item) => item.id));
  for (const id of ['lamp', 'crab', 'phone', 'printer', 'keyboard_mouse', 'video_month', 'music_month', 'cloud_month', 'ai_month']) {
    assert.ok(ids.has(id), `missing catalogue item: ${id}`);
  }
});
