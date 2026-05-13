# longan_server

Backend REST API cho website bán nhãn `longan_website`.

## Stack

- TypeScript
- NestJS
- PostgreSQL
- Prisma ORM
- JWT authentication
- REST API
- npm

## Cài đặt

```bash
npm install
```

## Cấu hình môi trường

Tạo file `.env` từ `.env.example`:

```bash
cp .env.example .env
```

Các biến đang dùng:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/longan_db?schema=public"
PORT=4000
FRONTEND_URL="http://localhost:3000"
JWT_SECRET="replace-with-a-long-random-secret"
JWT_EXPIRES_IN="7d"
SEED_ADMIN_NAME="Admin Nhãn Việt"
SEED_ADMIN_EMAIL="admin@nhanviet.vn"
SEED_ADMIN_PHONE="0866918366"
SEED_ADMIN_PASSWORD="admin123456"
```

## Chạy PostgreSQL local

Ví dụ bằng Docker:

```bash
docker run --name longan-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=longan_db \
  -p 5432:5432 \
  -d postgres:16
```

## Prisma

```bash
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate -- --name init
npm run prisma:seed
```

## Chạy server

```bash
npm run start:dev
```

Base URL mặc định:

```text
http://localhost:4000/api
```

## Endpoint

Public:

- `GET /api/products`
- `GET /api/products?featured=true`
- `GET /api/products?category=fresh`
- `GET /api/products?category=dried&tag=Túi%20500g&limit=4`
- `GET /api/products/:id`
- `GET /api/products/:id/related?limit=4`
- `POST /api/orders`
- `POST /api/contact`

Auth:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/users/me`
- `GET /api/orders/my`
- `PATCH /api/orders/:id/cancel`

Admin:

- `GET /api/admin/dashboard`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:id/status`
- `GET /api/admin/products`
- `POST /api/admin/products`
- `PATCH /api/admin/products/:id`

Admin endpoints cần header:

```text
Authorization: Bearer <accessToken>
```

## Ví dụ request

Đăng nhập:

```http
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "admin@nhanviet.vn",
  "password": "admin123456"
}
```

Tạo đơn hàng:

```http
POST /api/orders
Content-Type: application/json

{
  "customerName": "Nguyễn Văn A",
  "phone": "0866.918.366",
  "address": "Quận Cầu Giấy, Hà Nội",
  "note": "Giao giờ hành chính",
  "paymentMethod": "COD",
  "items": [
    {
      "productId": "fresh-1kg",
      "variantId": "fresh-1kg",
      "quantity": 2
    }
  ]
}
```

Server tự lấy giá sản phẩm/variant từ database khi tạo đơn, không dùng giá gửi từ frontend.

Gửi liên hệ:

```http
POST /api/contact
Content-Type: application/json

{
  "name": "Nguyễn Văn A",
  "phone": "0866.918.366",
  "email": "email@example.com",
  "subject": "Tư vấn sản phẩm",
  "message": "Bạn cần tư vấn sản phẩm nào?"
}
```

Đổi trạng thái đơn hàng trong admin:

```http
PATCH /api/admin/orders/NV-2026-0018/status
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "status": "confirmed"
}
```

## Ghi chú thiết kế

- `Product.id` trong response là slug từ frontend mock, ví dụ `fresh-1kg`.
- `ProductVariant.id` trong response là variant id từ frontend mock, ví dụ `dried-500g`.
- `Order.id` trong response là mã đơn, ví dụ `NV-2026-0018`.
- `OrderItem` lưu snapshot tên, đơn vị, ảnh và giá tại thời điểm đặt hàng để không bị sai khi sản phẩm đổi giá.
- Guest checkout được hỗ trợ bằng `POST /api/orders` không cần token. Nếu có token hợp lệ, đơn sẽ gắn với user.
