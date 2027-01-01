import type { Summary } from './model';

export type Assumptions = {
  days: number;
  orders_per_day: number;
  average_bill: number;
  average_cost: number;
  other_per_order: number;
  rent: number;
  wages: number;
  other_fixed: number;
  investment: number;
};
export type BusinessPlan = {
  id: string;
  name: string;
  version: number;
  inputs: Assumptions;
  updated_at: string;
};
export const planLimits = {
  days: 31,
  orders_per_day: 10000,
  average_bill: 1_000_000_000,
  average_cost: 1_000_000_000,
  other_per_order: 1_000_000_000,
  rent: 10_000_000_000,
  wages: 10_000_000_000,
  other_fixed: 10_000_000_000,
  investment: 100_000_000_000,
} satisfies Assumptions;
export function validInputs(values: Assumptions) {
  return Object.entries(planLimits).every(([key, max]) => {
    const v = values[key as keyof Assumptions];
    return (
      Number.isSafeInteger(v) && v >= (key === 'days' || key === 'average_bill' ? 1 : 0) && v <= max
    );
  });
}
// Monthly sales and unit costs are whole VND. Ceil only when converting the
// break-even target to a minimum count of complete orders or trading days.
export function projectMonth(a: Assumptions) {
  if (!validInputs(a)) return null;
  const fixed = a.rent + a.wages + a.other_fixed;
  const perOrder = a.average_cost + a.other_per_order;
  const margin = a.average_bill - perOrder;
  const count = a.orders_per_day * a.days;
  const sales = count * a.average_bill;
  const variable = count * perOrder;
  const balance = sales - variable - fixed;
  const minimum = margin > 0 ? Math.ceil(fixed / margin) : margin === 0 && fixed === 0 ? 0 : null;
  const daily = minimum === null ? null : Math.ceil(minimum / a.days);
  const months = a.investment > 0 && balance > 0 ? Math.ceil(a.investment / balance) : null;
  const sensitivity = [80, 100, 120].map((percent) => {
    const volume = Math.round((count * percent) / 100);
    return { percent, volume, balance: volume * margin - fixed };
  });
  return {
    fixed,
    perOrder,
    margin,
    count,
    sales,
    variable,
    balance,
    minimum,
    daily,
    months,
    sensitivity,
  };
}

export function reportAssumptions(report: {
  current: Pick<Summary, 'orders' | 'net' | 'cogs' | 'loss'>;
  daily: { orders: number }[];
}) {
  const { orders, net, cogs, loss } = report.current;
  const activeDays = report.daily.filter((d) => d.orders > 0).length;
  if (orders <= 0 || activeDays === 0 || net <= 0 || cogs + loss < 0) return null;
  const values = {
    average_bill: Math.round(net / orders),
    average_cost: Math.round((cogs + loss) / orders),
    orders_per_day: Math.round(orders / activeDays),
  };
  if (
    values.average_bill < 1 ||
    values.average_bill > planLimits.average_bill ||
    values.average_cost > planLimits.average_cost ||
    values.orders_per_day > planLimits.orders_per_day
  )
    return null;
  return { ...values, activeDays };
}
