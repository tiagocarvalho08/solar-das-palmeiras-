import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MenuGroupItem } from './entities/menu-group-item.entity';
import { SaveMenuGroupMenuDto } from './dto/menu-group-item.dto';
import { PermissionGroupsService } from '../permissions/permission-groups.service';
import { CustomizationService } from '../customization/customization.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class MenuService {
    constructor(
        @InjectRepository(MenuGroupItem)
        private readonly menuGroupItemRepo: Repository<MenuGroupItem>,
        @Inject(forwardRef(() => PermissionGroupsService))
        private readonly permissionGroupsService: PermissionGroupsService,
        private readonly customizationService: CustomizationService,
        private readonly auditService: AuditService,
    ) {}

    /**
     * Busca os itens de menu configurados para um determinado grupo.
     */
    async getGroupMenu(groupId: string): Promise<MenuGroupItem[]> {
        return this.menuGroupItemRepo.find({
            where: { groupId },
            order: { order: 'ASC' }
        });
    }

    /**
     * Salva (sobrescreve) a lista de itens de menu de um grupo de acesso.
     * Os valores de order são inferidos sequencialmente com base no índice no array.
     */
    async saveGroupMenu(
        groupId: string,
        dto: SaveMenuGroupMenuDto,
        userId: string,
        userName: string
    ): Promise<MenuGroupItem[]> {
        // Remover os itens existentes do grupo
        await this.menuGroupItemRepo.delete({ groupId });

        // Mapear os novos itens e inferir a ordem baseada no index
        const entities = dto.items.map((item, index) => {
            return this.menuGroupItemRepo.create({
                groupId,
                label: item.label,
                path: item.path,
                icon: item.icon,
                order: index + 1 // Ordem automática sequencial
            });
        });

        const saved = await this.menuGroupItemRepo.save(entities);

        // Registrar no log de Auditoria
        await this.auditService.registerEvent({
            operation: 'MENU_GROUP_UPDATED',
            user: { id: userId, name: userName },
            moduleName: 'menu',
            detail: {
                groupId,
                itemsCount: saved.length,
                items: saved.map(item => ({ label: item.label, path: item.path, order: item.order }))
            }
        });

        return saved;
    }

    /**
     * Consolida o menu personalizado do usuário com base em seus perfis/grupos ativos.
     * Se não possuir grupos ou se os grupos não possuírem menus cadastrados, faz fallback para o padrão global (Settings).
     */
    async getMyConsolidatedMenu(userId: string): Promise<any[]> {
        try {
            // 1. Obter grupos de acesso ativos aos quais o usuário pertence
            const userGroups = await this.permissionGroupsService.findGroupsByUser(userId);
            
            if (userGroups && userGroups.length > 0) {
                const groupIds = userGroups
                    .filter(g => g.status === 'ACTIVE')
                    .map(g => g.id);

                if (groupIds.length > 0) {
                    // 2. Buscar itens de menu associados a esses grupos
                    const menuItems = await this.menuGroupItemRepo.createQueryBuilder('item')
                        .where('item.groupId IN (:...groupIds)', { groupIds })
                        .orderBy('item.order', 'ASC')
                        .getMany();

                    if (menuItems && menuItems.length > 0) {
                        // 3. Consolidar itens (remover duplicidades por caminho/path)
                        const pathMap = new Map<string, MenuGroupItem>();
                        
                        menuItems.forEach(item => {
                            if (!pathMap.has(item.path)) {
                                pathMap.set(item.path, item);
                            } else {
                                // Se for duplicado, mantém o que tem menor order (maior prioridade)
                                const existing = pathMap.get(item.path);
                                if (existing && item.order < existing.order) {
                                    pathMap.set(item.path, item);
                                }
                            }
                        });

                        // Converte o map de volta para lista e ordena por order
                        const consolidatedList = Array.from(pathMap.values());
                        consolidatedList.sort((a, b) => a.order - b.order);

                        return consolidatedList;
                    }
                }
            }
        } catch (error) {
            console.error('[MenuService] Erro ao consolidar menu do usuário:', error);
        }

        // 4. Fallback: Se não tem grupo ou se os grupos não têm menu definido, busca do CustomizationService
        try {
            const settings = await this.customizationService.getSettings();
            if (settings && settings.menuItems) {
                const globalItems = settings.menuItems.map((item, idx) => ({
                    id: item.id || `global_${idx}`,
                    label: item.label,
                    path: item.path,
                    icon: item.icon,
                    order: item.order || idx + 1
                }));
                globalItems.sort((a, b) => a.order - b.order);
                return globalItems;
            }
        } catch (error) {
            console.error('[MenuService] Erro ao carregar menu global default:', error);
        }

        return [];
    }
}
