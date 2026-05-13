import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { User } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateMeDto } from "./dto/update-me.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async updateMe(userId: string, dto: UpdateMeDto) {
    const uniqueChecks = [{ email: dto.email }, { phone: dto.phone }].filter((item) => Object.values(item)[0] !== undefined);
    const conflict = uniqueChecks.length
      ? await this.prisma.user.findFirst({
          where: {
            id: { not: userId },
            OR: uniqueChecks
          }
        })
      : null;

    if (conflict) {
      throw new BadRequestException("Email or phone already exists.");
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: dto
      });

      return this.toPublicUser(user);
    } catch {
      throw new NotFoundException("User not found.");
    }
  }

  private toPublicUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      role: user.role
    };
  }
}
