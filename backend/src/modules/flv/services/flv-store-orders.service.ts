import { Injectable, NotFoundException, BadRequestException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { StoreOrder, StoreOrderStatus } from '../entities/store-order.entity';
import { StoreOrderItem, StoreOrderItemStatus } from '../entities/store-order-item.entity';
import { StockHistory } from '../entities/stock-history.entity';
import { Store } from '../entities/store.entity';
import { Product } from '../entities/product.entity';
import { UpdateStoreOrderItemDto } from '../dto/order.dto';
import { Cycle, CycleStatus } from '../entities/cycle.entity';

@Injectable()
export class FlvStoreOrdersService implements OnModuleInit {
    constructor(
        @InjectRepository(StoreOrder)
        private readonly storeOrderRepository: Repository<StoreOrder>,
        @InjectRepository(StoreOrderItem)
        private readonly storeOrderItemRepository: Repository<StoreOrderItem>,
        @InjectRepository(StockHistory)
        private readonly stockHistoryRepository: Repository<StockHistory>,
        @InjectRepository(Cycle)
        private readonly cycleRepository: Repository<Cycle>
    ) {}

    async onModuleInit() {
        try {
            await this.storeOrderItemRepository.query(
                `ALTER TABLE flv_store_order_items ADD COLUMN IF NOT EXISTS cancel_reason varchar(255) NULL;`
            );
        } catch (e) {
            console.error('Erro ao adicionar coluna cancel_reason em flv_store_order_items:', e);
        }
    }

    async findOrCreateOrder(cycleId: string, storeId: string): Promise<StoreOrder> {
        let order = await this.storeOrderRepository.findOne({
            where: { cycleId, storeId },
            relations: ['items', 'items.product', 'items.product.category', 'store']
        });

        if (order && !order.store) {
            throw new NotFoundException(`Loja com ID ${storeId} não encontrada ou inativa.`);
        }

        if (!order) {
            const store = await this.storeOrderRepository.manager.findOne(Store, { where: { id: storeId } });
            if (!store) {
                throw new NotFoundException(`Loja com ID ${storeId} não encontrada.`);
            }

            // Tentar criar a ordem (com orIgnore para segurança de concorrência)
            await this.storeOrderRepository
                .createQueryBuilder()
                .insert()
                .into(StoreOrder)
                .values({
                    cycleId,
                    storeId,
                    status: StoreOrderStatus.PENDENTE
                })
                .orIgnore()
                .execute();

            // Buscar a ordem criada (que agora garantidamente existe)
            order = await this.storeOrderRepository.findOne({
                where: { cycleId, storeId },
                relations: ['items', 'store']
            }) as StoreOrder;

            if (order && !order.store) {
                throw new NotFoundException(`Loja com ID ${storeId} não encontrada ou inativa.`);
            }
        }

        // Garantir que todos os produtos estejam na ordem (ON CONFLICT DO NOTHING)
        const products = await this.storeOrderRepository.manager.find(Product);
        const existingProductIds = new Set((order.items || []).map(item => item.productId));
        const missingProducts = products.filter(prod => !existingProductIds.has(prod.id));

        if (missingProducts.length > 0) {
            const itemsToInsert: any[] = [];
            for (const product of missingProducts) {
                const suggestedQty = await this.calculateSuggestion(storeId, product.id);
                itemsToInsert.push({
                    storeOrderId: order.id,
                    productId: product.id,
                    suggestedQty,
                    orderedQty: null,
                    status: StoreOrderItemStatus.PENDENTE
                });
            }

            await this.storeOrderItemRepository
                .createQueryBuilder()
                .insert()
                .into(StoreOrderItem)
                .values(itemsToInsert)
                .orIgnore()
                .execute();

            // Recarregar os dados da ordem atualizados
            order = await this.storeOrderRepository.findOne({
                where: { id: order.id },
                relations: ['items', 'items.product', 'items.product.category', 'store']
            }) as StoreOrder;

            if (order && !order.store) {
                throw new NotFoundException(`Loja associada não encontrada ou inativa.`);
            }
        }

        // Buscar todo o histórico de estoque para esta loja de uma vez para calcular projeções em lote
        const allHistory = await this.stockHistoryRepository.find({
            where: { storeId },
            order: { date: 'DESC' }
        });

        const historyByProduct = new Map<string, StockHistory[]>();
        for (const h of allHistory) {
            if (!historyByProduct.has(h.productId)) {
                historyByProduct.set(h.productId, []);
            }
            const list = historyByProduct.get(h.productId)!;
            if (list.length < 7) {
                list.push(h);
            }
        }

        const projectionStartDate = new Date();
        const projectionEndDate = new Date(projectionStartDate);
        projectionEndDate.setDate(projectionStartDate.getDate() + 2);
        const projectionStart = this.toDateKey(projectionStartDate);
        const projectionEnd = this.toDateKey(projectionEndDate);
        const incomingByProductAndDate = await this.getIncomingOrdersByProductAndDate(storeId, projectionStart, projectionEnd);

        // Adicionar projeção calculada em memória para cada item
        if (order && order.items) {
            for (const item of order.items) {
                const historyList = historyByProduct.get(item.productId) || [];
                const cronoHistory = [...historyList].reverse();

                const lastStock = cronoHistory.length > 0 ? cronoHistory[cronoHistory.length - 1].currentStock : 30;
                const avgConsumption = cronoHistory.length > 0 ? cronoHistory[cronoHistory.length - 1].historicConsumption : 15;
                const incomingByDate = incomingByProductAndDate.get(item.productId) || new Map<string, number>();
                const projection = this.buildProjection(lastStock, avgConsumption, incomingByDate);

                (item as any).projection = {
                    points: projection.points,
                    alert: projection.alert,
                    avgConsumption,
                    currentStock: lastStock
                };
            }

            // Ordenação estável por Categoria e Nome do Produto
            order.items.sort((a, b) => {
                const catA = a.product?.category?.name || '';
                const catB = b.product?.category?.name || '';
                if (catA !== catB) {
                    return catA.localeCompare(catB);
                }
                const nameA = a.product?.name || '';
                const nameB = b.product?.name || '';
                return nameA.localeCompare(nameB);
            });
        }

        return order;
    }

    private async calculateSuggestion(storeId: string, productId: string): Promise<number> {
        const latestHistory = await this.stockHistoryRepository.findOne({
            where: { storeId, productId },
            order: { date: 'DESC' }
        });

        if (!latestHistory) {
            return 50;
        }

        const currentStock = latestHistory.currentStock;
        const dailyConsumption = latestHistory.historicConsumption;

        const requiredQty = dailyConsumption * 2;
        const suggestion = requiredQty - currentStock;

        return suggestion > 0 ? Math.ceil(suggestion) : 0;
    }

    async updateOrderItem(itemId: string, dto: UpdateStoreOrderItemDto): Promise<StoreOrderItem> {
        const item = await this.storeOrderItemRepository.findOne({
            where: { id: itemId },
            relations: ['storeOrder']
        });
        if (!item) {
            throw new NotFoundException(`Item do pedido com ID ${itemId} não encontrado.`);
        }

        const cycle = await this.cycleRepository.findOne({ where: { id: item.storeOrder.cycleId } });
        if (cycle && cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite alterações.');
        }

        if (item.storeOrder.status === StoreOrderStatus.CONCLUIDO) {
            throw new BadRequestException('Não é possível modificar itens de um pedido de loja já finalizado.');
        }

        if (dto.status === StoreOrderItemStatus.CANCELADO) {
            item.status = StoreOrderItemStatus.CANCELADO;
            item.orderedQty = null; // Zera quantidade no cancelamento
            item.cancelReason = dto.cancelReason || null;
        } else if (dto.status === StoreOrderItemStatus.CONFIRMADO) {
            item.status = StoreOrderItemStatus.CONFIRMADO;
            item.cancelReason = null; // Limpa motivo se for confirmado
            if (dto.orderedQty !== undefined) {
                item.orderedQty = dto.orderedQty;
            } else {
                // Se não passou quantidade, assume o sugerido
                item.orderedQty = item.suggestedQty;
            }
        } else {
            // PENDENTE (Reabrir item)
            item.status = StoreOrderItemStatus.PENDENTE;
            item.orderedQty = null;
            item.cancelReason = null;
        }

        const saved = await this.storeOrderItemRepository.save(item);

        // Atualizar status geral do pedido para EM_ANDAMENTO
        if (item.storeOrder.status === StoreOrderStatus.PENDENTE) {
            await this.storeOrderRepository.update(item.storeOrder.id, { status: StoreOrderStatus.EM_ANDAMENTO });
        }

        return saved;
    }

    async finalizeOrder(orderId: string): Promise<StoreOrder> {
        const order = await this.storeOrderRepository.findOne({
            where: { id: orderId },
            relations: ['items']
        });
        if (!order) {
            throw new NotFoundException(`Pedido com ID ${orderId} não encontrado.`);
        }

        const cycle = await this.cycleRepository.findOne({ where: { id: order.cycleId } });
        if (cycle && cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite alterações.');
        }

        // Validar se todos os itens foram respondidos
        const pendingItems = order.items.filter(item => item.status === StoreOrderItemStatus.PENDENTE);
        if (pendingItems.length > 0) {
            throw new BadRequestException(`Não é possível finalizar o pedido. Restam ${pendingItems.length} itens pendentes de resposta.`);
        }

        order.status = StoreOrderStatus.CONCLUIDO;
        return this.storeOrderRepository.save(order);
    }

    async recalculatePendingSuggestions(orderId: string): Promise<{ recalculatedCount: number; preservedCount: number; order: StoreOrder }> {
        const order = await this.storeOrderRepository.findOne({
            where: { id: orderId },
            relations: ['items', 'items.product', 'items.product.category', 'store']
        });

        if (!order || !order.store) {
            throw new NotFoundException(`Pedido ou loja associada não encontrados.`);
        }

        const cycle = await this.cycleRepository.findOne({ where: { id: order.cycleId } });
        if (cycle && cycle.status === CycleStatus.CONCLUIDO) {
            throw new BadRequestException('Este ciclo já foi concluído e não permite alterações.');
        }

        if (order.status === StoreOrderStatus.CONCLUIDO) {
            throw new BadRequestException('Não é possível recalcular sugestões de um pedido de loja já finalizado.');
        }

        let recalculatedCount = 0;
        let preservedCount = 0;

        for (const item of order.items) {
            if (item.status !== StoreOrderItemStatus.PENDENTE) {
                preservedCount++;
                continue;
            }

            item.suggestedQty = await this.calculateSuggestion(order.storeId, item.productId);
            recalculatedCount++;
        }

        if (recalculatedCount > 0) {
            await this.storeOrderItemRepository.save(order.items.filter(item => item.status === StoreOrderItemStatus.PENDENTE));
        }

        const refreshedOrder = await this.findOrCreateOrder(order.cycleId, order.storeId);

        return {
            recalculatedCount,
            preservedCount,
            order: refreshedOrder
        };
    }

    async getProductProjection(storeId: string, productId: string) {
        // Obter os últimos 7 dias de histórico
        const historyList = await this.stockHistoryRepository.find({
            where: { storeId, productId },
            order: { date: 'DESC' },
            take: 7
        });

        // Reordenar cronologicamente
        historyList.reverse();

        // Valores de fallback se não houver dados no banco
        const lastStock = historyList.length > 0 ? historyList[historyList.length - 1].currentStock : 30;
        const avgConsumption = historyList.length > 0 ? historyList[historyList.length - 1].historicConsumption : 15;

        // Montar pontos de histórico
        const historyPoints: any[] = historyList.map(h => ({
            date: h.date.toString().split('T')[0],
            stock: h.currentStock,
            consumption: h.historicConsumption,
            isProjection: false
        }));

        // Se histórico estiver vazio, popular fake anterior para visualização no gráfico
        if (historyPoints.length === 0) {
            const today = new Date();
            for (let i = 5; i > 0; i--) {
                const pastDate = new Date();
                pastDate.setDate(today.getDate() - i);
                historyPoints.push({
                    date: pastDate.toISOString().split('T')[0],
                    stock: lastStock + (i * 5),
                    consumption: avgConsumption,
                    isProjection: false
                });
            }
        }

        const projectionStartDate = new Date();
        const projectionEndDate = new Date(projectionStartDate);
        projectionEndDate.setDate(projectionStartDate.getDate() + 2);
        const incomingByProductAndDate = await this.getIncomingOrdersByProductAndDate(
            storeId,
            this.toDateKey(projectionStartDate),
            this.toDateKey(projectionEndDate)
        );
        const incomingByDate = incomingByProductAndDate.get(productId) || new Map<string, number>();
        const projection = this.buildProjection(lastStock, avgConsumption, incomingByDate);

        return {
            points: projection.points,
            alert: projection.alert,
            avgConsumption,
            currentStock: lastStock
        };
    }

    private buildProjection(lastStock: number, avgConsumption: number, incomingByDate: Map<string, number>) {
        const projectionPoints: any[] = [];
        const today = new Date();
        let runningStock = lastStock;
        let alertMessage: string | null = null;

        for (let i = 0; i < 3; i++) {
            const projDate = new Date();
            projDate.setDate(today.getDate() + i);
            const dateKey = this.toDateKey(projDate);
            const incomingQty = incomingByDate.get(dateKey) || 0;

            if (i > 0) {
                runningStock = Math.max(0, runningStock - avgConsumption);
            }

            runningStock += incomingQty;

            projectionPoints.push({
                date: dateKey,
                stock: runningStock,
                consumption: avgConsumption,
                incomingQty,
                isProjection: i > 0
            });

            if (runningStock < avgConsumption && !alertMessage) {
                alertMessage = `Saldo fica baixo até ${projDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`;
            }
        }

        return {
            points: projectionPoints,
            alert: alertMessage
        };
    }

    private async getIncomingOrdersByProductAndDate(storeId: string, startDate: string, endDate: string): Promise<Map<string, Map<string, number>>> {
        const rows = await this.storeOrderItemRepository.createQueryBuilder('soi')
            .innerJoin('soi.storeOrder', 'so')
            .innerJoin('so.cycle', 'cycle')
            .select('soi.productId', 'productId')
            .addSelect('DATE(cycle.delivery_date)', 'deliveryDate')
            .addSelect('SUM(COALESCE(soi.orderedQty, 0))', 'quantity')
            .where('so.storeId = :storeId', { storeId })
            .andWhere('soi.status = :status', { status: StoreOrderItemStatus.CONFIRMADO })
            .andWhere('DATE(cycle.delivery_date) BETWEEN :startDate AND :endDate', { startDate, endDate })
            .groupBy('soi.productId')
            .addGroupBy('DATE(cycle.delivery_date)')
            .getRawMany();

        const incomingByProductAndDate = new Map<string, Map<string, number>>();
        for (const row of rows) {
            const productId = row.productId;
            const deliveryDate = this.normalizeHistoryDate(row.deliveryDate);
            const quantity = Number(row.quantity || 0);
            if (!productId || !deliveryDate || quantity <= 0) continue;

            if (!incomingByProductAndDate.has(productId)) {
                incomingByProductAndDate.set(productId, new Map<string, number>());
            }

            const incomingByDate = incomingByProductAndDate.get(productId)!;
            incomingByDate.set(deliveryDate, (incomingByDate.get(deliveryDate) || 0) + quantity);
        }

        return incomingByProductAndDate;
    }

    async getStoreStock(storeId: string) {
        const products = await this.storeOrderRepository.manager.find(Product, {
            relations: ['category'],
            order: { name: 'ASC' }
        });

        const history = await this.stockHistoryRepository.find({
            where: { storeId },
            order: { date: 'DESC' }
        });

        const latestHistoryByProduct = new Map<string, StockHistory>();
        for (const entry of history) {
            if (!latestHistoryByProduct.has(entry.productId)) {
                latestHistoryByProduct.set(entry.productId, entry);
            }
        }

        return products.map(product => {
            const latest = latestHistoryByProduct.get(product.id);

            return {
                productId: product.id,
                productName: product.name,
                categoryName: product.category?.name || 'Sem categoria',
                unit: product.unit,
                currentStock: latest?.currentStock ?? 0,
                historicConsumption: latest?.historicConsumption ?? 0,
                latestDate: latest?.date || null
            };
        });
    }

    async getStoreStockTemplate(storeId: string) {
        const products = await this.storeOrderRepository.manager.find(Product, {
            order: { name: 'ASC' },
            take: 3
        });

        return products.map(product => ({
            productId: product.id,
            productName: product.name,
            currentStock: 30
        }));
    }

    async exportStoreStock(storeId: string) {
        const stockItems = await this.getStoreStock(storeId);
        return stockItems.map(item => ({
            productId: item.productId,
            productName: item.productName,
            currentStock: item.currentStock
        }));
    }

    async updateStoreStock(storeId: string, data: any[]): Promise<{ updatedCount: number; warnings: string[]; results: any[] }> {
        if (!Array.isArray(data)) {
            throw new BadRequestException('Os dados de estoque devem ser um array JSON.');
        }

        return this.stockHistoryRepository.manager.transaction(async manager => {
            const warnings: string[] = [];
            const results: any[] = [];
            let updatedCount = 0;

            for (const [index, item] of data.entries()) {
                const result = await this.upsertCurrentStock(manager, storeId, item, index);
                results.push(result);

                if (result.status === 'IGNORADO') {
                    warnings.push(result.message);
                } else {
                    updatedCount++;
                }
            }

            return { updatedCount, warnings, results };
        });
    }

    async importStoreStock(storeId: string, data: any[]): Promise<{ importedCount: number; warnings: string[]; results: any[] }> {
        const result = await this.updateStoreStock(storeId, data);
        return {
            importedCount: result.updatedCount,
            warnings: result.warnings,
            results: result.results
        };
    }

    async getStoreConsumptionHistory(storeId: string) {
        const history = await this.stockHistoryRepository.find({
            where: { storeId },
            relations: ['product', 'product.category'],
            order: { date: 'DESC' }
        });

        const historyByProduct = new Map<string, StockHistory[]>();
        for (const entry of history) {
            if (!historyByProduct.has(entry.productId)) {
                historyByProduct.set(entry.productId, []);
            }
            historyByProduct.get(entry.productId)!.push(entry);
        }

        return Array.from(historyByProduct.values()).map(entries => {
            const orderedEntries = [...entries].sort((a, b) => String(a.date).localeCompare(String(b.date)));
            const recentEntries = orderedEntries.slice(-7);
            const latest = orderedEntries[orderedEntries.length - 1];
            const totalConsumption = recentEntries.reduce((sum, entry) => sum + Number(entry.historicConsumption), 0);
            const avgConsumption = recentEntries.length > 0 ? Math.round(totalConsumption / recentEntries.length) : 0;

            return {
                productId: latest.productId,
                productName: latest.product?.name || 'Produto',
                categoryName: latest.product?.category?.name || 'Sem categoria',
                unit: latest.product?.unit || 'un',
                currentStock: latest.currentStock,
                avgConsumption,
                latestDate: latest.date,
                points: recentEntries.map(entry => ({
                    date: entry.date,
                    stock: entry.currentStock,
                    consumption: entry.historicConsumption
                }))
            };
        }).sort((a, b) => {
            if (a.categoryName !== b.categoryName) return a.categoryName.localeCompare(b.categoryName);
            return a.productName.localeCompare(b.productName);
        });
    }

    async getStoreConsumptionHistoryTemplate(storeId: string) {
        const products = await this.storeOrderRepository.manager.find(Product, {
            order: { name: 'ASC' },
            take: 1
        });
        const sampleProduct = products[0];

        return [
            {
                productId: sampleProduct?.id || null,
                productName: sampleProduct?.name || 'ABACATE 500G',
                date: new Date().toISOString().split('T')[0],
                currentStock: 30,
                historicConsumption: 15
            },
            {
                productId: sampleProduct?.id || null,
                productName: sampleProduct?.name || 'ABACATE 500G',
                date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
                currentStock: 45,
                historicConsumption: 12
            }
        ];
    }

    async exportStoreConsumptionHistory(storeId: string) {
        const history = await this.stockHistoryRepository.find({
            where: { storeId },
            relations: ['product'],
            order: { date: 'ASC' }
        });

        return history.map(entry => ({
            id: entry.id,
            productId: entry.productId,
            productName: entry.product?.name || '',
            date: entry.date,
            currentStock: entry.currentStock,
            historicConsumption: entry.historicConsumption
        }));
    }

    async importStoreConsumptionHistory(storeId: string, data: any[]): Promise<{ importedCount: number; createdCount: number; updatedCount: number; deletedCount: number; warnings: string[]; results: any[] }> {
        if (!Array.isArray(data)) {
            throw new BadRequestException('Os dados de importação devem ser um array JSON.');
        }

        return this.stockHistoryRepository.manager.transaction(async manager => {
            const warnings: string[] = [];
            const results: any[] = [];
            const keptKeys = new Set<string>();
            let createdCount = 0;
            let updatedCount = 0;

            for (const [index, item] of data.entries()) {
                const date = this.normalizeHistoryDate(item.date);
                if (!date) {
                    const message = `Data inválida para o produto "${item.productName || item.productId || 'sem identificação'}".`;
                    warnings.push(`Item ignorado por ${message}`);
                    results.push(this.createHistoryImportResult(index, item, 'IGNORADO', message));
                    continue;
                }

                if (item.currentStock === undefined || item.historicConsumption === undefined) {
                    const message = 'Falta currentStock ou historicConsumption.';
                    warnings.push(`Histórico de "${item.productName || item.productId || 'sem identificação'}" ignorado por ${message}`);
                    results.push(this.createHistoryImportResult(index, item, 'IGNORADO', message, date));
                    continue;
                }

                const product = item.productId
                    ? await manager.findOne(Product, { where: { id: item.productId } })
                    : await manager.findOne(Product, { where: { name: item.productName } });

                if (!product) {
                    const message = `Produto "${item.productName || item.productId}" não encontrado no cadastro de produtos.`;
                    warnings.push(message);
                    results.push(this.createHistoryImportResult(index, item, 'IGNORADO', message, date));
                    continue;
                }

                let history = await manager.findOne(StockHistory, {
                    where: {
                        storeId,
                        productId: product.id,
                        date: date as any
                    }
                });

                if (!history) {
                    history = manager.create(StockHistory, {
                        storeId,
                        productId: product.id,
                        date: date as any,
                        currentStock: Number(item.currentStock),
                        historicConsumption: Number(item.historicConsumption)
                    });
                    createdCount++;
                    results.push(this.createHistoryImportResult(index, item, 'CRIADO', 'Registro criado.', date, product));
                } else {
                    history.currentStock = Number(item.currentStock);
                    history.historicConsumption = Number(item.historicConsumption);
                    updatedCount++;
                    results.push(this.createHistoryImportResult(index, item, 'ATUALIZADO', 'Registro atualizado.', date, product));
                }

                const saved = await manager.save(history);
                keptKeys.add(`${saved.productId}|${this.normalizeHistoryDate(saved.date)}`);
            }

            if (data.length > 0 && keptKeys.size === 0) {
                warnings.push('Nenhum registro válido foi encontrado no JSON. O histórico existente foi preservado.');
                return {
                    importedCount: 0,
                    createdCount: 0,
                    updatedCount: 0,
                    deletedCount: 0,
                    warnings,
                    results
                };
            }

            const existingHistory = await manager.find(StockHistory, { where: { storeId } });
            const historyToDelete = existingHistory.filter(entry => !keptKeys.has(`${entry.productId}|${this.normalizeHistoryDate(entry.date)}`));
            if (historyToDelete.length > 0) {
                const deletedProducts = await manager.find(Product, {
                    where: { id: In([...new Set(historyToDelete.map(entry => entry.productId))]) }
                });
                const deletedProductNames = new Map(deletedProducts.map(product => [product.id, product.name]));
                for (const entry of historyToDelete) {
                    results.push({
                        linha: '',
                        status: 'REMOVIDO',
                        productId: entry.productId,
                        productName: deletedProductNames.get(entry.productId) || '',
                        date: this.normalizeHistoryDate(entry.date),
                        currentStock: entry.currentStock,
                        historicConsumption: entry.historicConsumption,
                        message: 'Registro removido por não constar no JSON importado.'
                    });
                }
                await manager.remove(historyToDelete);
            }

            return {
                importedCount: createdCount + updatedCount,
                createdCount,
                updatedCount,
                deletedCount: historyToDelete.length,
                warnings,
                results
            };
        });
    }

    private createHistoryImportResult(
        index: number,
        item: any,
        status: string,
        message: string,
        date?: string,
        product?: Product
    ) {
        return {
            linha: index + 1,
            status,
            productId: product?.id || item.productId || '',
            productName: product?.name || item.productName || '',
            date: date || item.date || '',
            currentStock: item.currentStock ?? '',
            historicConsumption: item.historicConsumption ?? '',
            message
        };
    }

    private async upsertCurrentStock(manager: any, storeId: string, item: any, index: number) {
        if (item.currentStock === undefined || item.currentStock === null || item.currentStock === '') {
            return this.createStockImportResult(index, item, 'IGNORADO', 'Falta currentStock.');
        }

        const currentStock = Number(item.currentStock);
        if (!Number.isFinite(currentStock) || currentStock < 0) {
            return this.createStockImportResult(index, item, 'IGNORADO', 'currentStock deve ser um número maior ou igual a zero.');
        }

        const product = item.productId
            ? await manager.findOne(Product, { where: { id: item.productId } })
            : await manager.findOne(Product, { where: { name: item.productName } });

        if (!product) {
            return this.createStockImportResult(index, item, 'IGNORADO', `Produto "${item.productName || item.productId || 'sem identificação'}" não encontrado.`);
        }

        const today = new Date().toISOString().split('T')[0];
        const latestHistory = await manager.findOne(StockHistory, {
            where: { storeId, productId: product.id },
            order: { date: 'DESC' }
        });

        let todayHistory = await manager.findOne(StockHistory, {
            where: {
                storeId,
                productId: product.id,
                date: today as any
            }
        });

        const historicConsumption = latestHistory?.historicConsumption ?? 0;
        let status = 'ATUALIZADO';
        if (!todayHistory) {
            todayHistory = manager.create(StockHistory, {
                storeId,
                productId: product.id,
                date: today as any,
                historicConsumption
            });
            status = 'CRIADO';
        }

        todayHistory.currentStock = Math.round(currentStock);
        todayHistory.historicConsumption = historicConsumption;
        await manager.save(todayHistory);

        return this.createStockImportResult(index, item, status, 'Estoque atual gravado.', product, todayHistory.currentStock, today);
    }

    private createStockImportResult(
        index: number,
        item: any,
        status: string,
        message: string,
        product?: Product,
        currentStock?: number,
        date?: string
    ) {
        return {
            linha: index + 1,
            status,
            productId: product?.id || item.productId || '',
            productName: product?.name || item.productName || '',
            currentStock: currentStock ?? item.currentStock ?? '',
            date: date || '',
            message
        };
    }

    private normalizeHistoryDate(value: unknown): string | null {
        if (!value) return null;
        if (value instanceof Date) {
            return value.toISOString().split('T')[0];
        }

        const text = String(value);
        if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;

        const parsed = new Date(text);
        if (Number.isNaN(parsed.getTime())) return null;
        return parsed.toISOString().split('T')[0];
    }

    private toDateKey(value: Date): string {
        return value.toISOString().split('T')[0];
    }
}
