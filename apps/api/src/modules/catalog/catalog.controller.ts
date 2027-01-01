import { type User } from '#shared/model';
import { Body, Controller, Get, Inject, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { type StaffCommand } from '../../common/commands/command-context';
import { Me, Public, Roles } from '../../common/decorators/access.decorator';
import { StaffAction } from '../../common/decorators/command.decorator';
import { IdParam } from '../../common/decorators/id-param.decorator';
import { CatalogService } from './catalog.service';
import { saveProductPipe, type SaveProductDto } from './dto/catalog.dto';

@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly service: CatalogService) {}
  @Get('catalog')
  catalog(@Me() user: User) {
    return this.service.catalog(user);
  }
  @Public()
  @Get('photos/:id')
  async photo(@IdParam() pk: string, @Res() res: Response) {
    const data = await this.service.photo(pk);
    if (!data) return res.sendStatus(404);
    res.type('webp').set('Cache-Control', 'public, max-age=31536000, immutable').send(data);
  }
  @Roles('owner', 'manager')
  @Post('photos')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }),
  )
  upload(@UploadedFile() file: { buffer: Buffer } | undefined, @Me() user: User) {
    return this.service.upload(file, user);
  }
  @Roles('owner', 'manager')
  @Post('catalog/product')
  save(@StaffAction() command: StaffCommand, @Body(saveProductPipe) body: SaveProductDto) {
    return this.service.save(command, body);
  }
  @Roles('owner')
  @Post('catalog/starter')
  starter(@StaffAction() command: StaffCommand) {
    return this.service.starter(command);
  }
}
