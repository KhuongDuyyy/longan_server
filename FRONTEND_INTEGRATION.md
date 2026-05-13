# Tích hợp frontend

Frontend hiện chưa được sửa trong task này. File này liệt kê các điểm nên thay mock bằng API.

## Biến môi trường frontend

Nên thêm vào `longan_website/.env.local` khi tích hợp:

```env
NEXT_PUBLIC_API_BASE_URL="http://localhost:4000/api"
```

## Mock cần thay bằng API

- `src/data/products.ts`
  - Trang chủ: `GET /products?featured=true`, `GET /products?category=fresh`, `GET /products?category=dried`
  - Trang chi tiết: `GET /products/:id`, `GET /products/:id/related?limit=4`
  - Sitemap/product static params cần cân nhắc lại nếu chuyển sang dynamic fetch.

- `src/data/orders.ts`
  - Trang đơn hàng cá nhân: `GET /orders/my`
  - Hủy đơn pending: `PATCH /orders/:id/cancel`
  - Admin đơn hàng: `GET /admin/orders`
  - Admin đổi trạng thái: `PATCH /admin/orders/:id/status`

- `src/data/admin.ts`
  - Dashboard admin: `GET /admin/dashboard`

- User mock trong `src/components/account/AccountContent.tsx`
  - Lấy user: `GET /auth/me`
  - Cập nhật user: `PATCH /users/me`

## Cart và checkout

`CartProvider` hiện lưu cart ở `localStorage`, có thể giữ nguyên. Khi bấm `Gửi đơn hàng` trong `CartModal`, frontend nên gửi:

```ts
{
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  paymentMethod: "COD" | "Bank Transfer";
  items: Array<{
    productId: string;
    variantId?: string;
    quantity: number;
  }>;
}
```

Không gửi giá từ frontend. Backend sẽ tự tính `subtotal`, `shippingFee`, `total`.

## Auth

`LoginModal` có 3 tab:

- Đăng nhập: `POST /auth/login`
- Tạo tài khoản: `POST /auth/register`
- Mua với tư cách khách: không cần tạo user, dùng `POST /orders`

JWT trả về từ login/register nên lưu ở client theo chiến lược frontend chọn. Các request account/order/admin cần header:

```text
Authorization: Bearer <accessToken>
```

## Admin

Frontend hiện có UI admin cho dashboard, đơn hàng, sản phẩm. Backend đã tạo đúng mức này:

- Dashboard stats và recent orders.
- Danh sách đơn hàng và đổi trạng thái.
- Danh sách sản phẩm, thêm sản phẩm, sửa sản phẩm.

Các nav admin khác như danh mục, khách hàng, khuyến mãi, cài đặt hiện chỉ là placeholder nên chưa có API riêng.

## Chưa xác định / cần xác nhận

- Có dùng mã giảm giá `NHANVIET10` thật hay chỉ là banner marketing.
- Có cần flow quên mật khẩu không.
- Có cần upload ảnh đại diện không.
- Có cần quản trị contact message trong admin không.
- Chính sách tồn kho thực tế là theo product hay theo variant.
