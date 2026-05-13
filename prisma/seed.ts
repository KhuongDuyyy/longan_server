import { PrismaClient, ProductCategory, OrderStatus, PaymentMethod, UserRole } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

type ProductVariantSeed = {
  id: string;
  name: string;
  description?: string;
  price: number;
  oldPrice?: number;
  unit: string;
  image?: string;
  badge?: string;
  stockLabel?: string;
};

type ProductSeed = {
  id: string;
  name: string;
  description: string;
  longDescription?: string;
  price: number;
  oldPrice?: number;
  unit: string;
  image: string;
  detailImages?: string[];
  category: ProductCategory;
  tags: string[];
  variants?: ProductVariantSeed[];
  badge?: string;
  featured?: boolean;
  highlights?: string[];
  specifications?: Array<{ label: string; value: string }>;
  storageTips?: string[];
  origin?: string;
  stockQuantity?: number;
};

const categoryDetails: Record<
  ProductCategory,
  Pick<ProductSeed, "longDescription" | "detailImages" | "highlights" | "specifications" | "storageTips" | "origin">
> = {
  fresh: {
    longDescription:
      "Nhãn lồng tươi được tuyển chọn theo độ chín, độ mọng và độ ngọt trước khi đóng gói. Sản phẩm phù hợp dùng hằng ngày, làm quà biếu hoặc chuẩn bị mâm trái cây gia đình.",
    detailImages: ["/assets/fresh-longan.svg", "/assets/longan-bunch.svg", "/assets/farm-gallery.svg"],
    highlights: ["Cùi dày, hạt nhỏ, vị ngọt thanh", "Thu hoạch và phân loại trong ngày", "Đóng gói chống dập, giữ chùm thoáng khí"],
    specifications: [
      { label: "Nguồn gốc", value: "Vườn nhãn tuyển chọn tại Hưng Yên" },
      { label: "Quy cách", value: "Đóng túi, giỏ hoặc hộp tùy sản phẩm" },
      { label: "Độ chín", value: "Quả già vừa, thơm nhẹ, ăn ngọt thanh" },
      { label: "Giao hàng", value: "Nội thành trong ngày, toàn quốc theo lịch vận chuyển" }
    ],
    storageTips: ["Bảo quản ngăn mát 3-5 ngày.", "Không rửa trước khi cất tủ lạnh.", "Mở thoáng túi nếu chưa dùng ngay để hạn chế hấp hơi."],
    origin: "Hưng Yên"
  },
  dried: {
    longDescription:
      "Nhãn sấy được làm từ nhãn chọn lọc, giữ vị ngọt tự nhiên và hương thơm đặc trưng. Sản phẩm tiện dùng trực tiếp, pha trà, nấu chè hoặc chuẩn bị hộp quà.",
    detailImages: ["/assets/dried-longan.svg", "/assets/dried-bowl.svg", "/assets/gift-combo.svg"],
    highlights: ["Dẻo thơm, ngọt tự nhiên", "Đóng gói sạch, dễ bảo quản", "Dùng ăn trực tiếp, pha trà hoặc nấu chè"],
    specifications: [
      { label: "Thành phần", value: "100% nhãn chọn lọc" },
      { label: "Quy cách", value: "Túi/hộp kín, có hướng dẫn bảo quản" },
      { label: "Hương vị", value: "Thơm đậm, ngọt dịu, hậu vị sạch" },
      { label: "Hạn dùng khuyến nghị", value: "Dùng ngon nhất trong 2-3 tháng sau khi mở" }
    ],
    storageTips: ["Đóng kín miệng túi sau khi dùng.", "Để nơi khô ráo, tránh ánh nắng trực tiếp.", "Có thể bảo quản ngăn mát để giữ độ dẻo lâu hơn."],
    origin: "Nhãn Việt"
  },
  combo: {
    longDescription:
      "Combo được phối từ nhãn tươi, nhãn sấy hoặc hộp quà theo nhu cầu dùng thử và biếu tặng. Mỗi set được đóng gói gọn gàng, dễ vận chuyển và phù hợp nhiều dịp.",
    detailImages: ["/assets/gift-combo.svg", "/assets/fresh-longan.svg", "/assets/dried-longan.svg"],
    highlights: ["Phối nhiều vị trong cùng một set", "Đóng gói lịch sự, phù hợp biếu tặng", "Tối ưu chi phí khi mua nhiều sản phẩm"],
    specifications: [
      { label: "Thành phần", value: "Tùy combo, gồm nhãn tươi và/hoặc nhãn sấy" },
      { label: "Đóng gói", value: "Hộp quà, túi quà hoặc combo tiêu chuẩn" },
      { label: "Phù hợp", value: "Dùng thử, biếu gia đình, đối tác" },
      { label: "Tư vấn", value: "Có thể liên hệ để chọn combo theo ngân sách" }
    ],
    storageTips: ["Tách riêng nhãn tươi và nhãn sấy khi bảo quản.", "Nhãn tươi nên dùng trong 3-5 ngày.", "Nhãn sấy đóng kín sau khi mở hộp/túi."],
    origin: "Nhãn Việt"
  }
};

