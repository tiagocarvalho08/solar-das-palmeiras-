import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';

// Entidades
import { CondominioPropriedade } from './entities/condominio-propriedade.entity';
import { CondominioReserva } from './entities/condominio-reserva.entity';
import { CondominioDespesa } from './entities/condominio-despesa.entity';

// Controllers
import { CondominioPropriedadesController } from './controllers/condominio-propriedades.controller';
import { CondominioReservasController } from './controllers/condominio-reservas.controller';
import { CondominioFinanceiroController } from './controllers/condominio-financeiro.controller';

// Services
import { CondominioPropriedadeService } from './services/condominio-propriedade.service';
import { CondominioReservaService } from './services/condominio-reserva.service';
import { CondominioFinanceiroService } from './services/condominio-financeiro.service';

@Module({
    imports: [
        AuditModule,
        TypeOrmModule.forFeature([
            CondominioPropriedade,
            CondominioReserva,
            CondominioDespesa
        ])
    ],
    controllers: [
        CondominioPropriedadesController,
        CondominioReservasController,
        CondominioFinanceiroController
    ],
    providers: [
        CondominioPropriedadeService,
        CondominioReservaService,
        CondominioFinanceiroService
    ],
    exports: [
        CondominioPropriedadeService,
        CondominioReservaService,
        CondominioFinanceiroService
    ]
})
export class CondominioModule {}
