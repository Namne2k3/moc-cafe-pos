import { z } from 'zod';
import { dateVN } from '#shared/domain';
import { receiptOf, type Receipt, type Ticket } from '../receipts/ticket';

export interface InvoiceConfig {
  mode: 'production' | 'sandbox';
  clientId: string;
  clientSecret: string;
  provider: string;
  series: string;
  store?: string;
}

export class ReviewRequired extends Error {}

export type Delivery = { remoteId: string; lookup: string | null } | { tracking: string; wait: number };

export function safeLookup(url: unknown) {
  if (typeof url !== 'string' || url.length > 2048 || !URL.canParse(url)) return null;
  const parsed = new URL(url);
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null;
}

function assertData(ok: unknown, message: string): asserts ok {
  if (!ok) throw new ReviewRequired(message);
}

// Proportional cumulative allocation avoids losing a đồng to rounding on each line.
export function invoiceItems(receipt: Receipt) {
  const total = BigInt(receipt.subtotal);
  const discount = BigInt(receipt.discount);
  assertData(
    total > 0n &&
      discount >= 0n &&
      discount <= total &&
      receipt.total === receipt.subtotal - receipt.discount,
    'Tổng tiền không khớp. Kiểm tra đơn trước khi xuất.',
  );
  let running = 0n,
    allocated = 0n;
  const items = receipt.items.map((p, index) => {
    running += BigInt(p.price) * BigInt(p.qty);
    const target = (running * discount) / total;
    const part = Number(target - allocated);
    allocated = target;
    return {
      line_number: index + 1,
      line_type: 1,
      item_name: p.name + (p.variant ? ' · ' + p.variant : ''),
      unit: 'phần',
      quantity: p.qty,
      unit_price: p.price,
      ...(part ? { discount_amount: part } : {}),
    };
  });
  assertData(running === total && allocated === discount, 'Chi tiết món không khớp tổng đơn.');
  return items;
}

export function invoiceRequest(
  config: InvoiceConfig,
  order: Receipt,
  credit: boolean,
  now = new Date(),
) {
  const date = credit ? order.refunded_at : order.paid_at;
  assertData(
    date && dateVN(date) === dateVN(now),
    'Đã khác ngày giao dịch. Vui lòng đối chiếu với đơn vị hóa đơn trước khi xử lý.',
  );
  const items = invoiceItems(order);
  const methods = new Set(order.payments.filter((p) => p.amount > 0).map((p) => p.method));
  const payment_method =
    methods.size > 1 ? 'TM/CK' : methods.has('cash') ? 'TM' : methods.has('transfer') ? 'CK' : 'KHAC';
  const issued_date = new Date(Date.parse(date) + 7 * 3600000)
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');
  const base = {
    provider_account_id: config.provider,
    issued_date,
    payment_method,
    items,
    is_draft: false,
  };
  if (credit)
    return {
      ...base,
      original_invoice_reference_code: order.reference,
      adjustment_type: 'decrease',
      reference_code: order.reference + '-DC1',
    };
  const b = order.buyer;
  const company = b?.type === 'company';
  assertData(!company || (b?.tax_code && b.address), 'Thông tin doanh nghiệp trên đơn chưa đầy đủ.');
  const buyer = {
    type: company ? 'company' : 'personal',
    name: b?.name || 'Khách lẻ',
    legal_name: company ? b.name : undefined,
    tax_code: b?.tax_code || undefined,
    address: b?.address || undefined,
    email: b?.email || undefined,
  };
  return {
    ...base,
    template_code: '2',
    invoice_series: config.series,
    currency: 'VND',
    seller_store_xid: config.store || undefined,
    reference_code: order.reference,
    buyer,
  };
}

const tokenResponse = z.object({ access_token: z.string().min(1), expires_in: z.number().positive() });

const trackingResponse = z.object({ tracking_code: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/) });

const issuedResponse = z.object({
  reference_code: z.string(),
  status: z.string(),
  invoice_number: z.union([z.string(), z.number()]).transform(String),
  pdf_url: z.string().nullish(),
  total_amount: z.number(),
});

const pollResponse = z.object({
  status: z.enum(['Pending', 'Failed', 'Success']),
  reference_code: z.string().nullish(),
  invoice: z.unknown().optional(),
});

class ProviderError extends Error {
  constructor(readonly status: number) {
    super('SePay eInvoice phản hồi HTTP ' + status + '.');
  }
}

