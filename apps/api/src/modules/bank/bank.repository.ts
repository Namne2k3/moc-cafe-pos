import type { BankEvent, Order, Shop } from '#shared/model';
import { Injectable } from '@nestjs/common';
import type { Sql } from '../../database/sql';
import { type SePayEventDto, type MatchTransferDto } from './dto/bank.dto';

@Injectable()
export class BankRepository {
  hasEvent(db: Sql, eventId: string) {
    return db.first('SELECT 1 FROM bank_events WHERE external_id=$1', [eventId]);
  }
  bankAccount(db: Sql) {
    return db.one<Shop>('SELECT bank_account FROM shop');
  }
  lockOrder(db: Sql, reference: string) {
    return db.first<Order>('SELECT * FROM orders WHERE reference=$1 FOR UPDATE', [reference]);
  }
  recordEvent(
    db: Sql,
    e: SePayEventDto,
    reference: string | null,
    orderId: string | undefined,
    reason: string,
  ) {
    return db.run(
      'INSERT INTO bank_events(external_id,amount,reference,order_id,state,note) VALUES($1,$2,$3,$4,$5,$6)',
      [e.id, e.transferAmount, reference, orderId, reason ? 'unmatched' : 'matched', reason],
    );
  }
  lockUnmatched(db: Sql, pk: string) {
    return db.one<BankEvent>(
      "SELECT * FROM bank_events WHERE external_id=$1 AND state='unmatched' FOR UPDATE",
      [pk],
      'Giao dịch đã xử lý.',
    );
  }
  resolve(db: Sql, pk: string, a: MatchTransferDto) {
    return db.run(
      "UPDATE bank_events SET state='resolved',order_id=coalesce($2,order_id),note=note||' · '||$3 WHERE external_id=$1",
      [pk, a.order_id, a.note],
    );
  }
}
