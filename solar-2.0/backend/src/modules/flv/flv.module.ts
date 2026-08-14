import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from '../audit/audit.module';

// Entidades
import { Store } from './entities/store.entity';
import { ProductCategory } from './entities/product-category.entity';
import { Product } from './entities/product.entity';
import { Supplier } from './entities/supplier.entity';
import { ProductSupplier } from './entities/product-supplier.entity';
import { Cycle } from './entities/cycle.entity';
import { CycleItem } from './entities/cycle-item.entity';
import { StoreOrder } from './entities/store-order.entity';
import { StoreOrderItem } from './entities/store-order-item.entity';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { PurchaseOrderItem } from './entities/purchase-order-item.entity';
import { StockHistory } from './entities/stock-history.entity';

// Controllers
import { FlvStoresController } from './controllers/flv-stores.controller';
import { FlvProductsController } from './controllers/flv-products.controller';
import { FlvSuppliersController } from './controllers/flv-suppliers.controller';
import { FlvCyclesController } from './controllers/flv-cycles.controller';
import { FlvStoreOrdersController } from './controllers/flv-store-orders.controller';
import { FlvPurchaseOrdersController } from './controllers/flv-purchase-orders.controller';

// Services
import { FlvStoresService } from './services/flv-stores.service';
import { FlvProductsService } from './services/flv-products.service';
import { FlvSuppliersService } from './services/flv-suppliers.service';
import { FlvCyclesService } from './services/flv-cycles.service';
import { FlvStoreOrdersService } from './services/flv-store-orders.service';
import { FlvPurchaseOrdersService } from './services/flv-purchase-orders.service';

@Module({
    imports: [
        AuditModule,
        TypeOrmModule.forFeature([
            Store,
            ProductCategory,
            Product,
            Supplier,
            ProductSupplier,
            Cycle,
            CycleItem,
            StoreOrder,
            StoreOrderItem,
            PurchaseOrder,
            PurchaseOrderItem,
            StockHistory
        ])
    ],
    controllers: [
        FlvStoresController,
        FlvProductsController,
        FlvSuppliersController,
        FlvCyclesController,
        FlvStoreOrdersController,
        FlvPurchaseOrdersController
    ],
    providers: [
        FlvStoresService,
        FlvProductsService,
        FlvSuppliersService,
        FlvCyclesService,
        FlvStoreOrdersService,
        FlvPurchaseOrdersService
    ],
    exports: [
        FlvStoresService,
        FlvProductsService,
        FlvSuppliersService,
        FlvCyclesService,
        FlvStoreOrdersService,
        FlvPurchaseOrdersService
    ]
})
export class FlvModule {}