const freshStandardVariants: ProductVariantSeed[] = [
  { id: "fresh-1kg", name: "1kg tiêu chuẩn", description: "Phù hợp dùng thử hoặc ăn trong ngày", price: 69000, oldPrice: 79000, unit: "kg", image: "/assets/fresh-longan.svg", badge: "Phổ biến", stockLabel: "Còn hàng" },
  { id: "fresh-2kg", name: "2kg gia đình", description: "Túi nhãn tươi cho 3-4 người", price: 135000, unit: "túi", image: "/assets/longan-bunch.svg", badge: "Tiết kiệm", stockLabel: "Còn hàng" },
  { id: "fresh-5kg", name: "5kg tiết kiệm", description: "Phù hợp đặt dùng cả tuần hoặc chia quà", price: 325000, unit: "túi", image: "/assets/fresh-longan.svg", badge: "Giá tốt", stockLabel: "Đặt trước" }
];

const freshBunchVariants: ProductVariantSeed[] = [
  { id: "bunch-2kg", name: "Nguyên chùm 2kg", description: "Chùm đẹp, quả đều", price: 135000, unit: "túi", image: "/assets/longan-bunch.svg", badge: "Mới", stockLabel: "Còn hàng" },
  { id: "bunch-3kg", name: "Nguyên chùm 3kg", description: "Đóng giỏ chống dập", price: 198000, unit: "giỏ", image: "/assets/longan-bunch.svg", badge: "Bán chạy", stockLabel: "Còn hàng" },
  { id: "bunch-5kg", name: "Nguyên chùm 5kg", description: "Phù hợp đặt gia đình đông người", price: 325000, unit: "túi", image: "/assets/fresh-longan.svg", stockLabel: "Đặt trước" }
];

const freshGiftVariants: ProductVariantSeed[] = [
  { id: "gift-2kg", name: "Hộp quà 2kg", description: "Hộp lịch sự, dễ biếu tặng", price: 245000, unit: "hộp", image: "/assets/gift-combo.svg", badge: "Quà biếu", stockLabel: "Còn hàng" },
  { id: "gift-3kg", name: "Hộp quà 3kg", description: "Nhiều hơn cho gia đình, đối tác", price: 349000, unit: "hộp", image: "/assets/gift-combo.svg", stockLabel: "Đặt trước" }
];

const driedVariants: ProductVariantSeed[] = [
  { id: "dried-250g", name: "Túi 250g", description: "Túi nhỏ tiện dùng thử", price: 69000, unit: "túi", image: "/assets/dried-longan.svg", stockLabel: "Còn hàng" },
  { id: "dried-500g", name: "Túi 500g", description: "Lựa chọn phổ biến cho gia đình", price: 125000, unit: "túi", image: "/assets/dried-longan.svg", badge: "Bán chạy", stockLabel: "Còn hàng" },
  { id: "dried-1kg", name: "Túi 1kg", description: "Tiết kiệm hơn khi dùng thường xuyên", price: 239000, unit: "túi", image: "/assets/dried-bowl.svg", badge: "Giá tốt", stockLabel: "Còn hàng" }
];

const driedGiftVariants: ProductVariantSeed[] = [
  { id: "dried-gift-small", name: "Hộp quà nhỏ", description: "Hộp nhãn sấy 500g", price: 289000, unit: "hộp", image: "/assets/gift-combo.svg", badge: "Quà biếu", stockLabel: "Còn hàng" },
  { id: "dried-gift-large", name: "Hộp quà lớn", description: "Hộp phối túi 500g và 1kg", price: 399000, unit: "hộp", image: "/assets/gift-combo.svg", stockLabel: "Đặt trước" }
];

