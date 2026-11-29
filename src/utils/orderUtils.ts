import { STORE_CONFIG, type Product } from '../config/storeConfig';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerInfo {
  fullName: string;
  phone: string;
  address: string;
  notes: string;
}

export interface SavedOrder {
  id: string;
  createdAt: string;
  items: { name: string; quantity: number; price: number; priceLabel?: string }[];
  total: number;
  hasCustomPrice: boolean;
  customer: CustomerInfo;
  messageText: string;
}

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('fa-IR')} ${STORE_CONFIG.currency}`;
}

export function formatProductPrice(product: Product): string {
  if (product.priceLabel) return product.priceLabel;
  return formatPrice(product.price);
}

export function generateOrderCode(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `SMX-${random}`;
}

export function buildEitaaOrderMessage(
  orderCode: string,
  items: CartItem[],
  customer: CustomerInfo
): string {
  const total = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const hasCustom = items.some((i) => Boolean(i.product.priceLabel));

  const lines: string[] = [
    `🛒 سفارش جدید از ${STORE_CONFIG.storeName}`,
    `🔖 کد سفارش: ${orderCode}`,
    `━━━━━━━━━━━━━━━━━━`,
    `📦 خدمات انتخاب‌شده:`,
  ];

  items.forEach((item, index) => {
    const num = (index + 1).toLocaleString('fa-IR');
    if (item.product.priceLabel) {
      lines.push(
        `${num}. ${item.product.name} (${item.quantity.toLocaleString('fa-IR')} عدد)`,
        `   قیمت: ${item.product.priceLabel}`
      );
    } else {
      const lineTotal = item.product.price * item.quantity;
      lines.push(
        `${num}. ${item.product.name}`,
        `   تعداد: ${item.quantity.toLocaleString('fa-IR')} × ${formatPrice(item.product.price)} = ${formatPrice(lineTotal)}`
      );
    }
  });

  const totalText = hasCustom
    ? total > 0
      ? `${formatPrice(total)} + هزینه پروژه‌ای (توافقی)`
      : 'توافقی (بستگی به قدرت و پیچیدگی پروژه)'
    : formatPrice(total);

  lines.push(
    `━━━━━━━━━━━━━━━━━━`,
    `💰 جمع کل: ${totalText}`,
    ``,
    `👤 مشخصات مشتری:`,
    `• نام: ${customer.fullName.trim()}`,
    `• تماس: ${customer.phone.trim()}`,
    `• راه‌ارتباطی دریافت فایل: ${customer.address.trim() || 'همین چت ایتا'}`
  );

  if (customer.notes.trim()) {
    lines.push(`• توضیحات سفارش: ${customer.notes.trim()}`);
  }

  return lines.join('\n');
}

export function getEitaaChatUrl(): string {
  const cleanId = STORE_CONFIG.eitaaUsername.replace(/^@/, '').trim();
  return `https://eitaa.com/${cleanId}`;
}
