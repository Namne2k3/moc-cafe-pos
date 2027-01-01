import { csv, dateVN } from '#shared/domain';

export function download(name: string, rows: (string | number | undefined | null)[][]) {
  const href = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = href;
  a.download = name + '-' + dateVN() + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 6000);
}

export function printPage() {
  window.print();
}
