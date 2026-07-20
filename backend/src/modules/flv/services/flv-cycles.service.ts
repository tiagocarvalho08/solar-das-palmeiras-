import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Cycle, CycleStatus } from '../entities/cycle.entity';
import { CycleItem } from '../entities/cycle-item.entity';
import { Store } from '../entities/store.entity';
import { Product } from '../entities/product.entity';
import { ProductSupplier } from '../entities/product-supplier.entity';
import { StoreOrder, StoreOrderStatus } from '../entities/store-order.entity';
import { StoreOrderItem, StoreOrderItemStatus } from '../entities/store-order-item.entity';
import { StockHistory } from '../entities/stock-history.entity';
import { CreateCycleDto } from '../dto/order.dto';

const INSERT_CHUNK_SIZE = 500;

@Injectable()
export class FlvCyclesService {
    constructor(
        @InjectRepository(Cycle)
        private readonly cycleRepository: Repository<Cycle>,
        @InjectRepository(CycleItem)
        private readonly cycleItemRepository: Repository<CycleItem>,
        @InjectRepository(Store)
        private readonly storeRepository: Repository<Store>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(ProductSupplier)
        private readonly productSupplierRepository: Repository<ProductSupplier>,
        @InjectRepository(StoreOrder)
        private readonly storeOrderRepository: Repository<StoreOrder>,
        @InjectRepository(StoreOrderItem)
        private readonly storeOrderItemRepository: Repository<StoreOrderItem>,
        @InjectRepository(StockHistory)
        private readonly stockHistoryRepository: Repository<StockHistory>
    ) {}

    async findActiveCycle(): Promise<Cycle | null> {
        // Retorna o ciclo mais recente que está em andamento, ou o último ciclo concluído se não houver
        const active = await this.cycleRepository.findOne({
            where: { status: CycleStatus.EM_ANDAMENTO },
            order: { orderDate: 'DESC' }
        });
        if (active) return active;

        return this.cycleRepository.findOne({
            order: { orderDate: 'DESC' }
        });
    }

    async findOne(id: string): Promise<Cycle> {
        const cycle = await this.cycleRepository.findOne({ where: { id } });
        if (!cycle) {
            throw new NotFoundException(`Ciclo com ID ${id} não encontrado`);
        }
        return cycle;
    }

    async findAll(): Promise<Cycle[]> {
        return this.cycleRepository.find({ order: { orderDate: 'DESC' } });
    }

    async createCycle(dto: CreateCycleDto): Promise<Cycle> {
        const orderDate = new Date(dto.orderDate);
        
        // Evitar que a hora quebre a comparação de data única
        orderDate.setUTCHours(0, 0, 0, 0);

        // Previsão de entrega D+2
        const deliveryDate = new Date(orderDate);
        deliveryDate.setDate(deliveryDate.getDate() + 2);

        // Verificar se já existe um ciclo em andamento
        const activeCycle = await this.cycleRepository.findOne({
            where: { status: CycleStatus.EM_ANDAMENTO }
        });
        if (activeCycle) {
            throw new ConflictException(`Já existe um ciclo em andamento (Ciclo do dia ${activeCycle.orderDate.toISOString().split('T')[0]}). Conclua o ciclo atual antes de criar um novo.`);
        }

        const cycle = this.cycleRepository.create({
            orderDate,
            deliveryDate,
            status: CycleStatus.EM_ANDAMENTO
        });

        const savedCycle = await this.cycleRepository.save(cycle);

        const stores = await this.storeRepository.find();
        const products = await this.productRepository.find();

        // 1. Vincular produtos ao ciclo
        for (const product of products) {
            // Achar fornecedor com menor preço para ser o padrão
            const cheapestSupplier = await this.productSupplierRepository.findOne({
                where: { productId: product.id },
                order: { price: 'ASC' }
            });

            await this.cycleItemRepository.save(this.cycleItemRepository.create({
                cycleId: savedCycle.id,
                productId: product.id,
                defaultSupplierId: cheapestSupplier ? cheapestSupplier.supplierId : null
            }));
        }

        // 2. Criar pedidos das lojas
        for (const store of stores) {
            const storeOrder = await this.storeOrderRepository.save(this.storeOrderRepository.create({
                cycleId: savedCycle.id,
                storeId: store.id,
                status: StoreOrderStatus.PENDENTE
            }));

            for (const product of products) {
                // Calcular sugestão inteligente
                const suggestedQty = await this.calculateSuggestion(store.id, product.id);

                await this.storeOrderItemRepository.save(this.storeOrderItemRepository.create({
                    storeOrderId: storeOrder.id,
                    productId: product.id,
                    suggestedQty,
                    orderedQty: null,
                    status: StoreOrderItemStatus.PENDENTE
                }));
            }
        }

        return savedCycle;
    }

