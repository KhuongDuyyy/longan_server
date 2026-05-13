import { IsNotEmpty, IsString } from "class-validator";

export class ProductSpecificationDto {
  @IsString()
  @IsNotEmpty()
  label!: string;

  @IsString()
  @IsNotEmpty()
  value!: string;
}
