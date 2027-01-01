import type { Method, Payment } from '#shared/model';

type PaymentInput = {
  pay: Method | 'split';
  due: number;
  cash: number;
  first: number;
  second: 'card' | 'transfer';
  reason: string;
  confirmed: boolean;
  sepay: boolean;
  manage: boolean;
};

export function preparePayment({
  pay,
  due,
  cash,
  first,
  second,
  reason,
  confirmed,
  sepay,
  manage,
}: PaymentInput) {
  const manual = pay === 'transfer' || (pay === 'split' && second === 'transfer');
  const auto = sepay && manual;
  const change = cash - due;
  const disabled =
    (pay === 'cash' && cash < due) ||
    (pay !== 'cash' && !confirmed) ||
    (auto && (!manage || reason.trim().length < 5)) ||
    (pay === 'split' && (first < 1 || first >= due));
  const parts: Payment[] =
    pay === 'split'
      ? [
          { method: 'cash', amount: first, tendered: first },
          { method: second, amount: due - first },
        ]
      : [{ method: pay, amount: due, ...(pay === 'cash' ? { tendered: cash } : {}) }];
  return { auto, change, disabled, parts };
}

export function cashSuggestions(due: number) {
  return [
    ...new Set([
      due,
      ...[10000, 20000, 50000, 100000, 200000, 500000, 1000000].map((v) => Math.ceil(due / v) * v),
    ]),
  ].sort((a, b) => a - b);
}