const comboVariants: ProductVariantSeed[] = [
  { id: "combo-trial", name: "Combo dùng thử", description: "Nhãn tươi và nhãn sấy cỡ nhỏ", price: 199000, oldPrice: 229000, unit: "combo", image: "/assets/gift-combo.svg", badge: "Sale", stockLabel: "Còn hàng" },
  { id: "combo-family", name: "Combo gia đình", description: "Tăng lượng nhãn tươi, thêm túi nhãn sấy", price: 289000, unit: "combo", image: "/assets/gift-combo.svg", badge: "Tiết kiệm", stockLabel: "Còn hàng" },
  { id: "combo-gift", name: "Combo quà biếu", description: "Đóng hộp quà lịch sự", price: 399000, unit: "combo", image: "/assets/gift-combo.svg", badge: "Quà biếu", stockLabel: "Đặt trước" }
];

const baseProducts: ProductSeed[] = [
  { id: "fresh-1kg", name: "Nhãn lồng tươi loại 1 - 1kg", description: "Cùi dày, hạt nhỏ, ngọt thanh", price: 69000, oldPrice: 79000, unit: "kg", image: "/assets/fresh-longan.svg", category: ProductCategory.fresh, tags: ["Theo kg", "Tất cả"], badge: "Bán chạy", featured: true, stockQuantity: 24 },
  { id: "fresh-2kg", name: "Nhãn lồng tươi nguyên chùm - 2kg", description: "Tươi ngon, phù hợp ăn gia đình", price: 135000, unit: "túi", image: "/assets/longan-bunch.svg", category: ProductCategory.fresh, tags: ["Nguyên chùm", "Tất cả"], badge: "Mới", featured: true, stockQuantity: 22 },
  { id: "dried-500g", name: "Nhãn sấy dẻo - 500g", description: "Dẻo thơm, ngọt tự nhiên", price: 125000, unit: "túi", image: "/assets/dried-longan.svg", category: ProductCategory.dried, tags: ["Túi 500g", "Tất cả"], badge: "Bán chạy", featured: true, stockQuantity: 20 },
  { id: "combo-trial", name: "Combo nhãn tươi + nhãn sấy", description: "Phù hợp dùng thử hoặc biếu tặng", price: 199000, oldPrice: 229000, unit: "combo", image: "/assets/gift-combo.svg", category: ProductCategory.combo, tags: ["Hộp quà", "Tất cả"], badge: "Sale 10%", featured: true, stockQuantity: 18 },
  { id: "fresh-3kg", name: "Nhãn nguyên chùm - 3kg", description: "Chùm đẹp, quả đều, đóng gói chống dập", price: 198000, unit: "giỏ", image: "/assets/longan-bunch.svg", category: ProductCategory.fresh, tags: ["Nguyên chùm", "Tất cả"], stockQuantity: 16 },
  { id: "fresh-family-5kg", name: "Túi nhãn gia đình - 5kg", description: "Lựa chọn tiết kiệm cho gia đình", price: 325000, unit: "túi", image: "/assets/fresh-longan.svg", category: ProductCategory.fresh, tags: ["Theo kg", "Tất cả"], stockQuantity: 14 },
  { id: "fresh-gift-box", name: "Hộp nhãn lồng cao cấp", description: "Đóng hộp đẹp, phù hợp quà biếu", price: 245000, unit: "hộp", image: "/assets/gift-combo.svg", category: ProductCategory.fresh, tags: ["Hộp quà", "Tất cả"], badge: "Quà biếu", stockQuantity: 12 },
  { id: "dried-250g", name: "Nhãn sấy dẻo - 250g", description: "Túi nhỏ tiện dùng, giữ vị ngọt tự nhiên", price: 69000, unit: "túi", image: "/assets/dried-longan.svg", category: ProductCategory.dried, tags: ["Túi 250g", "Tất cả"], stockQuantity: 10 },
  { id: "dried-crispy-500g", name: "Nhãn sấy khô - 500g", description: "Vị thơm đậm, phù hợp pha trà", price: 139000, unit: "túi", image: "/assets/dried-bowl.svg", category: ProductCategory.dried, tags: ["Túi 500g", "Tất cả"], stockQuantity: 8 },
  { id: "dried-premium", name: "Nhãn sấy cao cấp", description: "Chọn lọc kỹ, đóng gói sạch", price: 159000, unit: "túi", image: "/assets/dried-bowl.svg", category: ProductCategory.dried, tags: ["Túi 500g", "Tất cả"], badge: "Cao cấp", stockQuantity: 6 },
  { id: "dried-gift", name: "Hộp quà nhãn sấy", description: "Hộp quà lịch sự cho gia đình và đối tác", price: 289000, unit: "hộp", image: "/assets/gift-combo.svg", category: ProductCategory.dried, tags: ["Hộp quà", "Tất cả"], badge: "Quà biếu", stockQuantity: 4 },
  { id: "dried-trial-combo", name: "Combo nhãn sấy dùng thử", description: "Gồm túi 250g và 500g", price: 185000, unit: "combo", image: "/assets/gift-combo.svg", category: ProductCategory.combo, tags: ["Tất cả"], badge: "Combo", stockQuantity: 2 }
];