export class InvoiceClient {
  private readonly origin: string;
  private access?: { token: string; expires: number };
  constructor(
    private readonly config: InvoiceConfig,
    private readonly request: typeof fetch = fetch,
  ) {
    this.origin =
      config.mode === 'sandbox'
        ? 'https://einvoice-api-sandbox.sepay.vn'
        : 'https://einvoice-api.sepay.vn';
  }
  private async http(path: string, authorization: string, data?: unknown) {
    const response = await this.request(this.origin + '/v1/' + path, {
      method: path === 'token' || data ? 'POST' : 'GET',
      headers: {
        Authorization: authorization,
        Accept: 'application/json',
        ...(data ? { 'Content-Type': 'application/json' } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new ProviderError(response.status);
    const result = (await response.json()) as { success?: unknown; data?: unknown };
    if (result?.success !== true)
      throw Error('SePay chưa xác nhận yêu cầu. Kiểm tra trên cổng hóa đơn.');
    return result.data;
  }
  private async token() {
    if (this.access && this.access.expires > Date.now() + 60000) return this.access.token;
    const auth = Buffer.from(this.config.clientId + ':' + this.config.clientSecret).toString('base64');
    const res = await this.http('token', 'Basic ' + auth);
    const token = tokenResponse.safeParse(res);
    assertData(token.success, 'Không nhận được mã xác thực SePay eInvoice.');
    this.access = { token: token.data.access_token, expires: Date.now() + 1000 * token.data.expires_in };
    return this.access.token;
  }
  private async call(path: string, data?: unknown) {
    let token = await this.token();
    try {
      return await this.http(path, 'Bearer ' + token, data);
    } catch (error) {
      if (!(error instanceof ProviderError && error.status === 401)) throw error;
      this.access = undefined;
      token = await this.token();
      return this.http(path, 'Bearer ' + token, data);
    }
  }
  private issued(invoice: unknown, ref: string, amount: number): Delivery {
    const parsed = issuedResponse.safeParse(invoice);
    assertData(
      parsed.success &&
        parsed.data.reference_code === ref &&
        parsed.data.invoice_number.length > 0 &&
        parsed.data.status === 'issued',
      'Chưa xác nhận được số, mã tham chiếu hoặc trạng thái phát hành. Đối chiếu tại SePay.',
    );
    const bill = parsed.data;
    assertData(
      bill.total_amount === amount,
      'Tổng tiền đã phát hành khác đơn. Kiểm tra ngay tại SePay.',
    );
    return { remoteId: bill.invoice_number.slice(0, 180), lookup: safeLookup(bill.pdf_url) };
  }
  async deliver(
    snapshot: Ticket,
    credit: boolean,
    tracking: string | null,
    checks: number,
  ): Promise<Delivery> {
    const o = receiptOf(snapshot);
    const ref = o.reference + (credit ? '-DC1' : '');
    const path = credit ? 'invoices/adjust' : 'invoices/create';
    if (tracking) {
      assertData(checks < 90, 'Quá thời gian theo dõi. Kiểm tra tại SePay trước khi truy vấn lại.');
      const wait = Math.min(300, 10 + checks * 5);
      if (tracking === '@lookup') {
        // A timeout after POST is ambiguous. Query the unique reference; never
        // repeat an issuance request while its result is unknown.
        try {
          return this.issued(await this.call('invoices/' + encodeURIComponent(ref)), ref, o.total);
        } catch (error) {
          if (error instanceof ProviderError && error.status === 404) return { tracking, wait };
          throw error;
        }
      }
      const status = pollResponse.safeParse(
        await this.call(path + '/check/' + encodeURIComponent(tracking)),
      );
      assertData(status.success, 'Không đọc được trạng thái xử lý SePay.');
      const b = status.data;
      assertData(
        !b.reference_code || b.reference_code === ref,
        'Sai mã tham chiếu trên phản hồi SePay.',
      );
      if (b.status === 'Pending') return { tracking, wait };
      assertData(
        b.status === 'Success',
        'SePay báo phát hành thất bại. Kiểm tra chi tiết trên cổng hóa đơn.',
      );
      return this.issued(b.invoice, ref, o.total);
    }
    const body = invoiceRequest(this.config, o, credit);
    await this.token();
    try {
      const response = trackingResponse.safeParse(await this.call(path, body));
      return { tracking: response.success ? response.data.tracking_code : '@lookup', wait: 10 };
    } catch (error) {
      if (error instanceof ProviderError && [400, 401, 403, 404, 422, 429].includes(error.status)) {
        throw new ReviewRequired(error.message + ' Kiểm tra cấu hình và dữ liệu hóa đơn.');
      }
      return { tracking: '@lookup', wait: 15 };
    }
  }
}
