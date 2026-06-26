import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { PurchaseOrder, PurchaseOrderStatus } from '../entities/purchase-order.entity';
import { PurchaseOrderItem } from '../entities/purchase-order-item.entity';
import { CycleItem } from '../entities/cycle-item.entity';
import { StoreOrderItem, StoreOrderItemStatus } from '../entities/store-order-item.entity';
import { Supplier } from '../entities/supplier.entity';
import { Product } from '../entities/product.entity';
import { Cycle, CycleStatus } from '../entities/cycle.entity';
import { v4 as uuidv4 } from 'uuid';
import * as XLSX from 'xlsx';

@Injectable()
export class FlvPurchaseOrdersService implements OnModuleInit {
    constructor(
        @InjectRepository(PurchaseOrder)
        private readonly purchaseOrderRepository: Repository<PurchaseOrder>,
        @InjectRepository(PurchaseOrderItem)
        private readonly purchaseOrderItemRepository: Repository<PurchaseOrderItem>,
        @InjectRepository(CycleItem)
        private readonly cycleItemRepository: Repository<CycleItem>,
        @InjectRepository(StoreOrderItem)
        private readonly storeOrderItemRepository: Repository<StoreOrderItem>,
        @InjectRepository(Supplier)
        private readonly supplierRepository: Repository<Supplier>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(Cycle)
        private readonly cycleRepository: Repository<Cycle>
    ) {}

    async onModuleInit() {
        try {
            await this.cycleItemRepository.query(
                `ALTER TABLE flv_cycle_items ADD COLUMN IF NOT EXISTS adjusted_qty integer NULL;`
            );
        } catch (e) {
            console.error('Erro ao adicionar coluna adjusted_qty em flv_cycle_items:', e);
        }
    }


    // Obter consolidação dos itens do ciclo para a Tela 3
    async getConsolidation(cycleId: string) {
        const cycleItems = await this.cycleItemRepository.find({
            where: { cycleId },
            relations: ['product', 'product.category', 'defaultSupplier']
        });
        await this.populateDeletedProducts(cycleItems);
        await this.populateDeletedSuppliers(cycleItems);

        const result: any[] = [];

        for (const item of cycleItems) {
            // Buscar demandas confirmadas das lojas para esse produto no ciclo
            const orderItems = await this.storeOrderItemRepository.createQueryBuilder('soi')
                .innerJoinAndSelect('soi.storeOrder', 'so')
                .innerJoinAndSelect('so.store', 'store')
                .where('so.cycleId = :cycleId', { cycleId })
                .andWhere('soi.productId = :productId', { productId: item.productId })
                .andWhere('soi.status = :status', { status: StoreOrderItemStatus.CONFIRMADO })
                .getMany();

            const totalDemand = orderItems.reduce((acc, curr) => acc + (curr.orderedQty || 0), 0);
            const finalDemand = item.adjustedQty !== null ? item.adjustedQty : totalDemand;
            if (finalDemand <= 0) continue;

            const demands = orderItems.map(oi => ({
                storeId: oi.storeOrder.storeId,
                storeCode: oi.storeOrder.store.code,
                storeName: oi.storeOrder.store.name,
                orderedQty: oi.orderedQty,
                unit: item.product.unit
            }));

            result.push({
                productId: item.productId,
                productName: item.product.name,
                categoryName: item.product.category.name,
                unit: item.product.unit,
                boxWeight: item.product.boxWeight,
                photoUrl: item.product.photoUrl,
                totalDemand: finalDemand,
                originalDemand: totalDemand,
                wasAdjusted: item.adjustedQty !== null,
                defaultSupplierId: item.defaultSupplierId,
                defaultSupplierName: item.defaultSupplier ? item.defaultSupplier.name : null,
                demands
            });
        }


        return result;
    }

