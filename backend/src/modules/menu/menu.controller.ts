import { Controller, Get, Put, Body, Param, Request } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { MenuService } from './menu.service';
import { SaveMenuGroupMenuDto } from './dto/menu-group-item.dto';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Menu - Governança')
@Controller('menu')
export class MenuController {
    constructor(private readonly menuService: MenuService) {}

    @Get('my-menu')
    @ApiOperation({ summary: 'Obter o menu consolidado do usuário logado' })
    getMyMenu(@Request() req: any) {
        return this.menuService.getMyConsolidatedMenu(req.user.id);
    }

    @Get('groups/:groupId')
    @RequirePermissions({ 'GET': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Obter itens de menu configurados para o grupo' })
    getGroupMenu(@Param('groupId') groupId: string) {
        return this.menuService.getGroupMenu(groupId);
    }

    @Put('groups/:groupId')
    @RequirePermissions({ 'PUT': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Salvar itens de menu para o grupo de acesso' })
    saveGroupMenu(
        @Param('groupId') groupId: string,
        @Body() dto: SaveMenuGroupMenuDto,
        @Request() req: any
    ) {
        return this.menuService.saveGroupMenu(groupId, dto, req.user.id, req.user.fullName);
    }
}