    private async calculateSuggestion(storeId: string, productId: string): Promise<number> {
        // Tentar obter o último registro de estoque para o produto/loja
        const latestHistory = await this.stockHistoryRepository.findOne({
            where: { storeId, productId },
            order: { date: 'DESC' }
        });

        // Caso inicial, se não houver dados no banco
        if (!latestHistory) {
            return 50; // Quantidade inicial sugerida padrão para o protótipo
        }

        const currentStock = latestHistory.currentStock;
        const dailyConsumption = latestHistory.historicConsumption;

        // Projeção D+2 (precisamos cobrir o consumo até a entrega chegar em D+2)
        const requiredQty = dailyConsumption * 2;
        const suggestion = requiredQty - currentStock;

        return suggestion > 0 ? Math.ceil(suggestion) : 0;
    }

    private chunk<T>(items: T[], size: number): T[][] {
        const chunks: T[][] = [];
        for (let index = 0; index < items.length; index += size) {
            chunks.push(items.slice(index, index + size));
        }
        return chunks;
    }

    async getCycleDashboard(cycleId: string) {
        const cycle = await this.findOne(cycleId);
        
        const allStores = await this.storeRepository.find();
        const products = await this.productRepository.find();

        // 1. Sincronizar produtos novos com o ciclo na tabela flv_cycle_items (ON CONFLICT DO NOTHING)
        const existingCycleItems = await this.cycleItemRepository.find({
            where: { cycleId }
        });
        const existingProductIdsInCycle = new Set(existingCycleItems.map(ci => ci.productId));
        const missingProductsInCycle = products.filter(prod => !existingProductIdsInCycle.has(prod.id));

        if (missingProductsInCycle.length > 0) {
            const cycleItemsToInsert: any[] = [];
            for (const product of missingProductsInCycle) {
                const cheapestSupplier = await this.productSupplierRepository.findOne({
                    where: { productId: product.id },
                    order: { price: 'ASC' }
                });
                cycleItemsToInsert.push({
                    cycleId,
                    productId: product.id,
                    defaultSupplierId: cheapestSupplier ? cheapestSupplier.supplierId : null
                });
            }

            for (const chunk of this.chunk(cycleItemsToInsert, INSERT_CHUNK_SIZE)) {
                await this.cycleItemRepository
                    .createQueryBuilder()
                    .insert()
                    .into(CycleItem)
                    .values(chunk)
                    .orIgnore()
                    .execute();
            }
        }
        
        // 2. Garantir que todas as lojas tenham ordens no ciclo ativo (ON CONFLICT DO NOTHING)
        const existingStoreOrders = await this.storeOrderRepository.find({
            where: { cycleId }
        });
        const existingStoreIds = new Set(existingStoreOrders.map(o => o.storeId));
        const missingStores = allStores.filter(store => !existingStoreIds.has(store.id));
        
        if (missingStores.length > 0) {
            const ordersToInsert = missingStores.map(store => ({
                cycleId: cycle.id,
                storeId: store.id,
                status: StoreOrderStatus.PENDENTE
            }));

            for (const chunk of this.chunk(ordersToInsert, INSERT_CHUNK_SIZE)) {
                await this.storeOrderRepository
                    .createQueryBuilder()
                    .insert()
                    .into(StoreOrder)
                    .values(chunk)
                    .orIgnore()
                    .execute();
            }
        }

        // 3. Buscar a lista de ordens completa de todas as lojas (agora todas garantidamente possuem ordem)
        let storeOrders = await this.storeOrderRepository.find({
            where: { cycleId },
            relations: ['store', 'items']
        });
        // Filtrar ordens de lojas que foram deletadas (soft-delete)
        storeOrders = storeOrders.filter(order => order.store !== null);

        // 4. Garantir que cada ordem de loja tenha todos os produtos sincronizados (ON CONFLICT DO NOTHING)
        const itemsToInsert: any[] = [];
        for (const order of storeOrders) {
            const existingProductIds = new Set(order.items.map(item => item.productId));
            const missingProducts = products.filter(prod => !existingProductIds.has(prod.id));
            
            for (const product of missingProducts) {
                const suggestedQty = await this.calculateSuggestion(order.storeId, product.id);
                itemsToInsert.push({
                    storeOrderId: order.id,
                    productId: product.id,
                    suggestedQty,
                    orderedQty: null,
                    status: StoreOrderItemStatus.PENDENTE
                });
            }
        }

        if (itemsToInsert.length > 0) {
            for (const chunk of this.chunk(itemsToInsert, INSERT_CHUNK_SIZE)) {
                await this.storeOrderItemRepository
                    .createQueryBuilder()
                    .insert()
                    .into(StoreOrderItem)
                    .values(chunk)
                    .orIgnore()
                    .execute();
            }

            // Recarregar os dados do dashboard atualizados
            storeOrders = await this.storeOrderRepository.find({
                where: { cycleId },
                relations: ['store', 'items']
            });
            storeOrders = storeOrders.filter(order => order.store !== null);
        }

        const storesList = storeOrders.map(order => {
            const totalItems = order.items.length;
            const answeredItems = order.items.filter(item => item.status !== StoreOrderItemStatus.PENDENTE).length;
            const progress = totalItems > 0 ? Math.round((answeredItems / totalItems) * 100) : 0;

            // Atualiza status do pedido se necessário
            let currentStatus = order.status;
            if (progress === 100 && order.status !== StoreOrderStatus.CONCLUIDO) {
                currentStatus = StoreOrderStatus.CONCLUIDO;
                this.storeOrderRepository.update(order.id, { status: StoreOrderStatus.CONCLUIDO });
            } else if (progress > 0 && progress < 100 && order.status !== StoreOrderStatus.EM_ANDAMENTO) {
                currentStatus = StoreOrderStatus.EM_ANDAMENTO;
                this.storeOrderRepository.update(order.id, { status: StoreOrderStatus.EM_ANDAMENTO });
            }

            return {
                id: order.id,
                storeId: order.storeId,
                code: order.store.code,
                name: order.store.name,
                region: order.store.region,
                cd: order.store.cd,
                manager: order.store.manager,
                progress,
                status: currentStatus,
                itemsCount: `${answeredItems}/${totalItems}`
            };
        });

        const totalStores = storesList.length;
        const completedStores = storesList.filter(s => s.status === StoreOrderStatus.CONCLUIDO).length;
        const pendingStores = storesList.filter(s => s.status === StoreOrderStatus.PENDENTE).length;
        const inProgressStores = storesList.filter(s => s.status === StoreOrderStatus.EM_ANDAMENTO).length;

        const cycleProgress = totalStores > 0 ? Math.round((completedStores / totalStores) * 100) : 0;

        return {
            cycle: {
                id: cycle.id,
                orderDate: cycle.orderDate,
                deliveryDate: cycle.deliveryDate,
                status: cycle.status
            },
            summary: {
                totalStores,
                completedStores,
                pendingStores,
                inProgressStores,
                cycleProgress
            },
            stores: storesList
        };
    }
    async concludeCycle(cycleId: string): Promise<Cycle> {
        const cycle = await this.findOne(cycleId);
        cycle.status = CycleStatus.CONCLUIDO;
        return this.cycleRepository.save(cycle);
    }

    async reopenCycle(cycleId: string): Promise<Cycle> {
        const cycle = await this.findOne(cycleId);

        // Regra: só pode ter 1 ciclo EM_ANDAMENTO por vez.
        // Se houver outro ciclo ativo (EM_ANDAMENTO), lança erro.
        const activeCycle = await this.cycleRepository.findOne({
            where: { status: CycleStatus.EM_ANDAMENTO }
        });
        if (activeCycle && activeCycle.id !== cycleId) {
            throw new ConflictException(`Já existe outro ciclo em andamento (Ciclo do dia ${activeCycle.orderDate.toISOString().split('T')[0]}). Conclua o ciclo atual antes de reabrir este.`);
        }

        cycle.status = CycleStatus.EM_ANDAMENTO;
        return this.cycleRepository.save(cycle);
    }
}