    // Atualizar a indicação do fornecedor de um produto no ciclo
    async updateProductSupplier(cycleId: string, productId: string, supplierId: string): Promise<CycleItem> {
        const cycle = await this.cycleRepository.findOne({ where: { id: cycleId } });
        if (cycle && cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite alterações de fornecedores.');
        }

        const cycleItem = await this.cycleItemRepository.findOne({
            where: { cycleId, productId }
        });
        if (!cycleItem) {
            throw new NotFoundException('Item do ciclo não encontrado.');
        }

        cycleItem.defaultSupplierId = supplierId;
        return this.cycleItemRepository.save(cycleItem);
    }

    // Listar pedidos de compra por fornecedor para a Tela 4
    async getSuppliersSummary(cycleId: string) {
        // Garantir sincronização dos pedidos gerados com a consolidação atual
        await this.syncPurchaseOrders(cycleId);

        // Encontrar todos os fornecedores cadastrados
        const suppliers = await this.supplierRepository.find({ withDeleted: true });
        const cycleItems = await this.cycleItemRepository.find({ where: { cycleId }, relations: ['product'] });
        await this.populateDeletedProducts(cycleItems);

        const summary: any[] = [];

        for (const supplier of suppliers) {
            // Verificar quais produtos do ciclo estão direcionados a este fornecedor
            const targetedItems = cycleItems.filter(ci => ci.defaultSupplierId === supplier.id);
            if (targetedItems.length === 0) continue;

            const itemsList: any[] = [];
            let totalVolume = 0;

            for (const item of targetedItems) {
                // Somar demandas das lojas
                const orderItems = await this.storeOrderItemRepository.createQueryBuilder('soi')
                    .innerJoin('soi.storeOrder', 'so')
                    .where('so.cycleId = :cycleId', { cycleId })
                    .andWhere('soi.productId = :productId', { productId: item.productId })
                    .andWhere('soi.status = :status', { status: StoreOrderItemStatus.CONFIRMADO })
                    .getMany();

                const totalDemand = orderItems.reduce((acc, curr) => acc + (curr.orderedQty || 0), 0);
                const finalDemand = item.adjustedQty !== null ? item.adjustedQty : totalDemand;

                if (finalDemand > 0) {
                    itemsList.push({
                        productId: item.productId,
                        productName: item.product.name,
                        unit: item.product.unit,
                        quantity: finalDemand
                    });
                    totalVolume += finalDemand;
                }
            }

            if (itemsList.length === 0) continue;

            // Verificar se o pedido de compra já foi gerado
            const existingPO = await this.purchaseOrderRepository.findOne({
                where: { cycleId, supplierId: supplier.id },
                relations: ['items']
            });

            summary.push({
                supplierId: supplier.id,
                supplierName: supplier.name,
                email: supplier.email,
                phone: supplier.phone,
                cnpj: supplier.cnpj,
                itemsCount: itemsList.length,
                totalVolume,
                items: itemsList,
                isGenerated: !!existingPO,
                po: existingPO ? {
                    id: existingPO.id,
                    code: existingPO.code,
                    token: existingPO.token,
                    status: existingPO.status,
                    generatedAt: existingPO.generatedAt
                } : null
            });
        }

        return summary;
    }