function getDefaultVariants(product: ProductSeed) {
  if (product.variants?.length) return product.variants;
  if (product.category === ProductCategory.combo) return comboVariants;
  if (product.tags.includes("Hộp quà")) return product.category === ProductCategory.fresh ? freshGiftVariants : driedGiftVariants;
  if (product.category === ProductCategory.dried) return driedVariants;
  if (product.tags.includes("Nguyên chùm")) return freshBunchVariants;
  return freshStandardVariants;
}

function uniqueImages(product: ProductSeed, variants: ProductVariantSeed[]) {
  const variantImages = variants.map((variant) => variant.image).filter((image): image is string => Boolean(image));
  return Array.from(new Set([product.image, ...variantImages, ...(categoryDetails[product.category].detailImages ?? [])])).slice(0, 4);
}

const products = baseProducts.map((product) => {
  const details = categoryDetails[product.category];
  const variants = getDefaultVariants(product);
  return {
    ...product,
    variants,
    longDescription: product.longDescription ?? details.longDescription,
    detailImages: product.detailImages ?? uniqueImages(product, variants),
    highlights: product.highlights ?? details.highlights,
    specifications: product.specifications ?? details.specifications,
    storageTips: product.storageTips ?? details.storageTips,
    origin: product.origin ?? details.origin
  };
});

async function upsertProducts() {
  for (const product of products) {
    const existing = await prisma.product.findUnique({ where: { slug: product.id } });

    if (existing) {
      await prisma.productVariant.deleteMany({ where: { productId: existing.id } });
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          name: product.name,
          description: product.description,
          longDescription: product.longDescription,
          category: product.category,
          tags: product.tags,
          price: product.price,
          oldPrice: product.oldPrice,
          unit: product.unit,
          image: product.image,
          detailImages: product.detailImages,
          badge: product.badge,
          featured: product.featured ?? false,
          highlights: product.highlights,
          specifications: product.specifications ?? [],
          storageTips: product.storageTips,
          origin: product.origin,
          stockQuantity: product.stockQuantity ?? 0,
          isActive: true,
          variants: {
            create: product.variants.map((variant, index) => ({
              slug: variant.id,
              name: variant.name,
              description: variant.description,
              price: variant.price,
              oldPrice: variant.oldPrice,
              unit: variant.unit,
              image: variant.image,
              badge: variant.badge,
              stockLabel: variant.stockLabel,
              sortOrder: index
            }))
          }
        }
      });
      continue;
    }

    await prisma.product.create({
      data: {
        slug: product.id,
        name: product.name,
        description: product.description,
        longDescription: product.longDescription,
        category: product.category,
        tags: product.tags,
        price: product.price,
        oldPrice: product.oldPrice,
        unit: product.unit,
        image: product.image,
        detailImages: product.detailImages,
        badge: product.badge,
        featured: product.featured ?? false,
        highlights: product.highlights,
        specifications: product.specifications ?? [],
        storageTips: product.storageTips,
        origin: product.origin,
        stockQuantity: product.stockQuantity ?? 0,
        isActive: true,
        variants: {
          create: product.variants.map((variant, index) => ({
            slug: variant.id,
            name: variant.name,
            description: variant.description,
            price: variant.price,
            oldPrice: variant.oldPrice,
            unit: variant.unit,
            image: variant.image,
            badge: variant.badge,
            stockLabel: variant.stockLabel,
            sortOrder: index
          }))
        }
      }
    });
  }
}

