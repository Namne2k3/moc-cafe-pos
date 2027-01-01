import { id } from '#shared/contracts/fields';
import { requireRule } from '#shared/domain';
import { managerRoles, type User } from '#shared/model';
import { Inject, Injectable } from '@nestjs/common';
import { type StaffCommand } from '../../common/commands/command-context';
import { Commands } from '../../common/commands/commands.service';
import { Db } from '../../database/database.service';
import { starter } from '../../database/seeds/starter';
import { prepareProductImage } from '../../infrastructure/images/product-image';
import { CatalogRepository } from './catalog.repository';
import { type SaveProductDto } from './dto/catalog.dto';
import { menu } from './menu.repository';

@Injectable()
export class CatalogService {
  constructor(
    @Inject(CatalogRepository) private readonly repository: CatalogRepository,
    @Inject(Db) private readonly db: Db,
    @Inject(Commands) private readonly commands: Commands,
  ) {}
  async catalog(user: User) {
    const manage = managerRoles.includes(user.role);
    return {
      products: await menu(this.db, manage),
      tables: await this.repository.tables(user.role, manage),
    };
  }
  async photo(pk: string) {
    const p = await this.repository.photo(pk);
    return p?.data;
  }
  async upload(file: { buffer: Buffer } | undefined, user: User) {
    requireRule(file, 'Chọn ảnh món.');
    const data = await prepareProductImage(file.buffer);
    const pk = await this.repository.storePhoto(data);
    await this.db.audit(user, 'Tải ảnh món', pk);
    return { photo: '/api/photos/' + pk };
  }
  async save(command: StaffCommand, body: SaveProductDto) {
    const { id: pk, recipe, variants, toppings, ...input } = body;
    requireRule(
      new Set(recipe.map((r) => r.ingredient_id)).size === recipe.length,
      'Một nguyên liệu chỉ nên xuất hiện một lần.',
    );
    requireRule(
      new Set(toppings.map((t) => t.name.toLowerCase())).size === toppings.length,
      'Trùng tên món thêm.',
    );
    requireRule(
      new Set(variants.map((r) => r.name.toLowerCase())).size === variants.length,
      'Trùng tên kích cỡ.',
    );
    return this.commands.run(command, async (db, user) => {
      const required = [...new Set([...recipe, ...toppings].map((r) => r.ingredient_id))];
      if (input.active && required.length) {
        const valid = await this.repository.activeIngredients(db, required);
        requireRule(valid.length === required.length, 'Có nguyên liệu đã ngừng sử dụng.');
      }
      if (input.photo.startsWith('/api/'))
        await this.repository.requirePhoto(db, id.parse(input.photo.split('/').at(-1)));
      const saved = await this.repository.saveProduct(db, pk, input, variants);
      await this.repository.clearRecipe(db, saved);
      for (const r of recipe) await this.repository.addIngredient(db, saved, r);
      await this.repository.clearToppings(db, saved);
      for (const [index, t] of toppings.entries()) await this.repository.addTopping(db, saved, t, index);
      await db.audit(user, pk ? 'Sửa món' : 'Thêm món', input.name, {
        id: saved,
        price: input.price,
        active: input.active,
      });
      return { id: saved };
    });
  }
  async starter(command: StaffCommand) {
    return this.commands.run(command, async (db, user) => {
      requireRule(
        !(await this.repository.hasCatalog(db)),
        'Chỉ dùng thực đơn khởi đầu khi chưa có món, nguyên liệu và bàn.',
      );
      await starter(db);
      await db.audit(user, 'Tạo dữ liệu khởi đầu', '16 món, 12 bàn, chưa nhập hàng');
      return { ok: true };
    });
  }
}
