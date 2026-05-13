import { Injectable } from "@nestjs/common";
import { OrderStatus } from "@prisma/client";
import { OrdersService } from "../orders/orders.service";
import { PrismaService } from "../prisma/prisma.service";

function formatVnd(value: number) {
  return new Intl.NumberFormat("vi-VN").format(value) + "đ";
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService
  ) {}

  async getDashboard() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [ordersToday, revenueToday, pendingOrders, lowStockProducts, recentOrders] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
      this.prisma.order.aggregate({
        where: {
          createdAt: { gte: startOfToday },
          status: { not: OrderStatus.cancelled }
        },
        _sum: { total: true }
      }),
      this.prisma.order.count({ where: { status: OrderStatus.pending } }),
      this.prisma.product.count({
        where: {
          isActive: true,
          stockQuantity: { lte: 5 }
        }
      }),
      this.prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "desc" },
        take: 5
      })
    ]);

    return {
      stats: [
        { label: "Đơn hôm nay", value: String(ordersToday), tone: "green" },
        { label: "Doanh thu hôm nay", value: formatVnd(Number(revenueToday._sum.total ?? 0)), tone: "yellow" },
        { label: "Đơn chờ xác nhận", value: String(pendingOrders), tone: "red" },
        { label: "Sản phẩm sắp hết hàng", value: String(lowStockProducts), tone: "gray" }
      ],
      recentOrders: recentOrders.map((order) => this.ordersService.toOrderResponse(order))
    };
  }
}
