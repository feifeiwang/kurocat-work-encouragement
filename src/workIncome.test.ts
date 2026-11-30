import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_WORK_INCOME_SETTINGS,
  PURCHASE_CATALOG,
  calculateWorkIncome,
  formatDuration,
  formatMoney,
  formatQuantity,
  getDailyWorkHours,
  getDailyWorkSeconds,
  getFormDailyWorkHours,
  getIncomePreview,
  getPurchaseQuantity,
  getWorkIncomeRates,
  getWorkIncomeValidationError,
  normalizeWorkIncomeSettings,
  parseTimeInput,
  pickPurchaseItem,
  type PurchaseItem,
} from './workIncome.js';

const at = (time: string) => new Date(`2026-11-28T${time}`);

test('default rates derive from the three configured work periods', () => {
  const rates = getWorkIncomeRates(DEFAULT_WORK_INCOME_SETTINGS);
  assert.equal(getDailyWorkHours(DEFAULT_WORK_INCOME_SETTINGS), 8);
  assert.equal(getDailyWorkSeconds(DEFAULT_WORK_INCOME_SETTINGS), 8 * 3600);
  assert.ok(Math.abs(rates.dailyPay - 10000 / 22) < 1e-10);
  assert.ok(Math.abs(rates.hourlyPay - 10000 / 22 / 8) < 1e-10);
  assert.ok(Math.abs(rates.perSecondPay - 10000 / 22 / 8 / 3600) < 1e-10);
});

test('income accrues across periods but not during the lunch break', () => {
  const morning = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('10:00:00'));
  const nextSecond = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('10:00:01'));
  const lunch = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('12:30:00'));
  const afternoon = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('14:00:00'));
  const almostDone = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('17:00:00'));
  const done = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('18:00:00'));

  assert.equal(morning.status, 'working');
  assert.ok(Math.abs(nextSecond.earned - morning.earned - morning.rates.perSecondPay) < 1e-10);
  assert.ok(Math.abs(lunch.earned - morning.rates.hourlyPay * 3) < 1e-10);
  assert.ok(Math.abs(afternoon.earned - morning.rates.hourlyPay * 4) < 1e-10);
  assert.ok(Math.abs(almostDone.earned - morning.rates.hourlyPay * 7) < 1e-10);
  assert.equal(done.status, 'after');
  assert.equal(done.earned, done.rates.dailyPay);
  assert.equal(done.remainingSeconds, 0);
});

test('before work shows zero income and all disabled periods preserve a safe default', () => {
  const result = calculateWorkIncome(DEFAULT_WORK_INCOME_SETTINGS, at('08:30:00'));
  assert.equal(result.status, 'before');
  assert.equal(result.earned, 0);
  assert.equal(result.remainingSeconds, 8 * 3600);

  const disabledEvening = {
    ...DEFAULT_WORK_INCOME_SETTINGS,
    eveningStartTime: '',
    eveningEndTime: '',
  };
  assert.equal(normalizeWorkIncomeSettings(disabledEvening).eveningStartTime, '');
});

test('evening work supports crossing midnight without counting an already finished night', () => {
  const settings = {
    ...DEFAULT_WORK_INCOME_SETTINGS,
    morningStartTime: '',
    morningEndTime: '',
    afternoonStartTime: '',
    afternoonEndTime: '',
    eveningStartTime: '22:00',
    eveningEndTime: '06:00',
  };
  const overnight = calculateWorkIncome(settings, at('02:00:00'));
  assert.equal(overnight.status, 'working');
  assert.equal(overnight.remainingSeconds, 4 * 3600);
  assert.ok(Math.abs(overnight.earned - overnight.rates.hourlyPay * 4) < 1e-10);
  assert.equal(calculateWorkIncome(settings, at('07:00:00')).earned, 0);
  assert.equal(calculateWorkIncome(settings, at('21:00:00')).earned, 0);
  assert.equal(calculateWorkIncome(settings, at('23:00:00')).earned, calculateWorkIncome(settings, at('23:00:00')).rates.hourlyPay);
});

