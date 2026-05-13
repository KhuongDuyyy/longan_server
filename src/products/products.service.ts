import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, Product, ProductVariant } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateProductDto } from "./dto/create-product.dto";
import { ListProductsQueryDto } from "./dto/list-products-query.dto";
import { UpdateProductDto } from "./dto/update-product.dto";

type ProductWithVariants = Product & { variants: ProductVariant[] };

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublic(query: ListProductsQueryDto) {
    const products = await this.prisma.product.findMany({
      where: this.buildPublicWhere(query),
      include: { variants: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
      take: query.limit
    });

    return products.map((product) => this.toProductResponse(product));
  }

  async findAdmin(query: ListProductsQueryDto) {
    const products = await this.prisma.product.findMany({
      where: this.buildAdminWhere(query),
      include: { variants: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
      take: query.limit
    });

    return products.map((product) => this.toProductResponse(product));
  }

  async findOnePublic(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      include: { variants: { orderBy: { sortOrder: "asc" } } }
    });

    if (!product) {
      throw new NotFoundException("Product not found.");
    }

    return this.toProductResponse(product);
  }

  async findRelated(slug: string, limit = 4) {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true }
    });

    if (!product) {
      throw new NotFoundException("Product not found.");
    }

    const sameCategory = await this.prisma.product.findMany({
      where: {
        slug: { not: slug },
        category: product.category,
        isActive: true
      },
      include: { variants: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
      take: limit
    });

    if (sameCategory.length >= limit) {
      return sameCategory.map((item) => this.toProductResponse(item));
    }

    const fallback = await this.prisma.product.findMany({
      where: {
        slug: { notIn: [slug, ...sameCategory.map((item) => item.slug)] },
        isActive: true
      },
      include: { variants: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
      take: limit - sameCategory.length
    });

    return [...sameCategory, ...fallback].map((item) => this.toProductResponse(item));
  }

  async create(dto: CreateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { slug: dto.id } });

    if (existing) {
      throw new BadRequestException("Product id already exists.");
    }

    const product = await this.prisma.product.create({
      data: this.toProductCreateInput(dto),
      include: { variants: { orderBy: { sortOrder: "asc" } } }
    });

    return this.toProductResponse(product);
  }

  async update(slug: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({ where: { slug } });

    if (!product) {
      throw new NotFoundException("Product not found.");
    }

    const nextSlug = dto.id ?? slug;

    if (nextSlug !== slug) {
      const conflict = await this.prisma.product.findUnique({ where: { slug: nextSlug } });
      if (conflict) {
        throw new BadRequestException("Product id already exists.");
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.variants) {
        await tx.productVariant.deleteMany({ where: { productId: product.id } });
      }

      return tx.product.update({
        where: { id: product.id },
        data: this.toProductUpdateInput(dto, nextSlug),
        include: { variants: { orderBy: { sortOrder: "asc" } } }
      });
    });

    return this.toProductResponse(updated);
  }

  private buildPublicWhere(query: ListProductsQueryDto): Prisma.ProductWhereInput {
    return {
      ...this.buildSharedWhere(query),
      isActive: true
    };
  }

  private buildAdminWhere(query: ListProductsQueryDto): Prisma.ProductWhereInput {
    return this.buildSharedWhere(query);
  }

  private buildSharedWhere(query: ListProductsQueryDto): Prisma.ProductWhereInput {
    return {
      ...(query.category ? { category: query.category } : {}),
      ...(query.featured !== undefined ? { featured: query.featured } : {}),
      ...(query.tag ? { tags: { has: query.tag } } : {})
    };
  }

  private toProductCreateInput(dto: CreateProductDto): Prisma.ProductCreateInput {
    return {
      slug: dto.id,
      name: dto.name,
      description: dto.description,
      longDescription: dto.longDescription,
      category: dto.category,
      tags: dto.tags ?? [],
      price: dto.price,
      oldPrice: dto.oldPrice,
      unit: dto.unit,
      image: dto.image,
      detailImages: dto.detailImages ?? [],
      badge: dto.badge,
      featured: dto.featured ?? false,
      highlights: dto.highlights ?? [],
      specifications: this.toSpecificationsJson(dto.specifications ?? []),
      storageTips: dto.storageTips ?? [],
      origin: dto.origin,
      stockQuantity: dto.stockQuantity ?? 0,
      isActive: dto.isActive ?? true,
      variants: {
        create: (dto.variants ?? []).map((variant, index) => ({
          slug: variant.id,
          name: variant.name,
          description: variant.description,
          price: variant.price,
          oldPrice: variant.oldPrice,
          unit: variant.unit,
          image: variant.image,
          badge: variant.badge,
          stockLabel: variant.stockLabel,
          sortOrder: variant.sortOrder ?? index
        }))
      }
    };
  }

  private toProductUpdateInput(dto: UpdateProductDto, slug: string): Prisma.ProductUpdateInput {
    const variants = dto.variants
      ? {
          create: dto.variants.map((variant, index) => ({
            slug: variant.id,
            name: variant.name,
            description: variant.description,
            price: variant.price,
            oldPrice: variant.oldPrice,
            unit: variant.unit,
            image: variant.image,
            badge: variant.badge,
            stockLabel: variant.stockLabel,
            sortOrder: variant.sortOrder ?? index
          }))
        }
      : undefined;

    return {
      slug,
      name: dto.name,
      description: dto.description,
      longDescription: dto.longDescription,
      category: dto.category,
      tags: dto.tags,
      price: dto.price,
      oldPrice: dto.oldPrice,
      unit: dto.unit,
      image: dto.image,
      detailImages: dto.detailImages,
      badge: dto.badge,
      featured: dto.featured,
      highlights: dto.highlights,
      specifications: dto.specifications ? this.toSpecificationsJson(dto.specifications) : undefined,
      storageTips: dto.storageTips,
      origin: dto.origin,
      stockQuantity: dto.stockQuantity,
      isActive: dto.isActive,
      variants
    };
  }

  toProductResponse(product: ProductWithVariants) {
    return {
      id: product.slug,
      name: product.name,
      description: product.description,
      longDescription: product.longDescription,
      price: Number(product.price),
      oldPrice: product.oldPrice === null ? undefined : Number(product.oldPrice),
      unit: product.unit,
      image: product.image,
      detailImages: product.detailImages,
      category: product.category,
      tags: product.tags,
      variants: product.variants.map((variant) => ({
        id: variant.slug,
        name: variant.name,
        description: variant.description,
        price: Number(variant.price),
        oldPrice: variant.oldPrice === null ? undefined : Number(variant.oldPrice),
        unit: variant.unit,
        image: variant.image,
        badge: variant.badge,
        stockLabel: variant.stockLabel
      })),
      badge: product.badge,
      featured: product.featured,
      highlights: product.highlights,
      specifications: product.specifications,
      storageTips: product.storageTips,
      origin: product.origin,
      stockQuantity: product.stockQuantity,
      isActive: product.isActive
    };
  }

  private toSpecificationsJson(specifications: Array<{ label: string; value: string }>): Prisma.InputJsonValue {
    return specifications.map((item) => ({
      label: item.label,
      value: item.value
    }));
  }
}
