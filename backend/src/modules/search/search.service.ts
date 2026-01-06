import { Injectable } from '@nestjs/common';
import { ModulesService } from '../modules/modules.service';

@Injectable()
export class SearchService {
    constructor(private readonly modulesService: ModulesService) { }

    async search(query: string) {
        if (!query) return [];
        return this.modulesService.search(query);
    }
}
