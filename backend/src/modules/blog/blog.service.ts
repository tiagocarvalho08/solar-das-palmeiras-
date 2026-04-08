import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, IsNull, Or, Not, ILike } from 'typeorm';
import { BlogPost } from './entities/blog-post.entity';
import { CreateBlogPostDto, UpdateBlogPostDto } from './dto/blog-post.dto';
import { User } from '../users/user.entity';

@Injectable()
export class BlogService {
    constructor(
        @InjectRepository(BlogPost)
        private readonly blogRepository: Repository<BlogPost>,
    ) {}

    // --- Public Methods ---

    async findAllPublic(query?: { search?: string; category?: string; limit?: number }) {
        const now = new Date();
        const { search, category, limit = 10 } = query || {};

        const where: any = {
            isActive: true,
            publishedAt: LessThanOrEqual(now),
        };

        if (category) {
            where.menuItem = category;
        }

        if (search && search.length >= 3) {
            where.title = ILike(`%${search}%`);
            // Nota: Para buscar em múltiplos campos com TypeORM, às vezes é melhor usar Or ou queryBuilder, 
            // mas ILike no título já resolve o pedido principal.
        }

        return this.blogRepository.find({
            where,
            order: {
                isFeatured: 'DESC',
                publishedAt: 'DESC',
            },
            take: limit,
            relations: ['author'],
        });
    }

    async findFeatured() {
        const now = new Date();
        return this.blogRepository.findOne({
            where: {
                isFeatured: true,
                isActive: true,
                publishedAt: LessThanOrEqual(now),
            },
            relations: ['author'],
        });
    }

    async findBySlugPublic(slug: string) {
        const now = new Date();
        const post = await this.blogRepository.findOne({
            where: {
                slug,
                isActive: true,
                publishedAt: LessThanOrEqual(now),
            },
            relations: ['author'],
        });

        if (!post) {
            throw new NotFoundException(`Post com slug ${slug} não encontrado ou não está publicado.`);
        }

        // Incrementar views de forma assíncrona (não precisa esperar para retornar o post)
        post.views += 1;
        this.blogRepository.save(post);

        return post;
    }

    // --- Admin Methods ---

    async findAllAdmin() {
        return this.blogRepository.find({
            order: {
                isFeatured: 'DESC',
                createdAt: 'DESC',
            },
            relations: ['author'],
        });
    }

    async toggleFeatured(id: string) {
        // Desmarcar todos os outros
        await this.blogRepository.update({ isFeatured: true }, { isFeatured: false });
        
        // Marcar o atual como destaque
        const post = await this.findOne(id);
        post.isFeatured = true;
        return this.blogRepository.save(post);
    }

    async findAllDeleted() {
        return this.blogRepository.find({
            where: {
                deletedAt: Not(IsNull()),
            },
            withDeleted: true,
            order: {
                deletedAt: 'DESC',
            },
            relations: ['author'],
        });
    }

    async findOne(id: string) {
        const post = await this.blogRepository.findOne({
            where: { id },
            relations: ['author'],
            withDeleted: true,
        });

        if (!post) {
            throw new NotFoundException(`Post com ID ${id} não encontrado.`);
        }

        return post;
    }

    async create(dto: CreateBlogPostDto, user: User) {
        // Verificar se slug já existe
        const existing = await this.blogRepository.findOne({
            where: { slug: dto.slug },
            withDeleted: true,
        });

        if (existing) {
            throw new ConflictException(`O slug "${dto.slug}" já está em uso.`);
        }

        const post = this.blogRepository.create({
            ...dto,
            authorId: user.id,
            publishedAt: dto.publishedAt || new Date(),
        });

        return this.blogRepository.save(post);
    }

    async update(id: string, dto: UpdateBlogPostDto) {
        const post = await this.findOne(id);

        if (dto.slug && dto.slug !== post.slug) {
            const existing = await this.blogRepository.findOne({
                where: { slug: dto.slug, id: Not(id) },
                withDeleted: true,
            });
            if (existing) {
                throw new ConflictException(`O slug "${dto.slug}" já está em uso.`);
            }
        }

        Object.assign(post, dto);
        return this.blogRepository.save(post);
    }

    async softDelete(id: string) {
        const post = await this.findOne(id);
        return this.blogRepository.softRemove(post);
    }

    async restore(id: string) {
        const post = await this.blogRepository.findOne({
            where: { id },
            withDeleted: true,
        });

        if (!post) {
            throw new NotFoundException(`Post com ID ${id} não encontrado na lixeira.`);
        }

        if (!post.deletedAt) {
            return post; // Já está ativo
        }

        return this.blogRepository.recover(post);
    }
}
