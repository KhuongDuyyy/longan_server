import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Order, OrderItem, OrderStatus, PaymentMethod } from "@prisma/client";
import { AuthenticatedUser } from "../common/authenticated-request";
import { PrismaService } from "../prisma/prisma.service";
import { CreateOrderDto, CreateOrderItemDto } from "./dto/create-order.dto";
import { ListOrdersQueryDto } from "./dto/list-orders-query.dto";
import { UpdateOrderStatusDto } from "./dto/update-order-status.dto";

const FREE_SHIPPING_THRESHOLD = 499000;
const STANDARD_SHIPPING_FEE = 30000;

type OrderWithItems = Order & { items: OrderItem[] };

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto, user?: AuthenticatedUser) {
    const preparedItems = await Promise.all(dto.items.map((item) => this.prepareOrderItem(item)));
    const subtotal = preparedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const total = subtotal + shippingFee;
    const orderNumber = await this.getNextOrderNumber();

    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        userId: user?.sub,
        customerName: dto.customerName,
        phone: dto.phone,
        address: dto.address,
        note: dto.note,
        paymentMethod: this.toPaymentMethod(dto.paymentMethod),
        subtotal,
        shippingFee,
        total,
        items: {
          create: preparedItems.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            productSlug: item.productSlug,
            variantSlug: item.variantSlug,
            productName: item.productName,
            variantName: item.variantName,
            unit: item.unit,
            image: item.image,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            lineTotal: item.lineTotal
          }))
        }
      },
      include: { items: true }
    });

    return this.toOrderResponse(order);
  }

  async findMine(userId: string, query: ListOrdersQueryDto) {
    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        ...(query.status ? { status: query.status } : {})
      },
      include: { items: true },
      orderBy: { createdAt: "desc" }
    });

    return orders.map((order) => this.toOrderResponse(order));
  }

  async cancelMine(orderNumber: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { orderNumber, userId },
      include: { items: true }
    });

    if (!order) {
      throw new NotFoundException("Order not found.");
    }

    if (order.status !== OrderStatus.pending) {
      throw new BadRequestException("Only pending orders can be cancelled.");
    }

    const cancelled = await this.prisma.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.cancelled },
      include: { items: true }
    });

    return this.toOrderResponse(cancelled);
  }

  async findAdmin(query: ListOrdersQueryDto) {
    const orders = await this.prisma.order.findMany({
      where: query.status ? { status: query.status } : undefined,
      include: { items: true },
      orderBy: { createdAt: "desc" }
    });

    return orders.map((order) => this.toOrderResponse(order));
  }

  async updateStatus(orderNumber: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true }
    });

    if (!order) {
      throw new NotFoundException("Order not found.");
    }

    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: { status: dto.status },
      include: { items: true }
    });

    return this.toOrderResponse(updated);
  }

  private async prepareOrderItem(item: CreateOrderItemDto) {
    const product = await this.prisma.product.findFirst({
      where: { slug: item.productId, isActive: true },
      include: { variants: { orderBy: { sortOrder: "asc" } } }
    });

    if (!product) {
      throw new NotFoundException(`Product ${item.productId} not found.`);
    }

    const variant = item.variantId ? product.variants.find((candidate) => candidate.slug === item.variantId) : product.variants[0];

    if (item.variantId && !variant) {
      throw new NotFoundException(`Variant ${item.variantId} not found for product ${item.productId}.`);
    }

    const unitPrice = Number(variant?.price ?? product.price);
    const lineTotal = unitPrice * item.quantity;

    return {
      productId: product.id,
      variantId: variant?.id,
      productSlug: product.slug,
      variantSlug: variant?.slug,
      productName: product.name,
      variantName: variant?.name,
      unit: variant?.unit ?? product.unit,
      image: variant?.image ?? product.image,
      unitPrice,
      quantity: item.quantity,
      lineTotal
    };
  }

  private toPaymentMethod(paymentMethod: "COD" | "Bank Transfer") {
    return paymentMethod === "Bank Transfer" ? PaymentMethod.BANK_TRANSFER : PaymentMethod.COD;
  }

  private fromPaymentMethod(paymentMethod: PaymentMethod) {
    return paymentMethod === PaymentMethod.BANK_TRANSFER ? "Bank Transfer" : "COD";
  }

  private async getNextOrderNumber() {
    const year = new Date().getFullYear();
    const prefix = `NV-${year}-`;
    const latest = await this.prisma.order.findFirst({
      where: { orderNumber: { startsWith: prefix } },
      orderBy: { orderNumber: "desc" }
    });
    const lastNumber = latest ? Number(latest.orderNumber.replace(prefix, "")) : 0;

    return `${prefix}${String(lastNumber + 1).padStart(4, "0")}`;
  }

  toOrderResponse(order: OrderWithItems) {
    return {
      id: order.orderNumber,
      date: order.createdAt.toISOString().slice(0, 10),
      status: order.status,
      customerName: order.customerName,
      phone: order.phone,
      address: order.address,
      note: order.note,
      paymentMethod: this.fromPaymentMethod(order.paymentMethod),
      shippingFee: Number(order.shippingFee),
      subtotal: Number(order.subtotal),
      total: Number(order.total),
      items: order.items.map((item) => ({
        product: {
          id: item.productSlug,
          name: item.variantName ? `${item.productName} - ${item.variantName}` : item.productName,
          price: Number(item.unitPrice),
          unit: item.unit,
          image: item.image
        },
        quantity: item.quantity,
        lineTotal: Number(item.lineTotal),
        variantId: item.variantSlug
      }))
    };
  }
}
