import { projectMonth, type Assumptions, type BusinessPlan } from '#shared/plan';
import { download } from '@/shared/lib/files';

const blank: Assumptions = {
  days: 30,
  orders_per_day: 0,
  average_bill: 0,
  average_cost: 0,
  other_per_order: 0,
  rent: 0,
  wages: 0,
  other_fixed: 0,
  investment: 0,
};

export const example: Assumptions = {
  days: 30,
  orders_per_day: 80,
  average_bill: 45000,
  average_cost: 15000,
  other_per_order: 2000,
  rent: 15000000,
  wages: 24000000,
  other_fixed: 6000000,
  investment: 200000000,
};

export const labels = {
  days: 'Ngày mở mỗi tháng',
  orders_per_day: 'Đơn mỗi ngày',
  average_bill: 'Thu thuần mỗi đơn',
  average_cost: 'Giá vốn mỗi đơn',
  other_per_order: 'Chi khác mỗi đơn',
  rent: 'Thuê mặt bằng',
  wages: 'Lương và phụ cấp',
  other_fixed: 'Cố định khác',
  investment: 'Vốn ban đầu',
};

const keys = Object.keys(labels) as (keyof Assumptions)[];

export type Draft = Pick<BusinessPlan, 'name' | 'inputs'> &
  Partial<Pick<BusinessPlan, 'version' | 'id'>>;

export const emptyDraft: Draft = { name: '', inputs: blank };

export function exportPlans(plans: BusinessPlan[]) {
  download('phuong-an-kinh-doanh', [
    [
      'Phương án',
      ...keys.map((k) => labels[k]),
      'Chi phí cố định mỗi tháng',
      'Còn lại mỗi đơn',
      'Đơn hòa vốn mỗi tháng',
      'Đơn hòa vốn mỗi ngày',
      'Thu thuần tháng',
      'Còn lại mỗi tháng',
      'Số tháng hoàn vốn',
    ],
    ...plans.map((p) => {
      const r = projectMonth(p.inputs)!;
      return [
        p.name,
        ...keys.map((k) => p.inputs[k]),
        r.fixed,
        r.margin,
        r.minimum,
        r.daily,
        r.sales,
        r.balance,
        r.months,
      ];
    }),
  ]);
}
