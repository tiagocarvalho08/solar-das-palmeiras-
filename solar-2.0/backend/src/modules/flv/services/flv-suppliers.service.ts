import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, Like } from 'typeorm';
import { Supplier } from '../entities/supplier.entity';
import { ProductSupplier } from '../entities/product-supplier.entity';
import { Product } from '../entities/product.entity';
import { isValidUuid } from '../utils/json-import-sync.utils';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class FlvSuppliersService {
    constructor(
        @InjectRepository(Supplier)
        private readonly supplierRepository: Repository<Supplier>,
        @InjectRepository(ProductSupplier)
        private readonly productSupplierRepository: Repository<ProductSupplier>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        private readonly dataSource: DataSource,
        private readonly auditService: AuditService
    ) {}

    async findAll(q?: string): Promise<Supplier[]> {
        if (q) {
            return this.supplierRepository.find({
                where: [
                    { name: Like(`%${q}%`) },
                    { cnpj: Like(`%${q}%`) }
                ],
                order: { name: 'ASC' }
            });
        }
        return this.supplierRepository.find({ order: { name: 'ASC' } });
    }

    async findOne(id: string): Promise<Supplier> {
        const supplier = await this.supplierRepository.findOne({ where: { id } });
        if (!supplier) {
            throw new NotFoundException(`Fornecedor com ID ${id} não encontrado`);
        }
        return supplier;
    }

    async remove(id: string): Promise<void> {
        const supplier = await this.findOne(id);
        await this.supplierRepository.softRemove(supplier);
        await this.auditService.registerEvent({
            operation: 'FLV_SUPPLIER_SOFT_DELETE',
            moduleName: 'flv',
            detail: { table: 'flv_suppliers', recordId: id, name: supplier.name, cnpj: supplier.cnpj }
        });
    }

    async getTemplateJson() {
        return [
            {
                id: null,
                name: 'ATACADÃO DIA A DIA S.A',
                email: 'contato@atacadaodiaadia.com.br',
                phone: '6133005500',
                cnpj: '00.000.000/0001-00',
                products: [
                    {
                        productId: null,
                        productName: 'Banana Prata',
                        price: 68.50
                    },
                    {
                        productId: null,
                        productName: 'Couve Manteiga',
                        price: 3.20
                    }
                ]
            },
            {
                id: null,
                name: 'SO FOLHAS HORTIFRUTIGRANJEIROS LTDA',
                email: 'pedidos@sofolhas.com.br',
                phone: '61999998888',
                cnpj: '11.111.111/0001-11',
                products: [
                    {
                        productId: null,
                        productName: 'Rúcula',
                        price: 4.10
                    }
                ]
            }
        ];
    }

    async exportJson() {
        const suppliers = await this.supplierRepository.find();
        const result: any[] = [];

        for (const sup of suppliers) {
            // Buscar produtos associados
            const productSuppliers = await this.productSupplierRepository.find({
                where: { supplierId: sup.id },
                relations: ['product']
            });

            result.push({
                id: sup.id,
                name: sup.name,
                email: sup.email,
                phone: sup.phone,
                cnpj: sup.cnpj,
                products: productSuppliers.map(ps => ({
                    productId: ps.product.id,
                    productName: ps.product.name,
                    price: Number(ps.price)
                }))
            });
        }

        return result;
    }

    async importJson(data: any[]): Promise<{ importedCount: number; createdCount: number; updatedCount: number; deletedCount: number; warnings: string[] }> {
        if (!Array.isArray(data)) {
            throw new BadRequestException('Os dados de importação devem ser um array JSON.');
        }

        return this.dataSource.transaction(async manager => {
            const supplierRepository = manager.getRepository(Supplier);
            const productSupplierRepository = manager.getRepository(ProductSupplier);
            const productRepository = manager.getRepository(Product);
            let createdCount = 0;
            let updatedCount = 0;
            const warnings: string[] = [];
            const keptIds = new Set<string>();

            for (const item of data) {
                if (item.id && !isValidUuid(String(item.id))) {
                    warnings.push(`Fornecedor "${item.name || item.cnpj || 'sem identificação'}" ignorado por ID inválido.`);
                    continue;
                }

                if (!item.name) {
                    warnings.push('Item ignorado por falta de nome do fornecedor.');
                    continue;
                }

                let supplier = item.id ? await supplierRepository.findOne({ where: { id: item.id }, withDeleted: true }) : null;

                if (!supplier) {
                    supplier = supplierRepository.create({
                        id: item.id || undefined,
                        name: item.name,
                        email: item.email || null,
                        phone: item.phone || null,
                        cnpj: item.cnpj || null
                    });
                    createdCount++;
                } else {
                    if (supplier.deletedAt) {
                        supplier.deletedAt = null;
                    }
                    supplier.name = item.name;
                    supplier.email = item.email !== undefined ? item.email : supplier.email;
                    supplier.phone = item.phone !== undefined ? item.phone : supplier.phone;
                    supplier.cnpj = item.cnpj !== undefined ? item.cnpj : supplier.cnpj;
                    updatedCount++;
                }

                const savedSupplier = await supplierRepository.save(supplier);
                keptIds.add(savedSupplier.id);

                const keptProductIds = new Set<string>();
                const products = Array.isArray(item.products) ? item.products : [];

                for (const prodItem of products) {
                    if (prodItem.productId && !isValidUuid(String(prodItem.productId))) {
                        warnings.push(`Produto do fornecedor "${item.name}" ignorado por productId inválido.`);
                        continue;
                    }

                    if (!prodItem.productId && !prodItem.productName) {
                        warnings.push(`Produto do fornecedor "${item.name}" ignorado por falta de productId ou productName.`);
                        continue;
                    }

                    const product = prodItem.productId
                        ? await productRepository.findOne({ where: { id: prodItem.productId } })
                        : await productRepository.findOne({ where: { name: prodItem.productName } });

                    if (!product) {
                        warnings.push(`Produto "${prodItem.productName || prodItem.productId}" para o fornecedor "${item.name}" não foi encontrado no cadastro de produtos.`);
                        continue;
                    }

                    let prodSup = await productSupplierRepository.findOne({
                        where: { productId: product.id, supplierId: savedSupplier.id }
                    });

                    if (!prodSup) {
                        prodSup = productSupplierRepository.create({
                            productId: product.id,
                            supplierId: savedSupplier.id,
                            price: prodItem.price || 0.0
                        });
                    } else {
                        prodSup.price = prodItem.price !== undefined ? prodItem.price : prodSup.price;
                    }

                    await productSupplierRepository.save(prodSup);
                    keptProductIds.add(product.id);
                }

                const existingProductSuppliers = await productSupplierRepository.find({
                    where: { supplierId: savedSupplier.id }
                });
                const productSuppliersToDelete = existingProductSuppliers.filter(prodSup => !keptProductIds.has(prodSup.productId));
                if (productSuppliersToDelete.length > 0) {
                    await productSupplierRepository.remove(productSuppliersToDelete);
                }
            }

            const existingSuppliers = await supplierRepository.find();
            const suppliersToDelete = existingSuppliers.filter(supplier => !keptIds.has(supplier.id));

            if (suppliersToDelete.length > 0) {
                await supplierRepository.softRemove(suppliersToDelete);
                for (const supplier of suppliersToDelete) {
                    await this.auditService.registerEvent({
                        operation: 'FLV_SUPPLIER_IMPORT_SOFT_DELETE',
                        moduleName: 'flv',
                        detail: { table: 'flv_suppliers', recordId: supplier.id, name: supplier.name, cnpj: supplier.cnpj }
                    });
                }
            }

            return {
                importedCount: createdCount + updatedCount,
                createdCount,
                updatedCount,
                deletedCount: suppliersToDelete.length,
                warnings
            };
        });
    }
}