    // Confirmar e Gerar Pedido para um fornecedor
    async generatePurchaseOrder(cycleId: string, supplierId: string): Promise<PurchaseOrder> {
        const cycle = await this.cycleRepository.findOne({ where: { id: cycleId } });
        if (cycle && cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite geração de novos pedidos de compra.');
        }

        // Garantir sincronização antes de criar/retornar
        await this.syncPurchaseOrders(cycleId);

        // Verificar se já existe
        let existing = await this.purchaseOrderRepository.findOne({
            where: { cycleId, supplierId },
            relations: ['items', 'items.product', 'supplier']
        });
        if (existing) {
            await this.populateDeletedPO(existing);
            return existing;
        }

        const supplier = await this.supplierRepository.findOne({ where: { id: supplierId }, withDeleted: true });
        if (!supplier) {
            throw new NotFoundException('Fornecedor não encontrado.');
        }

        // Buscar produtos do ciclo direcionados a este fornecedor
        const cycleItems = await this.cycleItemRepository.find({
            where: { cycleId, defaultSupplierId: supplierId },
            relations: ['product']
        });
        await this.populateDeletedProducts(cycleItems);

        if (cycleItems.length === 0) {
            throw new BadRequestException('Não há itens direcionados a este fornecedor para este ciclo.');
        }

        // Gerar itens de compra consolidando demandas
        const itemsToCreate: any[] = [];
        let totalVolume = 0;

        for (const item of cycleItems) {
            const orderItems = await this.storeOrderItemRepository.createQueryBuilder('soi')
                .innerJoin('soi.storeOrder', 'so')
                .where('so.cycleId = :cycleId', { cycleId })
                .andWhere('soi.productId = :productId', { productId: item.productId })
                .andWhere('soi.status = :status', { status: StoreOrderItemStatus.CONFIRMADO })
                .getMany();

            const totalDemand = orderItems.reduce((acc, curr) => acc + (curr.orderedQty || 0), 0);
            const finalDemand = item.adjustedQty !== null ? item.adjustedQty : totalDemand;

            if (finalDemand > 0) {
                itemsToCreate.push({
                    productId: item.productId,
                    quantity: finalDemand,
                    unit: item.product.unit
                });
                totalVolume += finalDemand;
            }
        }


        if (itemsToCreate.length === 0) {
            throw new BadRequestException('Não há demanda confirmada de lojas para os produtos deste fornecedor.');
        }

        // Criar código único FLV-XXXXXX-SXXXX
        const randNum = Math.floor(100000 + Math.random() * 900000);
        const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
        const code = `FLV-${randNum}-${randStr}`;
        const token = uuidv4();

        const po = this.purchaseOrderRepository.create({
            cycleId,
            supplierId,
            code,
            token,
            status: PurchaseOrderStatus.PENDENTE,
            totalVolume
        });

        const savedPO = await this.purchaseOrderRepository.save(po);

        // Criar itens
        for (const itemData of itemsToCreate) {
            await this.purchaseOrderItemRepository.save(this.purchaseOrderItemRepository.create({
                purchaseOrderId: savedPO.id,
                productId: itemData.productId,
                quantity: itemData.quantity,
                unit: itemData.unit
            }));
        }

        const found = await this.purchaseOrderRepository.findOne({
            where: { id: savedPO.id },
            relations: ['items', 'items.product', 'supplier']
        });
        if (!found) {
            throw new NotFoundException('Erro ao carregar o pedido de compra recém-gerado.');
        }
        await this.populateDeletedPO(found);
        return found;
    }

    // Portal do Fornecedor Público (Get por Token)
    async getPublicOrder(token: string) {
        let po = await this.purchaseOrderRepository.findOne({
            where: { token }
        });

        if (!po) {
            throw new NotFoundException('Pedido de compra não encontrado ou token inválido.');
        }

        // Sincronizar dados para garantir que o portal exiba as quantidades corretas e atuais
        await this.syncPurchaseOrders(po.cycleId);

        po = await this.purchaseOrderRepository.findOne({
            where: { token },
            relations: ['items', 'items.product', 'items.product.category', 'supplier', 'cycle']
        });

        if (!po) {
            throw new NotFoundException('Pedido de compra não encontrado ou token inválido.');
        }

        await this.populateDeletedPO(po);
        return po;
    }

    // Atualizar Status pelo Fornecedor (ou pela coordenação)
    async updateStatus(id: string, status: PurchaseOrderStatus): Promise<PurchaseOrder> {
        const po = await this.purchaseOrderRepository.findOne({ where: { id } });
        if (!po) {
            throw new NotFoundException('Pedido de compra não encontrado.');
        }

        po.status = status;
        return this.purchaseOrderRepository.save(po);
    }