test('three-period validation rejects incomplete, equal, overlapping and unordered schedules', () => {
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, eveningStartTime: '20:00' }), 'time');
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, eveningStartTime: '20:00', eveningEndTime: '20:00' }), 'time');
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, afternoonStartTime: '11:00' }), 'schedule');
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, morningStartTime: '14:00', morningEndTime: '15:00' }), 'schedule');
  assert.equal(getWorkIncomeValidationError({ ...DEFAULT_WORK_INCOME_SETTINGS, morningStartTime: '', morningEndTime: '', afternoonStartTime: '', afternoonEndTime: '', eveningStartTime: '', eveningEndTime: '' }), 'schedule');
  assert.equal(getWorkIncomeValidationError(DEFAULT_WORK_INCOME_SETTINGS), null);
});

test('invalid and missing settings are normalized safely', () => {
  const normalized = normalizeWorkIncomeSettings({
    monthlySalary: Number.NaN,
    monthlyWorkDays: 0,
    morningStartTime: 'broken',
    morningEndTime: '',
  });
  assert.equal(normalized.monthlySalary, DEFAULT_WORK_INCOME_SETTINGS.monthlySalary);
  assert.equal(normalized.monthlyWorkDays, DEFAULT_WORK_INCOME_SETTINGS.monthlyWorkDays);
  assert.equal(normalized.morningStartTime, '09:00');
  assert.equal(normalized.morningEndTime, '12:00');
  assert.equal(normalized.afternoonEndTime, '18:00');
  assert.equal(getWorkIncomeRates({ ...DEFAULT_WORK_INCOME_SETTINGS, monthlySalary: 8800 }).hourlyPay, 50);
});

test('formatters keep four currency decimals and one-decimal purchases', () => {
  assert.equal(formatMoney(12.3), '¥12.3000');
  assert.equal(formatDuration(3661), '01:01:01');
  assert.equal(formatQuantity(2.97774), '3.0');
  assert.equal(formatQuantity(0.04), '0.0');
  assert.equal(formatQuantity(1.25), '1.3');
  assert.equal(formatQuantity(Number.NaN), '0.0');
  const bicycle = PURCHASE_CATALOG.find((item) => item.id === 'bicycle')!;
  assert.equal(getPurchaseQuantity(4, bicycle), 0.005);
});

