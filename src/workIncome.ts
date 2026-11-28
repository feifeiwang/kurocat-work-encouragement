export interface WorkIncomeSettings {
  enabled: boolean;
  monthlySalary: number;
  monthlyWorkDays: number;
  dailyWorkHours: number;
  workStartTime: string;
  workEndTime: string;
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

/** Example CNY prices only. Add an entry here to extend the random reward catalogue. */
export const PURCHASE_CATALOG: readonly PurchaseItem[] = [
  { id: 'burger', price: 25, nameKey: 'income.item_burger', unitKey: 'income.unit_piece' },
  { id: 'fried_chicken', price: 35, nameKey: 'income.item_fried_chicken', unitKey: 'income.unit_serving' },
  { id: 'cola', price: 3, nameKey: 'income.item_cola', unitKey: 'income.unit_bottle' },
  { id: 'bicycle', price: 800, nameKey: 'income.item_bicycle', unitKey: 'income.unit_bicycle' },
  { id: 'coffee', price: 18, nameKey: 'income.item_coffee', unitKey: 'income.unit_cup' },
  { id: 'milk_tea', price: 16, nameKey: 'income.item_milk_tea', unitKey: 'income.unit_cup' },
  { id: 'movie', price: 45, nameKey: 'income.item_movie', unitKey: 'income.unit_ticket' },
  { id: 'transit', price: 2, nameKey: 'income.item_transit', unitKey: 'income.unit_ride' },
  { id: 'book', price: 40, nameKey: 'income.item_book', unitKey: 'income.unit_book' },
  { id: 'headphones', price: 300, nameKey: 'income.item_headphones', unitKey: 'income.unit_pair' },
  { id: 'cake', price: 28, nameKey: 'income.item_cake', unitKey: 'income.unit_piece' },
  { id: 'avocado', price: 8, nameKey: 'income.item_avocado', unitKey: 'income.unit_piece' },
  { id: 'lamp', price: 120, nameKey: 'income.item_lamp', unitKey: 'income.unit_lamp' },
  { id: 'crab', price: 68, nameKey: 'income.item_crab', unitKey: 'income.unit_crab' },
  { id: 'phone', price: 3000, nameKey: 'income.item_phone', unitKey: 'income.unit_phone' },
  { id: 'printer', price: 900, nameKey: 'income.item_printer', unitKey: 'income.unit_printer' },
  { id: 'keyboard_mouse', price: 199, nameKey: 'income.item_keyboard_mouse', unitKey: 'income.unit_set' },
  { id: 'video_month', price: 25, nameKey: 'income.item_video_month', unitKey: 'income.unit_month' },
  { id: 'music_month', price: 15, nameKey: 'income.item_music_month', unitKey: 'income.unit_month' },
  { id: 'cloud_month', price: 12, nameKey: 'income.item_cloud_month', unitKey: 'income.unit_month' },
  { id: 'ai_month', price: 40, nameKey: 'income.item_ai_month', unitKey: 'income.unit_month' },
] as const;

export const PURCHASE_MIN_QUANTITY = 0.2;
export const PURCHASE_MAX_QUANTITY = 8;

export const DEFAULT_WORK_INCOME_SETTINGS: WorkIncomeSettings = {
  enabled: true,
  monthlySalary: 10000,
  monthlyWorkDays: 22,
  dailyWorkHours: 8,
  workStartTime: '09:00',
  workEndTime: '17:00',
};

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value);
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function getShiftDurationHours(settings: Pick<WorkIncomeSettings, 'workStartTime' | 'workEndTime'>): number {
  if (!isValidTime(settings.workStartTime) || !isValidTime(settings.workEndTime)) return 0;
  const start = timeToMinutes(settings.workStartTime);
  const end = timeToMinutes(settings.workEndTime);
  const duration = end > start ? end - start : 24 * 60 - start + end;
  return duration / 60;
}

export type WorkIncomeValidationError = 'salary' | 'workDays' | 'workHours' | 'time' | 'schedule' | null;

export function getWorkIncomeValidationError(settings: WorkIncomeSettings): WorkIncomeValidationError {
  if (!Number.isFinite(settings.monthlySalary) || settings.monthlySalary < 0 || settings.monthlySalary > 1_000_000_000) {
    return 'salary';
  }
  if (!Number.isInteger(settings.monthlyWorkDays) || settings.monthlyWorkDays < 1 || settings.monthlyWorkDays > 31) {
    return 'workDays';
  }
  if (!Number.isFinite(settings.dailyWorkHours) || settings.dailyWorkHours <= 0 || settings.dailyWorkHours > 24) {
    return 'workHours';
  }
  if (!isValidTime(settings.workStartTime) || !isValidTime(settings.workEndTime) || settings.workStartTime === settings.workEndTime) {
    return 'time';
  }
  if (settings.dailyWorkHours > getShiftDurationHours(settings) + 1e-9) return 'schedule';
  return null;
}

