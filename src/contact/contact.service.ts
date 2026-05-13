import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateContactMessageDto } from "./dto/create-contact-message.dto";

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateContactMessageDto) {
    const message = await this.prisma.contactMessage.create({ data: dto });

    return {
      id: message.id,
      name: message.name,
      phone: message.phone,
      email: message.email,
      subject: message.subject,
      message: message.message,
      createdAt: message.createdAt
    };
  }
}
