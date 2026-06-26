import { Injectable, NotFoundException, OnModuleInit, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductCategory } from '../entities/product-category.entity';
import { CreateProductDto, UpdateProductDto, CreateCategoryDto } from '../dto/product.dto';
import { isValidUuid } from '../utils/json-import-sync.utils';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class FlvProductsService implements OnModuleInit {
    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(ProductCategory)
        private readonly categoryRepository: Repository<ProductCategory>,
        private readonly dataSource: DataSource,
        private readonly auditService: AuditService
    ) {}

    // Seed automático de categorias se estiver vazio
    async onModuleInit() {
        const count = await this.categoryRepository.count();
        if (count === 0) {
            const defaultCategories = [
                { name: 'Frutas', color: '#2e8a4e' },
                { name: 'Legumes', color: '#e0a020' },
                { name: 'Verduras', color: '#cc3b34' }
            ];
            for (const cat of defaultCategories) {
                await this.categoryRepository.save(this.categoryRepository.create(cat));
            }
        }
    }

    // --- CATEGORIES ---
    async findAllCategories(): Promise<ProductCategory[]> {
        return this.categoryRepository.find({ order: { name: 'ASC' } });
    }

    async createCategory(dto: CreateCategoryDto): Promise<ProductCategory> {
        const category = this.categoryRepository.create(dto);
        return this.categoryRepository.save(category);
    }

    async removeCategory(id: string): Promise<void> {
        const category = await this.categoryRepository.findOne({ where: { id } });
        if (!category) throw new NotFoundException(`Categoria não encontrada`);
        await this.categoryRepository.remove(category);
    }

    // --- PRODUCTS ---
    async findAll(): Promise<Product[]> {
        return this.productRepository.find({
            relations: ['category'],
            order: { name: 'ASC' }
        });
    }

    async findOne(id: string): Promise<Product> {
        const product = await this.productRepository.findOne({
            where: { id },
            relations: ['category']
        });
        if (!product) {
            throw new NotFoundException(`Produto com ID ${id} não encontrado`);
        }
        return product;
    }

    async create(dto: CreateProductDto): Promise<Product> {
        // Verificar se categoria existe
        const category = await this.categoryRepository.findOne({ where: { id: dto.categoryId } });
        if (!category) {
            throw new NotFoundException(`Categoria com ID ${dto.categoryId} não encontrada`);
        }
        const product = this.productRepository.create(dto);
        return this.productRepository.save(product);
    }

    async update(id: string, dto: UpdateProductDto): Promise<Product> {
        const product = await this.findOne(id);
        const category = await this.categoryRepository.findOne({ where: { id: dto.categoryId } });
        if (!category) {
            throw new NotFoundException(`Categoria com ID ${dto.categoryId} não encontrada`);
        }
        Object.assign(product, dto);
        return this.productRepository.save(product);
    }

    async remove(id: string): Promise<void> {
        const product = await this.findOne(id);
        await this.productRepository.softRemove(product);
        await this.auditService.registerEvent({
            operation: 'FLV_PRODUCT_SOFT_DELETE',
            moduleName: 'flv',
            detail: { table: 'flv_products', recordId: id, name: product.name }
        });
    }

    async getTemplateJson() {
        return [
            {
                id: null,
                name: 'Banana Prata',
                categoryName: 'Frutas',
                unit: 'cx',
                boxWeight: 25.0,
                minMultiple: 10,
                photoUrl: null
            },
            {
                id: null,
                name: 'Couve Manteiga',
                categoryName: 'Verduras',
                unit: 'maço',
                boxWeight: 1.0,
                minMultiple: 1,
                photoUrl: null
            }
        ];
    }

    async exportJson() {
        const products = await this.productRepository.find({ relations: ['category'] });
        return products.map(prod => ({
            id: prod.id,
            name: prod.name,
            categoryName: prod.category ? prod.category.name : '',
            unit: prod.unit,
            boxWeight: Number(prod.boxWeight),
            minMultiple: prod.minMultiple,
            photoUrl: prod.photoUrl
        }));
    }

    async importJson(data: any[]): Promise<{ importedCount: number; createdCount: number; updatedCount: number; deletedCount: number; warnings: string[] }> {
        if (!Array.isArray(data)) {
            throw new BadRequestException('Os dados de importação devem ser um array JSON.');
        }

        return this.dataSource.transaction(async manager => {
            const productRepository = manager.getRepository(Product);
            const categoryRepository = manager.getRepository(ProductCategory);
            let createdCount = 0;
            let updatedCount = 0;
            const warnings: string[] = [];
            const keptIds = new Set<string>();

            const categories = await categoryRepository.find();
            const categoryMap = new Map(categories.map(c => [c.name.toLowerCase(), c]));

            for (const item of data) {
                if (item.id && !isValidUuid(String(item.id))) {
                    warnings.push(`Produto "${item.name || 'sem identificação'}" ignorado por ID inválido.`);
                    continue;
                }

                if (!item.name) {
                    warnings.push('Item ignorado por falta de nome do produto.');
                    continue;
                }

                if (!item.categoryName) {
                    warnings.push(`Produto "${item.name}" ignorado por falta de nome da categoria (categoryName).`);
                    continue;
                }

                let category = categoryMap.get(item.categoryName.toLowerCase());
                if (!category) {
                    category = await categoryRepository.save(categoryRepository.create({
                        name: item.categoryName,
                        color: '#' + Math.floor(Math.random() * 16777215).toString(16)
                    }));
                    categoryMap.set(item.categoryName.toLowerCase(), category);
                }

                let product = item.id ? await productRepository.findOne({ where: { id: item.id }, withDeleted: true }) : null;
                if (!product) {
                    product = productRepository.create({
                        id: item.id || undefined,
                        name: item.name,
                        categoryId: category.id,
                        unit: item.unit || 'un',
                        boxWeight: item.boxWeight !== undefined ? item.boxWeight : 1.0,
                        minMultiple: item.minMultiple !== undefined ? item.minMultiple : 1,
                        photoUrl: item.photoUrl || null
                    });
                    createdCount++;
                } else {
                    if (product.deletedAt) {
                        product.deletedAt = null;
                    }
                    product.name = item.name;
                    product.categoryId = category.id;
                    product.unit = item.unit || product.unit;
                    product.boxWeight = item.boxWeight !== undefined ? item.boxWeight : product.boxWeight;
                    product.minMultiple = item.minMultiple !== undefined ? item.minMultiple : product.minMultiple;
                    product.photoUrl = item.photoUrl !== undefined ? item.photoUrl : product.photoUrl;
                    updatedCount++;
                }

                const savedProduct = await productRepository.save(product);
                keptIds.add(savedProduct.id);
            }

            const existingProducts = await productRepository.find();
            const productsToDelete = existingProducts.filter(product => !keptIds.has(product.id));

            if (productsToDelete.length > 0) {
                await productRepository.softRemove(productsToDelete);
                for (const product of productsToDelete) {
                    await this.auditService.registerEvent({
                        operation: 'FLV_PRODUCT_IMPORT_SOFT_DELETE',
                        moduleName: 'flv',
                        detail: { table: 'flv_products', recordId: product.id, name: product.name }
                    });
                }
            }

            return {
                importedCount: createdCount + updatedCount,
                createdCount,
                updatedCount,
                deletedCount: productsToDelete.length,
                warnings
            };
        });
    }
}
