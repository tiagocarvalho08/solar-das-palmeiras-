import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchaseOrder, PurchaseOrderStatus } from '../entities/purchase-order.entity';
import { PurchaseOrderItem } from '../entities/purchase-order-item.entity';
import { CycleItem } from '../entities/cycle-item.entity';
import { StoreOrderItem, StoreOrderItemStatus } from '../entities/store-order-item.entity';
import { Supplier } from '../entities/supplier.entity';
import { Product } from '../entities/product.entity';
import { Cycle } from '../entities/cycle.entity';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class FlvPurchaseOrdersService {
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

    // Obter consolidação dos itens do ciclo para a Tela 3
    async getConsolidation(cycleId: string) {
        const cycleItems = await this.cycleItemRepository.find({
            where: { cycleId },
            relations: ['product', 'product.category', 'defaultSupplier']
        });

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
                totalDemand,
                defaultSupplierId: item.defaultSupplierId,
                defaultSupplierName: item.defaultSupplier ? item.defaultSupplier.name : null,
                demands
            });
        }

        return result;
    }

    // Atualizar a indicação do fornecedor de um produto no ciclo
    async updateProductSupplier(cycleId: string, productId: string, supplierId: string): Promise<CycleItem> {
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
        // Encontrar todos os fornecedores cadastrados
        const suppliers = await this.supplierRepository.find();
        const cycleItems = await this.cycleItemRepository.find({ where: { cycleId }, relations: ['product'] });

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

                if (totalDemand > 0) {
                    itemsList.push({
                        productId: item.productId,
                        productName: item.product.name,
                        unit: item.product.unit,
                        quantity: totalDemand
                    });
                    totalVolume += totalDemand;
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
        // Verificar se já existe
        let existing = await this.purchaseOrderRepository.findOne({
            where: { cycleId, supplierId },
            relations: ['items']
        });
        if (existing) {
            return existing;
        }

        const supplier = await this.supplierRepository.findOne({ where: { id: supplierId } });
        if (!supplier) {
            throw new NotFoundException('Fornecedor não encontrado.');
        }

        // Buscar produtos do ciclo direcionados a este fornecedor
        const cycleItems = await this.cycleItemRepository.find({
            where: { cycleId, defaultSupplierId: supplierId },
            relations: ['product']
        });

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

            if (totalDemand > 0) {
                itemsToCreate.push({
                    productId: item.productId,
                    quantity: totalDemand,
                    unit: item.product.unit
                });
                totalVolume += totalDemand;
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
        return found;
    }

    // Portal do Fornecedor Público (Get por Token)
    async getPublicOrder(token: string) {
        const po = await this.purchaseOrderRepository.findOne({
            where: { token },
            relations: ['items', 'items.product', 'supplier', 'cycle']
        });

        if (!po) {
            throw new NotFoundException('Pedido de compra não encontrado ou token inválido.');
        }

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
}
