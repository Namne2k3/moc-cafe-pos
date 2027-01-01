import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import {
  adjustStockPipe,
  processPurchasePipe,
  saveIngredientPipe,
  savePurchasePipe,
  saveSupplierPipe,
  stockMovementsPipe,
  type AdjustStockDto,
  type ProcessPurchaseDto,
  type SaveIngredientDto,
  type SavePurchaseDto,
  type SaveSupplierDto,
  type StockMovementsDto,
} from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@Roles('owner', 'manager')
@Controller('inventory')
export class InventoryController {
  constructor(@Inject(InventoryService) private readonly service: InventoryService) {}
  @Get()
  view() {
    return this.service.view();
  }
  @Get('moves')
  moves(@Query(stockMovementsPipe) query: StockMovementsDto) {
    return this.service.moves(query);
  }
  @Post('supplier')
  supplier(@StaffAction() command: StaffCommand, @Body(saveSupplierPipe) body: SaveSupplierDto) {
    return this.service.supplier(command, body);
  }
  @Post('ingredient')
  ingredient(@StaffAction() command: StaffCommand, @Body(saveIngredientPipe) body: SaveIngredientDto) {
    return this.service.ingredient(command, body);
  }
  @Post('adjust')
  adjust(@StaffAction() command: StaffCommand, @Body(adjustStockPipe) body: AdjustStockDto) {
    return this.service.adjust(command, body);
  }
  @Post('purchase')
  purchase(@StaffAction() command: StaffCommand, @Body(savePurchasePipe) body: SavePurchaseDto) {
    return this.service.purchase(command, body);
  }
  @Post('purchase/:id')
  process(
    @IdParam() pk: string,
    @StaffAction() command: StaffCommand,
    @Body(processPurchasePipe) body: ProcessPurchaseDto,
  ) {
    return this.service.process(pk, command, body);
  }
}