    // Sincronizar todos os pedidos de compra ativos do ciclo com a consolidação atual
    async syncPurchaseOrders(cycleId: string): Promise<void> {
        const cycle = await this.cycleRepository.findOne({ where: { id: cycleId } });
        if (!cycle || cycle.status === CycleStatus.CONCLUIDO) {
            return;
        }

        const cycleItems = await this.cycleItemRepository.find({
            where: { cycleId },
            relations: ['product']
        });
        await this.populateDeletedProducts(cycleItems);

        const existingPOs = await this.purchaseOrderRepository.find({
            where: { cycleId },
            relations: ['items']
        });

        const supplierItemsMap = new Map<string, { productId: string; quantity: number; unit: string }[]>();

        for (const item of cycleItems) {
            if (!item.defaultSupplierId) continue;

            const orderItems = await this.storeOrderItemRepository.createQueryBuilder('soi')
                .innerJoin('soi.storeOrder', 'so')
                .where('so.cycleId = :cycleId', { cycleId })
                .andWhere('soi.productId = :productId', { productId: item.productId })
                .andWhere('soi.status = :status', { status: StoreOrderItemStatus.CONFIRMADO })
                .getMany();

            const totalDemand = orderItems.reduce((acc, curr) => acc + (curr.orderedQty || 0), 0);
            const finalDemand = item.adjustedQty !== null ? item.adjustedQty : totalDemand;

            if (finalDemand > 0) {
                if (!supplierItemsMap.has(item.defaultSupplierId)) {
                    supplierItemsMap.set(item.defaultSupplierId, []);
                }
                supplierItemsMap.get(item.defaultSupplierId)!.push({
                    productId: item.productId,
                    quantity: finalDemand,
                    unit: item.product ? item.product.unit : 'cx'
                });
            }
        }

        for (const po of existingPOs) {
            const newItems = supplierItemsMap.get(po.supplierId) || [];

            if (newItems.length === 0) {
                await this.purchaseOrderRepository.delete(po.id);
                continue;
            }

            // Deleta os itens do banco de dados diretamente para evitar violação de UNIQUE constraints ao reinserir
            await this.purchaseOrderItemRepository.delete({ purchaseOrderId: po.id });

            let totalVolume = 0;
            const itemsToSave: PurchaseOrderItem[] = [];
            for (const itemData of newItems) {
                const item = this.purchaseOrderItemRepository.create({
                    purchaseOrderId: po.id,
                    productId: itemData.productId,
                    quantity: itemData.quantity,
                    unit: itemData.unit
                });
                itemsToSave.push(item);
                totalVolume += itemData.quantity;
            }
            await this.purchaseOrderItemRepository.save(itemsToSave);

            // Atualiza apenas o volume total diretamente para evitar que o TypeORM tente salvar a relação de itens antiga em memória
            await this.purchaseOrderRepository.update(po.id, { totalVolume });
        }
    }

    private async populateDeletedProducts(cycleItems: CycleItem[]): Promise<void> {
        const missingProductIds = cycleItems
            .filter(item => !item.product)
            .map(item => item.productId);

        if (missingProductIds.length > 0) {
            const deletedProducts = await this.productRepository.find({
                where: { id: In(missingProductIds) },
                withDeleted: true,
                relations: ['category']
            });
            const productMap = new Map(deletedProducts.map(p => [p.id, p]));
            for (const item of cycleItems) {
                if (!item.product && productMap.has(item.productId)) {
                    item.product = productMap.get(item.productId)!;
                }
            }
        }
    }

    private async populateDeletedSuppliers(cycleItems: CycleItem[]): Promise<void> {
        const missingSupplierIds = cycleItems
            .filter(item => item.defaultSupplierId && !item.defaultSupplier)
            .map(item => item.defaultSupplierId!);

        if (missingSupplierIds.length > 0) {
            const deletedSuppliers = await this.supplierRepository.find({
                where: { id: In(missingSupplierIds) },
                withDeleted: true
            });
            const supplierMap = new Map(deletedSuppliers.map(s => [s.id, s]));
            for (const item of cycleItems) {
                if (item.defaultSupplierId && !item.defaultSupplier && supplierMap.has(item.defaultSupplierId)) {
                    item.defaultSupplier = supplierMap.get(item.defaultSupplierId)!;
                }
            }
        }
    }

