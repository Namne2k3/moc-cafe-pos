import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { type RemovePlanDto, type SavePlanDto } from './dto/plans.dto';
import { PlansRepository } from './plans.repository';
@Injectable()
export class PlansService {
  constructor(
    @Inject(PlansRepository) private readonly repository: PlansRepository,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async list() {
    return this.repository.list();
  }
  async save(command: StaffCommand, p: SavePlanDto) {
    return this.commands.run(command, async (db, user) => {
      const item = p.id
        ? await this.repository.update(db, p, user.id)
        : await this.repository.create(db, p, user.id);
      await db.audit(user, p.id ? 'Sửa phương án kinh doanh' : 'Tạo phương án kinh doanh', item.id, {
        name: item.name,
        version: item.version,
      });
      return item;
    });
  }
  async remove(pk: string, command: StaffCommand, data: RemovePlanDto) {
    return this.commands.run(command, async (db, user) => {
      const item = await this.repository.remove(db, pk, data.version);
      await db.audit(user, 'Xóa phương án kinh doanh', item.id, {
        name: item.name,
        version: item.version,
      });
      return { ok: true };
    });
  }
}