export function normalizeWorkIncomeSettings(raw?: Partial<WorkIncomeSettings> | null): WorkIncomeSettings {
  const merged: WorkIncomeSettings = {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_WORK_INCOME_SETTINGS.enabled,
    monthlySalary:
      typeof raw?.monthlySalary === 'number' && Number.isFinite(raw.monthlySalary) && raw.monthlySalary >= 0 && raw.monthlySalary <= 1_000_000_000
        ? raw.monthlySalary
        : DEFAULT_WORK_INCOME_SETTINGS.monthlySalary,
    monthlyWorkDays:
      typeof raw?.monthlyWorkDays === 'number' && Number.isInteger(raw.monthlyWorkDays) && raw.monthlyWorkDays >= 1 && raw.monthlyWorkDays <= 31
        ? raw.monthlyWorkDays
        : DEFAULT_WORK_INCOME_SETTINGS.monthlyWorkDays,
    dailyWorkHours:
      typeof raw?.dailyWorkHours === 'number' && Number.isFinite(raw.dailyWorkHours) && raw.dailyWorkHours > 0 && raw.dailyWorkHours <= 24
        ? raw.dailyWorkHours
        : DEFAULT_WORK_INCOME_SETTINGS.dailyWorkHours,
    workStartTime: isValidTime(raw?.workStartTime) ? raw.workStartTime : DEFAULT_WORK_INCOME_SETTINGS.workStartTime,
    workEndTime: isValidTime(raw?.workEndTime) ? raw.workEndTime : DEFAULT_WORK_INCOME_SETTINGS.workEndTime,
  };
  if (merged.workStartTime === merged.workEndTime) {
    merged.workStartTime = DEFAULT_WORK_INCOME_SETTINGS.workStartTime;
    merged.workEndTime = DEFAULT_WORK_INCOME_SETTINGS.workEndTime;
  }
  const shiftHours = getShiftDurationHours(merged);
  merged.dailyWorkHours = Math.min(merged.dailyWorkHours, shiftHours || DEFAULT_WORK_INCOME_SETTINGS.dailyWorkHours);
  return merged;
}

export function getWorkIncomeRates(raw?: Partial<WorkIncomeSettings> | null): WorkIncomeRates {
  const settings = normalizeWorkIncomeSettings(raw);
  const dailyPay = settings.monthlySalary / settings.monthlyWorkDays;
  const paidSeconds = settings.dailyWorkHours * 3600;
  return {
    dailyPay,
    hourlyPay: dailyPay / settings.dailyWorkHours,
    perSecondPay: dailyPay / paidSeconds,
  };
}

function localDateAt(now: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
}

export function calculateWorkIncome(raw: Partial<WorkIncomeSettings> | null | undefined, now: Date = new Date()): WorkIncomeSnapshot {
  const settings = normalizeWorkIncomeSettings(raw);
  const rates = getWorkIncomeRates(settings);
  if (getWorkIncomeValidationError(settings)) {
    return { status: 'invalid', earned: 0, remainingSeconds: 0, rates };
  }

  const start = localDateAt(now, settings.workStartTime);
  let end = localDateAt(now, settings.workEndTime);
  const crossesMidnight = end <= start;
  if (crossesMidnight) {
    if (now < end) start.setDate(start.getDate() - 1);
    else end.setDate(end.getDate() + 1);
  }

  if (now < start) {
    return {
      status: 'before',
      earned: 0,
      remainingSeconds: Math.max(0, Math.ceil((start.getTime() - now.getTime()) / 1000)),
      rates,
    };
  }
  if (now >= end) {
    return { status: 'after', earned: rates.dailyPay, remainingSeconds: 0, rates };
  }

  const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 1000));
  const paidSeconds = settings.dailyWorkHours * 3600;
  const earned = Math.min(rates.dailyPay, rates.perSecondPay * Math.min(elapsedSeconds, paidSeconds));
  return {
    status: 'working',
    earned,
    remainingSeconds: Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 1000)),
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
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(
    Number.isFinite(quantity) && quantity > 0 ? quantity : 0,
  );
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
  const index = Math.min(eligible.length - 1, Math.max(0, Math.floor(random() * eligible.length)));
  return eligible[index];
}

export function getPurchaseQuantity(earned: number, item: PurchaseItem): number {
  if (!Number.isFinite(item.price) || item.price <= 0) return 0;
  return Math.max(0, Number.isFinite(earned) ? earned : 0) / item.price;
}