    private async populateDeletedPO(po: PurchaseOrder | null): Promise<void> {
        if (!po) return;
        if (!po.supplier) {
            const supplier = await this.supplierRepository.findOne({
                where: { id: po.supplierId },
                withDeleted: true
            });
            if (supplier) po.supplier = supplier;
        }
        if (po.items) {
            const missingProductIds = po.items
                .filter(item => !item.product)
                .map(item => item.productId);

            if (missingProductIds.length > 0) {
                const deletedProducts = await this.productRepository.find({
                    where: { id: In(missingProductIds) },
                    withDeleted: true,
                    relations: ['category']
                });
                const productMap = new Map(deletedProducts.map(p => [p.id, p]));
                for (const item of po.items) {
                    if (!item.product && productMap.has(item.productId)) {
                        item.product = productMap.get(item.productId)!;
                    }
                }
            }
        }
    }

    // Exportar Consolidação para Buffer Excel
    async exportConsolidationExcel(cycleId: string): Promise<Buffer> {
        const cycle = await this.cycleRepository.findOne({ where: { id: cycleId } });
        if (!cycle) {
            throw new NotFoundException('Ciclo não encontrado.');
        }

        const data = await this.getConsolidation(cycleId);
        
        const wb = XLSX.utils.book_new();
        const rows = data.map(item => ({
            'ID do Produto': item.productId,
            'Produto': item.productName,
            'Categoria': item.categoryName,
            'Unidade': item.unit,
            'Quantidade Total': item.totalDemand,
            'ID do Fornecedor': item.defaultSupplierId || '',
            'Fornecedor': item.defaultSupplierName || ''
        }));

        const ws = XLSX.utils.json_to_sheet(rows);
        
        // Ajustar largura das colunas
        ws['!cols'] = [
            { wch: 38 }, // ID do Produto
            { wch: 30 }, // Produto
            { wch: 20 }, // Categoria
            { wch: 10 }, // Unidade
            { wch: 18 }, // Quantidade Total
            { wch: 38 }, // ID do Fornecedor
            { wch: 30 }  // Fornecedor
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'Consolidação');
        const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
        return buffer;
    }

    // Importar Consolidação do Excel
    async importConsolidationExcel(cycleId: string, fileBuffer: Buffer): Promise<{ updatedCount: number }> {
        const cycle = await this.cycleRepository.findOne({ where: { id: cycleId } });
        if (!cycle) {
            throw new NotFoundException('Ciclo não encontrado.');
        }
        if (cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite alterações.');
        }

        const wb = XLSX.read(fileBuffer, { type: 'buffer' });
        const sheetName = wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);

        let updatedCount = 0;

        for (const row of rows) {
            const productId = row['ID do Produto'];
            const supplierId = row['ID do Fornecedor'];
            const quantity = Number(row['Quantidade Total']);

            if (!productId) {
                continue;
            }

            // Validar se o item do ciclo existe
            const cycleItem = await this.cycleItemRepository.findOne({
                where: { cycleId, productId }
            });

            if (cycleItem) {
                let updated = false;

                // 1. Atualizar fornecedor se fornecido
                if (supplierId) {
                    const supplier = await this.supplierRepository.findOne({
                        where: { id: supplierId },
                        withDeleted: true
                    });
                    if (supplier && cycleItem.defaultSupplierId !== supplierId) {
                        cycleItem.defaultSupplierId = supplierId;
                        updated = true;
                    }
                }

                // 2. Atualizar quantidade se fornecida e válida
                if (!isNaN(quantity) && quantity >= 0) {
                    if (cycleItem.adjustedQty !== quantity) {
                        cycleItem.adjustedQty = quantity;
                        updated = true;
                    }
                }

                if (updated) {
                    await this.cycleItemRepository.save(cycleItem);
                    updatedCount++;
                }
            }
        }

        return { updatedCount };
    }

}
