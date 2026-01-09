import { Injectable } from '@nestjs/common';
import { ModulesService } from '../modules/modules.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class SearchService {
    constructor(private readonly modulesService: ModulesService) { }

    async search(paginationDto: PaginationDto) {
        return this.modulesService.search(paginationDto);
    }
}
