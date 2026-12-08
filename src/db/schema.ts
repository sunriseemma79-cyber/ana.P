import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const adminRole = pgEnum("admin_role", ["owner", "manager", "editor", "support"]);
export const gender = pgEnum("gender", ["women", "men", "unisex"]);
export const discountType = pgEnum("discount_type", ["percent", "fixed"]);
export const paymentMethod = pgEnum("payment_method", ["mpesa", "card", "cod", "test"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "failed", "refunded"]);
export const orderStatus = pgEnum("order_status", [
  "pending",
  "processing",
  "dispatched",
  "delivered",
  "cancelled",
]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/* ---------------- Admin & security ---------------- */

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: adminRole("role").notNull().default("editor"),
  active: boolean("active").notNull().default(true),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: ts("locked_until"),
  lastLoginAt: ts("last_login_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(), // sha256 of the cookie token
    userId: integer("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
    ip: text("ip"),
    userAgent: text("user_agent"),
  },
  (t) => [index("admin_sessions_user_idx").on(t.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    adminId: integer("admin_id").references(() => adminUsers.id, { onDelete: "set null" }),
    adminEmail: text("admin_email"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details"),
    ip: text("ip"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

/* ---------------- Catalogue ---------------- */

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
});

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  imageUrl: text("image_url"),
  featured: boolean("featured").notNull().default(false),
  sort: integer("sort").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brandId: integer("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    gender: gender("gender").notNull(),
    family: text("family").notNull().default("Floral"),
    concentration: text("concentration").notNull().default("Eau de Parfum"),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    notesTop: text("notes_top").array().notNull().default([]),
    notesMiddle: text("notes_middle").array().notNull().default([]),
    notesBase: text("notes_base").array().notNull().default([]),
    isVisible: boolean("is_visible").notNull().default(true),
    isBestseller: boolean("is_bestseller").notNull().default(false),
    isNewArrival: boolean("is_new_arrival").notNull().default(false),
    salesCount: integer("sales_count").notNull().default(0),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("products_gender_idx").on(t.gender), index("products_brand_idx").on(t.brandId)],
);

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull().default(""),
  sort: integer("sort").notNull().default(0),
});

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sizeMl: integer("size_ml").notNull(),
    sku: text("sku").notNull().unique(),
    /** Regular selling price, whole KES */
    price: integer("price").notNull(),
    /** Original / comparison price shown struck through, whole KES */
    compareAtPrice: integer("compare_at_price"),
    stock: integer("stock").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const productCollections = pgTable(
  "product_collections",
  {
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.collectionId] })],
);

/* ---------------- Pricing ---------------- */