test('random catalogue handles both boundaries', () => {
  assert.equal(pickPurchaseItem(100, () => 0)?.id, PURCHASE_CATALOG[0].id);
  assert.equal(pickPurchaseItem(100, () => 0.999999)?.id, PURCHASE_CATALOG.at(-1)!.id);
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

test('catalogue includes the customised purchases and excludes removed memberships', () => {
  const ids = new Set(PURCHASE_CATALOG.map((item) => item.id));
  for (const id of [
    'lamp', 'crab', 'phone', 'printer', 'keyboard_mouse',
    'video_month', 'music_month', 'cloud_month', 'ai_month',
    'hotpot', 'power_bank', 'monitor', 'laptop', 'desk_chair',
    'gym_month', 'oriental_leaf_tea', 'xiaomi_band', 'rice_bag',
    'iphone', 'gasoline', 'electric_toothbrush', 'tea_leaf', 'potato_chips',
  ]) {
    assert.ok(ids.has(id), `missing catalogue item: ${id}`);
  }
  for (const id of ['ebook_month', 'design_month', 'translate_month']) {
    assert.ok(!ids.has(id), `removed catalogue item is still present: ${id}`);
  }

  const expectedPrices: Record<string, number> = {
    fried_chicken: 39,
    milk_tea: 12,
    oriental_leaf_tea: 5,
    gasoline: 400,
    lamp: 140,
    crab: 39,
    phone: 2999,
    iphone: 6999,
    xiaomi_band: 199,
    electric_toothbrush: 199,
    ai_month: 140,
    hotpot: 180,
    ice_cream: 9,
    fruit: 19,
    rice_bag: 29.9,
    potato_chips: 9.9,
    tea_leaf: 499,
    laptop: 7999,
    tablet: 2999,
    desk: 599,
    router: 199,
    hard_drive: 699,
  };
  for (const [id, price] of Object.entries(expectedPrices)) {
    assert.equal(PURCHASE_CATALOG.find((item) => item.id === id)?.price, price);
  }
});

test('hand-typed clock values resolve to a canonical HH:MM', () => {
  assert.equal(parseTimeInput('9:30'), '09:30');
  assert.equal(parseTimeInput('09:30'), '09:30');
  assert.equal(parseTimeInput('0930'), '09:30');
  assert.equal(parseTimeInput('930'), '09:30');
  assert.equal(parseTimeInput('9'), '09:00');
  assert.equal(parseTimeInput('9:5'), '09:05');
  assert.equal(parseTimeInput(' 13:00 '), '13:00');
  assert.equal(parseTimeInput('24:00'), '');
  assert.equal(parseTimeInput('12:75'), '');
  assert.equal(parseTimeInput('93000'), '');
  assert.equal(parseTimeInput(''), '');
  assert.equal(parseTimeInput('   '), '');
  assert.equal(parseTimeInput(undefined), '');
});

test('total hours are the sum of the entered periods, never a fixed eight-hour day', () => {
  const settings = {
    ...DEFAULT_WORK_INCOME_SETTINGS,
    morningStartTime: '08:30',
    morningEndTime: '12:00',
    afternoonStartTime: '14:00',
    afternoonEndTime: '17:30',
    eveningStartTime: '19:00',
    eveningEndTime: '21:30',
  };
  assert.equal(getDailyWorkHours(settings), 9.5);
  assert.equal(getDailyWorkSeconds(settings), 9.5 * 3600);
  const rates = getWorkIncomeRates(settings);
  assert.ok(Math.abs(rates.hourlyPay - 10000 / 22 / 9.5) < 1e-10);
  assert.equal(getWorkIncomeValidationError(settings), null);

  const shortDay = { ...settings, morningStartTime: '10:00', morningEndTime: '12:00', afternoonStartTime: '', afternoonEndTime: '', eveningStartTime: '', eveningEndTime: '' };
  assert.equal(getDailyWorkHours(shortDay), 2);
});

test('the settings preview counts only what is typed instead of padding to the defaults', () => {
  assert.equal(getFormDailyWorkHours({ morningStartTime: '09:00', morningEndTime: '17:00' }), 8);
  assert.equal(getFormDailyWorkHours({ morningStartTime: '09:00', morningEndTime: '' }), 0);
  assert.equal(getFormDailyWorkHours({ morningStartTime: '9', morningEndTime: '1230' }), 3.5);

  const preview = getIncomePreview({ monthlySalary: 9000, monthlyWorkDays: 20, morningStartTime: '10:00', morningEndTime: '12:30' });
  assert.equal(preview.totalHours, 2.5);
  assert.ok(Math.abs(preview.dailyPay - 450) < 1e-10);
  assert.ok(Math.abs(preview.hourlyPay - 180) < 1e-10);
});

test('legacy single-shift settings migrate into editable periods', () => {
  const migrated = normalizeWorkIncomeSettings({
    monthlySalary: 8800,
    monthlyWorkDays: 23,
    dailyWorkHours: 8,
    workStartTime: '09:00',
    workEndTime: '17:00',
  });
  assert.equal(migrated.morningStartTime, '09:00');
  assert.equal(migrated.morningEndTime, '12:00');
  assert.equal(migrated.afternoonStartTime, '12:00');
  assert.equal(migrated.afternoonEndTime, '17:00');
  assert.equal(migrated.eveningStartTime, '');
  assert.equal(getDailyWorkHours(migrated), 8);

  const eveningOnly = normalizeWorkIncomeSettings({ workStartTime: '19:00', workEndTime: '22:00' });
  assert.equal(eveningOnly.morningStartTime, '');
  assert.equal(eveningOnly.eveningStartTime, '19:00');
  assert.equal(getDailyWorkHours(eveningOnly), 3);

  const overnight = normalizeWorkIncomeSettings({ workStartTime: '20:00', workEndTime: '02:00' });
  assert.equal(getDailyWorkHours(overnight), 6);

  // The old paid-hours number trims a longer window instead of paying for the whole span.
  const trimmed = normalizeWorkIncomeSettings({ dailyWorkHours: 8, workStartTime: '09:00', workEndTime: '21:00' });
  assert.equal(getDailyWorkHours(trimmed), 8);
  assert.equal(trimmed.afternoonEndTime, '17:00');

  // Once the split fields exist they win over the legacy pair.
  const explicit = normalizeWorkIncomeSettings({
    workStartTime: '09:00',
    workEndTime: '17:00',
    morningStartTime: '08:00',
    morningEndTime: '11:30',
    afternoonStartTime: '',
    afternoonEndTime: '',
    eveningStartTime: '',
    eveningEndTime: '',
  });
  assert.equal(getDailyWorkHours(explicit), 3.5);
});
