export interface WorkIncomeSettings {
  enabled: boolean;
  monthlySalary: number;
  monthlyWorkDays: number;
  morningStartTime: string;
  morningEndTime: string;
  afternoonStartTime: string;
  afternoonEndTime: string;
  eveningStartTime: string;
  eveningEndTime: string;
}

export interface WorkIncomeRates {
  dailyPay: number;
  hourlyPay: number;
  perSecondPay: number;
}

export type WorkIncomeStatus = 'before' | 'working' | 'after' | 'invalid';

export interface WorkIncomeSnapshot {
  status: WorkIncomeStatus;
  earned: number;
  remainingSeconds: number;
  rates: WorkIncomeRates;
}

export interface PurchaseItem {
  id: string;
  price: number;
  nameKey: string;
  unitKey: string;
}

/** Single-shift fields written by versions before the morning/afternoon/evening split. */
export interface LegacyWorkIncomeFields {
  dailyWorkHours?: number;
  workStartTime?: string;
  workEndTime?: string;
}

/** Anything the income helpers accept: new settings, partial form state, or a legacy single shift. */
export type WorkIncomeInput = Partial<WorkIncomeSettings> & LegacyWorkIncomeFields;

/** Customisable CNY reference prices. Add an entry here to extend the random reward catalogue. */
export const PURCHASE_CATALOG: readonly PurchaseItem[] = [
  { id: 'burger', price: 25, nameKey: 'income.item_burger', unitKey: 'income.unit_piece' },
  { id: 'fried_chicken', price: 39, nameKey: 'income.item_fried_chicken', unitKey: 'income.unit_serving' },
  { id: 'cola', price: 3, nameKey: 'income.item_cola', unitKey: 'income.unit_bottle' },
  { id: 'bicycle', price: 800, nameKey: 'income.item_bicycle', unitKey: 'income.unit_bicycle' },
  { id: 'coffee', price: 18, nameKey: 'income.item_coffee', unitKey: 'income.unit_cup' },
  { id: 'milk_tea', price: 12, nameKey: 'income.item_milk_tea', unitKey: 'income.unit_cup' },
  { id: 'oriental_leaf_tea', price: 5, nameKey: 'income.item_oriental_leaf_tea', unitKey: 'income.unit_bottle' },
  { id: 'movie', price: 45, nameKey: 'income.item_movie', unitKey: 'income.unit_ticket' },
  { id: 'transit', price: 2, nameKey: 'income.item_transit', unitKey: 'income.unit_ride' },
  { id: 'gasoline', price: 400, nameKey: 'income.item_gasoline', unitKey: 'income.unit_box' },
  { id: 'book', price: 40, nameKey: 'income.item_book', unitKey: 'income.unit_book' },
  { id: 'headphones', price: 300, nameKey: 'income.item_headphones', unitKey: 'income.unit_pair' },
  { id: 'cake', price: 28, nameKey: 'income.item_cake', unitKey: 'income.unit_piece' },
  { id: 'avocado', price: 8, nameKey: 'income.item_avocado', unitKey: 'income.unit_piece' },
  { id: 'lamp', price: 140, nameKey: 'income.item_lamp', unitKey: 'income.unit_lamp' },
  { id: 'crab', price: 39, nameKey: 'income.item_crab', unitKey: 'income.unit_crab' },
  { id: 'phone', price: 2999, nameKey: 'income.item_phone', unitKey: 'income.unit_phone' },
  { id: 'iphone', price: 6999, nameKey: 'income.item_iphone', unitKey: 'income.unit_phone' },
  { id: 'printer', price: 900, nameKey: 'income.item_printer', unitKey: 'income.unit_printer' },
  { id: 'keyboard_mouse', price: 199, nameKey: 'income.item_keyboard_mouse', unitKey: 'income.unit_set' },
  { id: 'xiaomi_band', price: 199, nameKey: 'income.item_xiaomi_band', unitKey: 'income.unit_band' },
  { id: 'electric_toothbrush', price: 199, nameKey: 'income.item_electric_toothbrush', unitKey: 'income.unit_toothbrush' },
  { id: 'video_month', price: 25, nameKey: 'income.item_video_month', unitKey: 'income.unit_month' },
  { id: 'music_month', price: 15, nameKey: 'income.item_music_month', unitKey: 'income.unit_month' },
  { id: 'cloud_month', price: 12, nameKey: 'income.item_cloud_month', unitKey: 'income.unit_month' },
  { id: 'ai_month', price: 140, nameKey: 'income.item_ai_month', unitKey: 'income.unit_month' },
  { id: 'gym_month', price: 199, nameKey: 'income.item_gym_month', unitKey: 'income.unit_month' },
  { id: 'breakfast', price: 8, nameKey: 'income.item_breakfast', unitKey: 'income.unit_set' },
  { id: 'hotpot', price: 180, nameKey: 'income.item_hotpot', unitKey: 'income.unit_meal' },
  { id: 'pizza', price: 59, nameKey: 'income.item_pizza', unitKey: 'income.unit_pizza' },
  { id: 'ice_cream', price: 9, nameKey: 'income.item_ice_cream', unitKey: 'income.unit_piece' },
  { id: 'fruit', price: 19, nameKey: 'income.item_fruit', unitKey: 'income.unit_bag' },
  { id: 'rice_bag', price: 29.9, nameKey: 'income.item_rice_bag', unitKey: 'income.unit_bag' },
  { id: 'potato_chips', price: 9.9, nameKey: 'income.item_potato_chips', unitKey: 'income.unit_package' },
  { id: 'tea_leaf', price: 499, nameKey: 'income.item_tea_leaf', unitKey: 'income.unit_jin' },
  { id: 'umbrella', price: 29, nameKey: 'income.item_umbrella', unitKey: 'income.unit_umbrella' },
  { id: 'power_bank', price: 89, nameKey: 'income.item_power_bank', unitKey: 'income.unit_power_bank' },
  { id: 'monitor', price: 1099, nameKey: 'income.item_monitor', unitKey: 'income.unit_monitor' },
  { id: 'laptop', price: 7999, nameKey: 'income.item_laptop', unitKey: 'income.unit_laptop' },
  { id: 'tablet', price: 2999, nameKey: 'income.item_tablet', unitKey: 'income.unit_tablet' },
  { id: 'desk_chair', price: 699, nameKey: 'income.item_desk_chair', unitKey: 'income.unit_chair' },
  { id: 'desk', price: 599, nameKey: 'income.item_desk', unitKey: 'income.unit_desk' },
  { id: 'router', price: 199, nameKey: 'income.item_router', unitKey: 'income.unit_router' },
  { id: 'hard_drive', price: 699, nameKey: 'income.item_hard_drive', unitKey: 'income.unit_drive' },
  { id: 'webcam', price: 249, nameKey: 'income.item_webcam', unitKey: 'income.unit_webcam' },
  { id: 'microphone', price: 299, nameKey: 'income.item_microphone', unitKey: 'income.unit_microphone' },
  { id: 'game', price: 198, nameKey: 'income.item_game', unitKey: 'income.unit_game' },
] as const;

