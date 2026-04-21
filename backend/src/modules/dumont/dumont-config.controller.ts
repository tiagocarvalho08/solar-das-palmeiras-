import { Controller, Get, Post, Body, UseGuards, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DumontGithubConfig } from './entities/dumont-github-config.entity';
import { encrypt, decrypt } from '../../common/utils/security.util';
import axios from 'axios';

@ApiTags('Dumont Config')
@Controller('dumont')
export class DumontConfigController {
    constructor(
        @InjectRepository(DumontGithubConfig)
        private configRepo: Repository<DumontGithubConfig>,
    ) {}

    @Get('admin/config/github')
    @ApiOperation({ summary: 'Obtém a configuração do GitHub (decifrada para edição)' })
    async getConfig() {
        const config = await this.configRepo.findOne({ where: {} });
        if (config) {
            config.token = decrypt(config.token);
            return config;
        }
        return {};
    }

    @Post('admin/config/github')
    @ApiOperation({ summary: 'Salva a configuração do GitHub (cifra o token)' })
    async saveConfig(@Body() data: Partial<DumontGithubConfig>) {
        let config = await this.configRepo.findOne({ where: {} });
        
        if (data.token) {
            data.token = encrypt(data.token);
        }

        if (config) {
            await this.configRepo.update(config.id, data);
        } else {
            config = this.configRepo.create(data);
            await this.configRepo.save(config);
        }
        
        return { success: true };
    }

    @Post('admin/config/github/test')
    @ApiOperation({ summary: 'Testa a conexão com o GitHub usando o token fornecido' })
    async testConnection(@Body() body: { token: string }) {
        try {
            const response = await axios.get('https://api.github.com/user', {
                headers: {
                    'Authorization': `token ${body.token}`,
                    'Accept': 'application/vnd.github.v3+json'
                }
            });
            return { success: true, user: response.data.login };
        } catch (error) {
            return { 
                success: false, 
                message: error.response?.data?.message || error.message 
            };
        }
    }

    @Get('config/github')
    @ApiOperation({ summary: 'API externa para consumo do Worker (formato específico)' })
    async getExternalConfig() {
        const config = await this.configRepo.findOne({ where: {} });
        if (!config) {
            throw new UnauthorizedException('GitHub configuration not found');
        }

        return {
            repository: {
                url: config.url,
                base_branch: config.base_branch,
                git_credentials: {
                    username: config.username,
                    token: decrypt(config.token),
                    author_name: config.author_name,
                    author_email: config.author_email
                }
            }
        };
    }
}
