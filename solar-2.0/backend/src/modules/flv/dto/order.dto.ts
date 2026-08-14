import { IsString, IsNotEmpty, IsUUID, IsNumber, IsEnum, IsOptional, Min, IsDateString } from 'class-validator';
import { StoreOrderItemStatus } from '../entities/store-order-item.entity';
import { PurchaseOrderStatus } from '../entities/purchase-order.entity';

export class UpdateStoreOrderItemDto {
    @IsUUID()
    @IsNotEmpty()
    productId: string;

    @IsNumber()
    @Min(0)
    @IsOptional()
    orderedQty?: number;

    @IsEnum(StoreOrderItemStatus)
    @IsNotEmpty()
    status: StoreOrderItemStatus;

    @IsString()
    @IsOptional()
    cancelReason?: string;
}

export class ConfirmStoreOrderDto {
    @IsUUID()
    @IsNotEmpty()
    storeOrderId: string;
}

export class CreateCycleDto {
    @IsDateString()
    @IsNotEmpty()
    orderDate: string; // Ex: "2026-06-25"
}

export class UpdatePurchaseOrderStatusDto {
    @IsEnum(PurchaseOrderStatus)
    @IsNotEmpty()
    status: PurchaseOrderStatus;
}
