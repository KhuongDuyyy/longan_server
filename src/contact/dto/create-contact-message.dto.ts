import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateContactMessageDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  phone!: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsIn(["Tư vấn sản phẩm", "Hỗ trợ đơn hàng", "Hợp tác đại lý"])
  subject!: string;

  @IsString()
  @IsNotEmpty()
  message!: string;
}
