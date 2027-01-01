import { dateVN, requireRule } from '#shared/domain';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { CustomersRepository } from './customers.repository';
import { type ListCustomersDto, type SaveCustomerDto, type SavePromotionDto } from './dto/customers.dto';

@Injectable()
export class CustomersService {
  constructor(
    @Inject(CustomersRepository) private readonly repository: CustomersRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async list(query: ListCustomersDto) {
    const { q, offset } = query;
    return this.repository.search(q, offset);
  }
  async detail(pk: string) {
    return {
      customer: await this.repository.byId(pk),
      history: await this.repository.orderHistory(pk),
      points: await this.repository.pointsHistory(pk),
    };
  }
  async save(command: StaffCommand, body: SaveCustomerDto) {
    const { id: pk, ...input } = body;
    requireRule(!pk || command.user.role !== 'cashier', 'Liên hệ quản lý để sửa hồ sơ thành viên.');
    requireRule(!input.birthday || input.birthday <= dateVN(), 'Ngày sinh không hợp lệ.');
    return this.commands.run(command, async (db, user) => {
      const saved = await this.repository.saveCustomer(db, pk, input);
      await db.audit(user, pk ? 'Sửa thành viên' : 'Thêm thành viên', saved);
      return { id: saved };
    });
  }
  async promos() {
    return this.repository.promotions();
  }
  async promotion(command: StaffCommand, body: SavePromotionDto) {
    const { id: pk, ...input } = body;
    requireRule(input.ends_on >= input.starts_on, 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.');
    requireRule(input.kind !== 'percent' || input.value <= 100, 'Tỉ lệ tối đa 100%.');
    return this.commands.run(command, async (db, user) => {
      const saved = await this.repository.savePromotion(db, pk, input);
      await db.audit(user, 'Lưu khuyến mãi', input.code, { active: input.active, value: input.value });
      return { id: saved };
    });
  }
}