export const PURCHASE_MIN_QUANTITY = 0.2;
export const PURCHASE_MAX_QUANTITY = 8;

export const DEFAULT_WORK_INCOME_SETTINGS: WorkIncomeSettings = {
  enabled: true,
  monthlySalary: 10000,
  monthlyWorkDays: 22,
  morningStartTime: '09:00',
  morningEndTime: '12:00',
  afternoonStartTime: '13:00',
  afternoonEndTime: '18:00',
  eveningStartTime: '',
  eveningEndTime: '',
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const PERIOD_KEYS = ['morning', 'afternoon', 'evening'] as const;

type WorkPeriodName = (typeof PERIOD_KEYS)[number];

interface WorkPeriod {
  name: WorkPeriodName;
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

function composeTime(hours: number, minutes: number): string {
  if (!Number.isInteger(hours) || hours < 0 || hours > 23) return '';
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) return '';
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Tolerant parser for hand-typed clock values so the settings form never fights the user:
 * "9:30", "0930", "930", "9:3", "9" all resolve to a canonical "HH:MM" ("" when unusable).
 */
export function parseTimeInput(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.trim();
  if (!text) return '';
  const separated = text.match(/^(\d{1,2})\s*[:.hH]\s*(\d{1,2})?$/);
  if (separated) return composeTime(Number(separated[1]), separated[2] === undefined ? 0 : Number(separated[2]));
  const onlyHours = text.match(/^(\d{1,2})$/);
  if (onlyHours) return composeTime(Number(onlyHours[1]), 0);
  const onlyMinutes = text.match(/^(\d{3,4})$/);
  if (onlyMinutes) {
    const digits = onlyMinutes[1];
    return composeTime(Number(digits.slice(0, digits.length - 2)), Number(digits.slice(-2)));
  }
  return '';
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return composeTime(Math.floor(wrapped / 60), wrapped % 60);
}

function periodEndMinutes(start: number, end: number): number {
  return end > start ? end : end + 24 * 60;
}

function normalizePeriod(
  start: unknown,
  end: unknown,
  fallbackStart: string,
  fallbackEnd: string,
): [string, string] {
  // An absent pair (older or partial settings file) keeps the documented default, while an
  // explicitly blank pair is the user's way of saying that period is off.
  if (start === undefined && end === undefined) return [fallbackStart, fallbackEnd];
  const rawStart = typeof start === 'string' ? start.trim() : '';
  const rawEnd = typeof end === 'string' ? end.trim() : '';
  if (!rawStart && !rawEnd) return ['', ''];
  const parsedStart = parseTimeInput(rawStart);
  const parsedEnd = parseTimeInput(rawEnd);
  if (parsedStart && parsedEnd && parsedStart !== parsedEnd) return [parsedStart, parsedEnd];
  return [fallbackStart, fallbackEnd];
}

const PERIOD_FIELD_PAIRS = [
  ['morningStartTime', 'morningEndTime'],
  ['afternoonStartTime', 'afternoonEndTime'],
  ['eveningStartTime', 'eveningEndTime'],
] as const;

/**
 * Converts a pre-split single shift into the three-period layout so an upgraded install keeps the
 * schedule the user already entered instead of silently resetting it. The window is split at noon
 * when it straddles lunch, and an explicit legacy dailyWorkHours trims an over-long window.
 */
function legacyPeriods(raw: WorkIncomeInput): Record<WorkPeriodName, [string, string]> | null {
  const start = parseTimeInput(raw.workStartTime);
  const endText = parseTimeInput(raw.workEndTime);
  if (!start || !endText) return null;
  const startMinutes = timeToMinutes(start);
  const rawEndMinutes = timeToMinutes(endText);
  const overnight = rawEndMinutes <= startMinutes;
  let endMinutes = overnight ? rawEndMinutes + 1440 : rawEndMinutes;
  const cap = raw.dailyWorkHours;
  if (typeof cap === 'number' && Number.isFinite(cap) && cap > 0) {
    endMinutes = Math.min(endMinutes, startMinutes + Math.round(cap * 60));
  }
  if (endMinutes <= startMinutes) return null;
  const canonicalEnd = minutesToTime(endMinutes);
  const periods: Record<WorkPeriodName, [string, string]> = {
    morning: ['', ''],
    afternoon: ['', ''],
    evening: ['', ''],
  };
  if (overnight || startMinutes >= 18 * 60) periods.evening = [start, canonicalEnd];
  else if (startMinutes >= 12 * 60) periods.afternoon = [start, canonicalEnd];
  else if (endMinutes > 12 * 60) {
    periods.morning = [start, '12:00'];
    periods.afternoon = ['12:00', canonicalEnd];
  } else periods.morning = [start, canonicalEnd];
  return periods;
}

function hasPeriodFieldInput(raw: WorkIncomeInput): boolean {
  return PERIOD_FIELD_PAIRS.some(([startKey, endKey]) => String(raw[startKey] ?? '').trim() !== '' || String(raw[endKey] ?? '').trim() !== '');
}

/** Period windows implied by the raw input: typed fields first, then a legacy single shift. */
function resolveFormPeriods(raw: WorkIncomeInput): Array<[string, string]> {
  if (hasPeriodFieldInput(raw)) {
    return PERIOD_FIELD_PAIRS.map(([startKey, endKey]) => [
      parseTimeInput(raw[startKey]),
      parseTimeInput(raw[endKey]),
    ] as [string, string]);
  }
  const legacy = legacyPeriods(raw);
  return legacy ? PERIOD_KEYS.map((name) => legacy[name]) : [];
}

export function getWorkPeriods(settings: WorkIncomeSettings): WorkPeriod[] {
  const periods: WorkPeriod[] = [];
  for (const name of PERIOD_KEYS) {
    const start = settings[`${name}StartTime`];
    const end = settings[`${name}EndTime`];
    if (!start && !end) continue;
    if (!isValidTime(start) || !isValidTime(end) || start === end) continue;
    const startMinutes = timeToMinutes(start);
    const endMinutes = periodEndMinutes(startMinutes, timeToMinutes(end));
    periods.push({ name, start, end, startMinutes, endMinutes });
  }
  return periods;
}

export function getDailyWorkSeconds(raw: WorkIncomeInput): number {
  return getWorkPeriods(normalizeWorkIncomeSettings(raw)).reduce((total, period) => total + (period.endMinutes - period.startMinutes) * 60, 0);
}

export function getDailyWorkHours(raw?: WorkIncomeInput | null): number {
  return getDailyWorkSeconds(raw ?? {}) / 3600;
}

/**
 * Hours counted from whatever the settings form currently holds, with no default padding, so the
 * summary tracks the user's typing instead of sticking at the built-in eight-hour schedule.
 */
export function getFormDailyWorkHours(raw?: WorkIncomeInput | null): number {
  let totalSeconds = 0;
  for (const [start, end] of resolveFormPeriods(raw ?? {})) {
    if (!isValidTime(start) || !isValidTime(end) || start === end) continue;
    const startMinutes = timeToMinutes(start);
    totalSeconds += (periodEndMinutes(startMinutes, timeToMinutes(end)) - startMinutes) * 60;
  }
  return totalSeconds / 3600;
}

export interface WorkIncomePreview {
  dailyPay: number;
  hourlyPay: number;
  totalHours: number;
}

/** Live preview used by the settings form; invalid numbers simply read as zero. */
export function getIncomePreview(raw?: WorkIncomeInput | null): WorkIncomePreview {
  const source = raw ?? {};
  const salary = typeof source.monthlySalary === 'number' && Number.isFinite(source.monthlySalary) && source.monthlySalary >= 0
    ? source.monthlySalary
    : 0;
  const workDays = typeof source.monthlyWorkDays === 'number' && Number.isInteger(source.monthlyWorkDays) && source.monthlyWorkDays >= 1
    ? source.monthlyWorkDays
    : 1;
  const dailyPay = salary / workDays;
  const totalHours = getFormDailyWorkHours(source);
  return {
    dailyPay,
    hourlyPay: totalHours > 0 ? dailyPay / totalHours : 0,
    totalHours,
  };
}

export type WorkIncomeValidationError = 'salary' | 'workDays' | 'time' | 'schedule' | null;

export function getWorkIncomeValidationError(settings: WorkIncomeInput): WorkIncomeValidationError {
  const salary = settings.monthlySalary;
  if (typeof salary !== 'number' || !Number.isFinite(salary) || salary < 0 || salary > 1_000_000_000) {
    return 'salary';
  }
  const workDays = settings.monthlyWorkDays;
  if (typeof workDays !== 'number' || !Number.isInteger(workDays) || workDays < 1 || workDays > 31) {
    return 'workDays';
  }

  let previousEnd = 0;
  let activePeriods = 0;
  for (const [index, name] of PERIOD_KEYS.entries()) {
    const start = settings[`${name}StartTime`];
    const end = settings[`${name}EndTime`];
    if (!start && !end) continue;
    if (!isValidTime(start) || !isValidTime(end) || start === end) return 'time';
    if (index < PERIOD_KEYS.length - 1 && timeToMinutes(end) <= timeToMinutes(start)) return 'schedule';

    const startMinutes = timeToMinutes(start);
    const endMinutes = periodEndMinutes(startMinutes, timeToMinutes(end));
    if (startMinutes < previousEnd) return 'schedule';
    previousEnd = endMinutes;
    activePeriods += 1;
  }
  if (activePeriods === 0 || getDailyWorkSeconds(settings) <= 0) return 'schedule';
  return null;
}

export function normalizeWorkIncomeSettings(raw?: WorkIncomeInput | null): WorkIncomeSettings {
  const source = raw ?? {};
  const legacy = hasPeriodFieldInput(source) ? null : legacyPeriods(source);
  const morning = legacy?.morning ?? normalizePeriod(source.morningStartTime, source.morningEndTime, '09:00', '12:00');
  const afternoon = legacy?.afternoon ?? normalizePeriod(source.afternoonStartTime, source.afternoonEndTime, '13:00', '18:00');
  const evening = legacy?.evening ?? normalizePeriod(source.eveningStartTime, source.eveningEndTime, '', '');
  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : DEFAULT_WORK_INCOME_SETTINGS.enabled,
    monthlySalary:
      typeof source.monthlySalary === 'number' && Number.isFinite(source.monthlySalary) && source.monthlySalary >= 0 && source.monthlySalary <= 1_000_000_000
        ? source.monthlySalary
        : DEFAULT_WORK_INCOME_SETTINGS.monthlySalary,
    monthlyWorkDays:
      typeof source.monthlyWorkDays === 'number' && Number.isInteger(source.monthlyWorkDays) && source.monthlyWorkDays >= 1 && source.monthlyWorkDays <= 31
        ? source.monthlyWorkDays
        : DEFAULT_WORK_INCOME_SETTINGS.monthlyWorkDays,
    morningStartTime: morning[0],
    morningEndTime: morning[1],
    afternoonStartTime: afternoon[0],
    afternoonEndTime: afternoon[1],
    eveningStartTime: evening[0],
    eveningEndTime: evening[1],
  };
}

export function getWorkIncomeRates(raw?: WorkIncomeInput | null): WorkIncomeRates {
  const settings = normalizeWorkIncomeSettings(raw);
  const dailyPay = settings.monthlySalary / settings.monthlyWorkDays;
  const paidSeconds = getDailyWorkSeconds(settings);
  const totalHours = paidSeconds / 3600;
  return {
    dailyPay,
    hourlyPay: totalHours > 0 ? dailyPay / totalHours : 0,
    perSecondPay: paidSeconds > 0 ? dailyPay / paidSeconds : 0,
  };
}

export function calculateWorkIncome(raw: WorkIncomeInput | null | undefined, now: Date = new Date()): WorkIncomeSnapshot {
  const settings = normalizeWorkIncomeSettings(raw);
  const rates = getWorkIncomeRates(settings);
  if (getWorkIncomeValidationError(settings)) {
    return { status: 'invalid', earned: 0, remainingSeconds: 0, rates };
  }

  const periods = getWorkPeriods(settings);
  const totalSeconds = getDailyWorkSeconds(settings);
  const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  const firstStart = periods[0].startMinutes * 60;
  const lastEnd = periods.at(-1)!.endMinutes * 60;

  // Before the first period, only an overnight period still in progress belongs to this income view.
  if (nowSeconds < firstStart) {
    const overnight = periods.find((period) =>
      period.endMinutes > 24 * 60
      && nowSeconds >= period.startMinutes * 60 - 24 * 3600
      && nowSeconds < period.endMinutes * 60 - 24 * 3600,
    );
    if (!overnight) {
      return { status: 'before', earned: 0, remainingSeconds: totalSeconds, rates };
    }
    const elapsed = nowSeconds - (overnight.startMinutes - 24 * 60) * 60;
    const leftInPeriod = (overnight.endMinutes - 24 * 60) * 60 - nowSeconds;
    return {
      status: 'working',
      earned: Math.min(rates.dailyPay, rates.perSecondPay * elapsed),
      remainingSeconds: Math.max(0, leftInPeriod),
      rates,
    };
  }

  let earnedSeconds = 0;
  let remainingSeconds = 0;
  for (const period of periods) {
    const start = period.startMinutes * 60;
    const end = period.endMinutes * 60;
    if (nowSeconds > start) earnedSeconds += Math.max(0, Math.min(nowSeconds, end) - start);
    if (nowSeconds < end) remainingSeconds += Math.max(0, end - Math.max(nowSeconds, start));
  }
  const earned = Math.min(rates.dailyPay, rates.perSecondPay * earnedSeconds);
  return {
    status: nowSeconds >= lastEnd ? 'after' : 'working',
    earned: nowSeconds >= lastEnd ? rates.dailyPay : earned,
    remainingSeconds: nowSeconds >= lastEnd ? 0 : remainingSeconds,
    rates,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function formatMoney(amount: number, locale = 'zh-CN'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'CNY',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatQuantity(quantity: number, locale = 'zh-CN'): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Number.isFinite(quantity) && quantity > 0 ? quantity : 0);
}

export function isPurchaseQuantityEligible(quantity: number): boolean {
  return Number.isFinite(quantity) && quantity >= PURCHASE_MIN_QUANTITY && quantity <= PURCHASE_MAX_QUANTITY;
}

export function pickPurchaseItem(
  earned: number,
  random: () => number = Math.random,
  catalog: readonly PurchaseItem[] = PURCHASE_CATALOG,
): PurchaseItem | null {
  const safeEarned = Number.isFinite(earned) ? Math.max(0, earned) : 0;
  const eligible = catalog.filter((item) => isPurchaseQuantityEligible(getPurchaseQuantity(safeEarned, item)));
  if (eligible.length === 0) return null;
  const index = Math.min(
    eligible.length - 1,
    Math.max(0, Math.floor(random() * eligible.length)),
  );
  return eligible[index];
}

export function getPurchaseQuantity(earned: number, item: PurchaseItem): number {
  if (!Number.isFinite(item.price) || item.price <= 0) return 0;
  return Math.max(0, Number.isFinite(earned) ? earned : 0) / item.price;
}
