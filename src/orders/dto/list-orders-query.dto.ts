import { IsEnum, IsOptional } from "class-validator";
import { OrderStatus } from "@prisma/client";

export class ListOrdersQueryDto {
  @IsEnum(OrderStatus)
  @IsOptional()
  status?: OrderStatus;
}
