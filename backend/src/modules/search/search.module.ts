import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { ModulesModule } from '../modules/modules.module';

@Module({
    imports: [ModulesModule],
    controllers: [SearchController],
    providers: [SearchService],
})
export class SearchModule { }