export const priceHistory = pgTable(
  "price_history",
  {
    id: serial("id").primaryKey(),
    variantId: integer("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    oldPrice: integer("old_price"),
    newPrice: integer("new_price").notNull(),
    oldCompareAt: integer("old_compare_at"),
    newCompareAt: integer("new_compare_at"),
    reason: text("reason"),
    changedBy: text("changed_by"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("price_history_variant_idx").on(t.variantId)],
);

export const priceSchedules = pgTable("price_schedules", {
  id: serial("id").primaryKey(),
  variantId: integer("variant_id")
    .notNull()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  newPrice: integer("new_price").notNull(),
  newCompareAt: integer("new_compare_at"),
  effectiveAt: ts("effective_at").notNull(),
  appliedAt: ts("applied_at"),
  cancelledAt: ts("cancelled_at"),
  createdBy: text("created_by"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/* ---------------- Promotions ---------------- */

export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  discountType: discountType("discount_type").notNull(),
  value: integer("value").notNull(),
  startsAt: ts("starts_at").notNull(),
  endsAt: ts("ends_at"),
  isActive: boolean("is_active").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const promotionProducts = pgTable(
  "promotion_products",
  {
    promotionId: integer("promotion_id")
      .notNull()
      .references(() => promotions.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.promotionId, t.productId] })],
);

export const discountCodes = pgTable("discount_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull().default(""),
  discountType: discountType("discount_type").notNull(),
  value: integer("value").notNull(),
  minSubtotal: integer("min_subtotal").notNull().default(0),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: ts("starts_at"),
  endsAt: ts("ends_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/* ---------------- Customers & orders ---------------- */

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    reference: text("reference").notNull().unique(),
    /** Random secret that lets the buyer view their confirmation page */
    accessToken: text("access_token").notNull(),
    customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    addressLine: text("address_line").notNull(),
    city: text("city").notNull(),
    county: text("county").notNull().default(""),
    deliveryInstructions: text("delivery_instructions").notNull().default(""),
    subtotal: integer("subtotal").notNull(),
    savings: integer("savings").notNull().default(0),
    codeDiscount: integer("code_discount").notNull().default(0),
    discountCode: text("discount_code"),
    shippingFee: integer("shipping_fee").notNull().default(0),
    total: integer("total").notNull(),
    paymentMethod: paymentMethod("payment_method").notNull(),
    paymentStatus: paymentStatus("payment_status").notNull().default("pending"),
    status: orderStatus("status").notNull().default("pending"),
    stockReleased: boolean("stock_released").notNull().default(false),
    paidAt: ts("paid_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("orders_created_idx").on(t.createdAt), index("orders_customer_idx").on(t.customerId)],
);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  brandName: text("brand_name").notNull(),
  sizeMl: integer("size_ml").notNull(),
  imageUrl: text("image_url"),
  unitPrice: integer("unit_price").notNull(),
  originalUnitPrice: integer("original_unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(),
});

export const orderStatusHistory = pgTable("order_status_history", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  note: text("note"),
  by: text("by"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: paymentMethod("provider").notNull(),
    /** M-Pesa CheckoutRequestID or Paystack reference */
    providerRef: text("provider_ref"),
    receipt: text("receipt"),
    amount: integer("amount").notNull(),
    status: paymentStatus("status").notNull().default("pending"),
    message: text("message"),
    raw: jsonb("raw"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payments_provider_ref_idx").on(t.provider, t.providerRef)],
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/* ---------------- Relations ---------------- */

export const productsRelations = relations(products, ({ one, many }) => ({
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  images: many(productImages),
  variants: many(productVariants),
  collections: many(productCollections),
  promotions: many(promotionProducts),
}));
export const brandsRelations = relations(brands, ({ many }) => ({ products: many(products) }));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const productVariantsRelations = relations(productVariants, ({ one, many }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
  history: many(priceHistory),
  schedules: many(priceSchedules),
}));
export const priceHistoryRelations = relations(priceHistory, ({ one }) => ({
  variant: one(productVariants, { fields: [priceHistory.variantId], references: [productVariants.id] }),
}));
export const priceSchedulesRelations = relations(priceSchedules, ({ one }) => ({
  variant: one(productVariants, { fields: [priceSchedules.variantId], references: [productVariants.id] }),
}));
export const collectionsRelations = relations(collections, ({ many }) => ({ products: many(productCollections) }));
export const productCollectionsRelations = relations(productCollections, ({ one }) => ({
  product: one(products, { fields: [productCollections.productId], references: [products.id] }),
  collection: one(collections, { fields: [productCollections.collectionId], references: [collections.id] }),
}));
export const promotionsRelations = relations(promotions, ({ many }) => ({ products: many(promotionProducts) }));
export const promotionProductsRelations = relations(promotionProducts, ({ one }) => ({
  promotion: one(promotions, { fields: [promotionProducts.promotionId], references: [promotions.id] }),
  product: one(products, { fields: [promotionProducts.productId], references: [products.id] }),
}));
export const customersRelations = relations(customers, ({ many }) => ({ orders: many(orders) }));
export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
  payments: many(payments),
  history: many(orderStatusHistory),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));
export const orderStatusHistoryRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(orders, { fields: [orderStatusHistory.orderId], references: [orders.id] }),
}));
export const adminSessionsRelations = relations(adminSessions, ({ one }) => ({
  user: one(adminUsers, { fields: [adminSessions.userId], references: [adminUsers.id] }),
}));