async function seedUsers() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin123456";
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@nhanviet.vn";
  const adminPhone = process.env.SEED_ADMIN_PHONE ?? "0866918366";
  const adminName = process.env.SEED_ADMIN_NAME ?? "Admin Nhãn Việt";

  const admin = await prisma.user.upsert({
    where: { phone: adminPhone },
    create: {
      name: adminName,
      email: adminEmail,
      phone: adminPhone,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: UserRole.ADMIN
    },
    update: {
      name: adminName,
      email: adminEmail,
      role: UserRole.ADMIN
    }
  });

  const customer = await prisma.user.upsert({
    where: { phone: "0866.918.366" },
    create: {
      name: "Nguyễn Minh Anh",
      email: "minhanh@example.com",
      phone: "0866.918.366",
      address: "Quận Cầu Giấy, Hà Nội",
      passwordHash: await bcrypt.hash("customer123", 12),
      role: UserRole.CUSTOMER
    },
    update: {
      name: "Nguyễn Minh Anh",
      email: "minhanh@example.com",
      address: "Quận Cầu Giấy, Hà Nội",
      role: UserRole.CUSTOMER
    }
  });

  return { admin, customer };
}

async function createSnapshotOrder(input: {
  orderNumber: string;
  date: string;
  status: OrderStatus;
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: PaymentMethod;
  shippingFee: number;
  userId?: string;
  items: Array<{ productSlug: string; variantSlug?: string; quantity: number }>;
}) {
  await prisma.order.deleteMany({ where: { orderNumber: input.orderNumber } });

  const items = await Promise.all(
    input.items.map(async (item) => {
      const product = await prisma.product.findUniqueOrThrow({
        where: { slug: item.productSlug },
        include: { variants: { orderBy: { sortOrder: "asc" } } }
      });
      const variant = item.variantSlug ? product.variants.find((candidate) => candidate.slug === item.variantSlug) : product.variants[0];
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
    })
  );
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  await prisma.order.create({
    data: {
      orderNumber: input.orderNumber,
      userId: input.userId,
      status: input.status,
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      note: input.note,
      paymentMethod: input.paymentMethod,
      shippingFee: input.shippingFee,
      subtotal,
      total: subtotal + input.shippingFee,
      createdAt: new Date(input.date),
      items: { create: items }
    }
  });
}

async function seedOrders(customerId: string) {
  await createSnapshotOrder({
    orderNumber: "NV-2026-0018",
    date: "2026-05-06T08:30:00.000Z",
    status: OrderStatus.pending,
    customerName: "Nguyễn Minh Anh",
    phone: "0866.918.366",
    address: "Quận Cầu Giấy, Hà Nội",
    note: "Giao giờ hành chính",
    paymentMethod: PaymentMethod.COD,
    shippingFee: 30000,
    userId: customerId,
    items: [
      { productSlug: "fresh-1kg", variantSlug: "fresh-1kg", quantity: 2 },
      { productSlug: "dried-500g", variantSlug: "dried-500g", quantity: 1 }
    ]
  });

  await createSnapshotOrder({
    orderNumber: "NV-2026-0012",
    date: "2026-05-02T09:10:00.000Z",
    status: OrderStatus.shipping,
    customerName: "Trần Hoàng Nam",
    phone: "0901.222.888",
    address: "TP. Thủ Đức, TP. Hồ Chí Minh",
    paymentMethod: PaymentMethod.BANK_TRANSFER,
    shippingFee: 0,
    items: [{ productSlug: "combo-trial", variantSlug: "combo-trial", quantity: 1 }]
  });

  await createSnapshotOrder({
    orderNumber: "NV-2026-0009",
    date: "2026-04-28T11:00:00.000Z",
    status: OrderStatus.completed,
    customerName: "Lê Phương Linh",
    phone: "0912.345.678",
    address: "TP. Hưng Yên, Hưng Yên",
    paymentMethod: PaymentMethod.COD,
    shippingFee: 0,
    items: [
      { productSlug: "fresh-2kg", variantSlug: "bunch-2kg", quantity: 1 },
      { productSlug: "dried-250g", variantSlug: "dried-250g", quantity: 2 }
    ]
  });
}

async function main() {
  await upsertProducts();
  const { customer } = await seedUsers();
  await seedOrders(customer.id);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
