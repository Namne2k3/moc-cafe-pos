import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { AuthModule } from './modules/auth/auth.module';
import { StatusModule } from './modules/status/status.module';
import { AdminModule } from './modules/admin/admin.module';
import { TeamModule } from './modules/team/team.module';
import { TablesModule } from './modules/tables/tables.module';
import { BookingModule } from './modules/booking/booking.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { CustomersModule } from './modules/customers/customers.module';
import { OrdersModule } from './modules/orders/orders.module';
import { BankModule } from './modules/bank/bank.module';
import { FinanceModule } from './modules/finance/finance.module';
import { ReportsModule } from './modules/reports/reports.module';
import { PlansModule } from './modules/plans/plans.module';

@Module({
  imports: [
    AuthModule,
    StatusModule,
    AdminModule,
    TeamModule,
    TablesModule,
    BookingModule,
    CatalogModule,
    InventoryModule,
    CustomersModule,
    OrdersModule,
    BankModule,
    FinanceModule,
    ReportsModule,
    PlansModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: HttpExceptionFilter }],
})
export class AppModule {}
