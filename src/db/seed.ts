/**
 * Seeds the Anné catalogue with realistic sample data.
 * Every product, price, offer and setting created here can be edited or removed from /admin.
 *
 *   npm run db:seed            (only seeds an empty database)
 *   npm run db:seed -- --reset (wipes catalogue/orders and seeds again)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { getDb, schema } from "./index";
import { DEFAULT_SETTINGS } from "../lib/settings";

const U = (id: string) => `https://images.unsplash.com/photo-${id}`;

type Seed = {
  name: string;
  brand: string;
  gender: "women" | "men" | "unisex";
  family: string;
  concentration: string;
  short: string;
  description: string;
  top: string[];
  middle: string[];
  base: string[];
  images: string[];
  variants: { ml: number; price: number; compareAt?: number; stock: number }[];
  bestseller?: boolean;
  newArrival?: boolean;
  sales: number;
  daysAgo: number;
};

const PRODUCTS: Seed[] = [
  {
    name: "N°5 Eau de Parfum",
    brand: "Chanel",
    gender: "women",
    family: "Floral",
    concentration: "Eau de Parfum",
    short: "The quintessential floral aldehyde — luminous, powdery and timeless.",
    description:
      "Created in 1921, N°5 remains the world's most celebrated fragrance. An abstract bouquet of May rose and jasmine is lifted by sparkling aldehydes and settles into a warm, powdery trail of sandalwood and vanilla.",
    top: ["Aldehydes", "Neroli", "Ylang-Ylang"],
    middle: ["May Rose", "Jasmine", "Iris"],
    base: ["Sandalwood", "Vanilla", "Vetiver"],
    images: [U("1541643600914-78b084683601")],
    variants: [
      { ml: 50, price: 23500, stock: 14 },
      { ml: 100, price: 32500, stock: 9 },
    ],
    bestseller: true,
    sales: 142,
    daysAgo: 120,
  },
  {
    name: "Coco Mademoiselle",
    brand: "Chanel",
    gender: "women",
    family: "Chypre",
    concentration: "Eau de Parfum",
    short: "A fresh, oriental chypre with a bright orange and patchouli signature.",
    description:
      "Irresistibly sexy and spirited, Coco Mademoiselle opens with vivid citrus before revealing a transparent heart of rose and jasmine, anchored by a clean, modern patchouli.",
    top: ["Orange", "Bergamot", "Grapefruit"],
    middle: ["Rose", "Jasmine", "Lychee"],
    base: ["Patchouli", "Vetiver", "White Musk"],
    images: [U("1592945403244-b3fbafd7f539"), U("1595425970377-c9703cf48b6d"), U("1592914610354-fd354ea45e48")],
    variants: [
      { ml: 50, price: 22500, stock: 11 },
      { ml: 100, price: 31000, stock: 6 },
    ],
    bestseller: true,
    sales: 168,
    daysAgo: 110,
  },
  {
    name: "Coco Noir",
    brand: "Chanel",
    gender: "women",
    family: "Amber",
    concentration: "Eau de Parfum",
    short: "Deep, mysterious and elegant — rose and patchouli wrapped in incense.",
    description:
      "Inspired by the black and gold of Venice, Coco Noir is a nocturnal oriental with a heart of rose and jasmine resting on patchouli, tonka bean and a soft breath of incense.",
    top: ["Grapefruit", "Bergamot"],
    middle: ["Rose", "Jasmine", "Geranium"],
    base: ["Patchouli", "Tonka Bean", "Incense", "Sandalwood"],
    images: [U("1594035910387-fea47794261f"), U("1585386959984-a4155224a1ad")],
    variants: [
      { ml: 50, price: 22000, stock: 7 },
      { ml: 100, price: 30500, stock: 4 },
    ],
    sales: 54,
    daysAgo: 95,
  },
  {
    name: "Gabrielle",
    brand: "Chanel",
    gender: "women",
    family: "Floral",
    concentration: "Eau de Parfum",
    short: "A radiant solar floral built around four white flowers.",
    description:
      "Gabrielle is an abstract white floral composed of jasmine, ylang-ylang, orange blossom and Grasse tuberose — luminous, sensual and utterly modern.",
    top: ["Mandarin", "Grapefruit", "Blackcurrant"],
    middle: ["Jasmine", "Tuberose", "Orange Blossom", "Ylang-Ylang"],
    base: ["Sandalwood", "Musk"],
    images: [U("1563170351-be82bc888aa4")],
    variants: [
      { ml: 50, price: 21500, compareAt: 23500, stock: 8 },
      { ml: 100, price: 29500, compareAt: 32000, stock: 5 },
    ],
    sales: 37,
    daysAgo: 60,
  },
  {
    name: "Black Opium",
    brand: "Yves Saint Laurent",
    gender: "women",
    family: "Gourmand",
    concentration: "Eau de Parfum",
    short: "An addictive gourmand of black coffee, white flowers and vanilla.",
    description:
      "Black Opium is a glam-rock fragrance full of mystery and energy. A shot of adrenaline from black coffee meets the sensuality of white flowers and the comfort of vanilla.",
    top: ["Pink Pepper", "Pear", "Orange Blossom"],
    middle: ["Coffee", "Jasmine", "Bitter Almond"],
    base: ["Vanilla", "Patchouli", "Cedarwood"],
    images: [U("1600612253971-422e7f7faeb6")],
    variants: [
      { ml: 50, price: 17500, stock: 16 },
      { ml: 90, price: 24000, stock: 10 },
    ],
    bestseller: true,
    sales: 131,
    daysAgo: 100,
  },
  {
    name: "La Vie Est Belle",
    brand: "Lancôme",
    gender: "women",
    family: "Gourmand",
    concentration: "Eau de Parfum",
    short: "A joyful iris gourmand — praline, vanilla and patchouli.",
    description:
      "A declaration of happiness in a bottle. La Vie Est Belle pairs precious iris with a gourmand accord of praline and vanilla for a sweet, luminous and long-lasting trail.",
    top: ["Blackcurrant", "Pear"],
    middle: ["Iris", "Jasmine", "Orange Blossom"],
    base: ["Praline", "Vanilla", "Patchouli", "Tonka Bean"],
    images: [U("1613521140785-e85e427f8002")],
    variants: [
      { ml: 50, price: 16500, stock: 12 },
      { ml: 100, price: 22500, stock: 7 },
    ],
    sales: 88,
    daysAgo: 85,
  },
  {
    name: "Miss Dior",
    brand: "Dior",
    gender: "women",
    family: "Floral",
    concentration: "Eau de Parfum",
    short: "A couture bouquet of Grasse rose and lily of the valley.",
    description:
      "Miss Dior is a love-filled floral, blooming with Grasse rose and lily of the valley, softened by iris and a delicate musky trail.",
    top: ["Mandarin", "Pink Pepper"],
    middle: ["Grasse Rose", "Lily of the Valley", "Peony"],
    base: ["Iris", "Musk", "Vanilla"],
    images: [U("1458538977777-0549b2370168"), U("1678984633768-c4fd5a01732a"), U("1617943539287-d6fe110ac7ad")],
    variants: [
      { ml: 50, price: 19500, stock: 10 },
      { ml: 100, price: 27500, stock: 6 },
    ],
    newArrival: true,
    sales: 26,
    daysAgo: 6,
  },
  {
    name: "Miu Miu Eau de Parfum",
    brand: "Miu Miu",
    gender: "women",
    family: "Floral",
    concentration: "Eau de Parfum",
    short: "Fresh, green lily of the valley with a soft, milky akigalawood.",
    description:
      "Playful and unexpected, Miu Miu combines dewy lily of the valley with a green, crunchy rose and the warm, peppery akigalawood for a fresh floral with character.",
    top: ["Lily of the Valley"],
    middle: ["Rose", "Jasmine"],
    base: ["Akigalawood", "Musk"],
    images: [U("1557170334-a9632e77c6e4")],
    variants: [
      { ml: 50, price: 13500, compareAt: 16000, stock: 6 },
      { ml: 100, price: 18500, compareAt: 21500, stock: 3 },
    ],
    sales: 19,
    daysAgo: 70,
  },
  {
    name: "Bleu de Chanel",
    brand: "Chanel",
    gender: "men",
    family: "Woody",
    concentration: "Eau de Parfum",
    short: "An aromatic-woody signature of freedom — citrus, incense and cedar.",
    description:
      "Bleu de Chanel is a tribute to masculine freedom: a woody aromatic fragrance with a fresh citrus opening, a spicy heart and a sensual base of sandalwood and cedar.",
    top: ["Grapefruit", "Lemon", "Mint"],
    middle: ["Ginger", "Nutmeg", "Jasmine"],
    base: ["Incense", "Cedar", "Sandalwood", "Labdanum"],
    images: [U("1523293182086-7651a899d37f")],
    variants: [
      { ml: 50, price: 19500, stock: 15 },
      { ml: 100, price: 27000, stock: 12 },
    ],
    bestseller: true,
    sales: 176,
    daysAgo: 115,
  },
  {
    name: "Sauvage",
    brand: "Dior",
    gender: "men",
    family: "Aromatic",
    concentration: "Eau de Parfum",
    short: "Raw, fresh and noble — Calabrian bergamot and ambroxan.",
    description:
      "Sauvage Eau de Parfum is inspired by wide-open spaces under a blue desert sky. Juicy Calabrian bergamot meets a smoky, spicy heart and a warm vanilla-ambroxan trail.",
    top: ["Calabrian Bergamot", "Pepper"],
    middle: ["Lavender", "Sichuan Pepper", "Star Anise", "Nutmeg"],
    base: ["Ambroxan", "Vanilla"],
    images: [
      U("1747916148863-7164d8920b57"),
      U("1701476491193-afa6ac5dd6e4"),
      U("1698877577733-65ae7dee328c"),
    ],
    variants: [
      { ml: 60, price: 18500, stock: 18 },
      { ml: 100, price: 25500, stock: 14 },
    ],
    bestseller: true,
    sales: 204,
    daysAgo: 118,
  },
  {
    name: "Eros",
    brand: "Versace",
    gender: "men",
    family: "Aromatic",
    concentration: "Eau de Toilette",
    short: "Mint, green apple and tonka — vibrant, seductive and bold.",
    description:
      "Named after the Greek god of love, Eros is a fresh, oriental fougère: mint and green apple over a heart of tonka bean, resting on vanilla, vetiver and cedarwood.",
    top: ["Mint", "Green Apple", "Lemon"],
    middle: ["Tonka Bean", "Geranium", "Ambroxan"],
    base: ["Vanilla", "Vetiver", "Cedarwood"],
    images: [U("1587017539504-67cfbddac569")],
    variants: [
      { ml: 50, price: 9500, stock: 20 },
      { ml: 100, price: 13500, stock: 13 },
    ],
    sales: 97,
    daysAgo: 90,
  },
  {
    name: "Luna Rossa Black",
    brand: "Prada",
    gender: "men",
    family: "Amber",
    concentration: "Eau de Parfum",
    short: "A magnetic amber of bergamot, patchouli and warm coumarin.",
    description:
      "Luna Rossa Black captures the allure of the night. Fresh bergamot contrasts with an intense, sensual base of amber, patchouli and musk.",
    top: ["Bergamot", "Angelica"],
    middle: ["Patchouli", "Coumarin"],
    base: ["Amber", "Musk"],
    images: [U("1610461888750-10bfc601b874")],
    variants: [
      { ml: 50, price: 14500, stock: 9 },
      { ml: 100, price: 19500, stock: 5 },
    ],
    newArrival: true,
    sales: 21,
    daysAgo: 10,
  },
  {
    name: "Acqua di Giò",
    brand: "Giorgio Armani",
    gender: "men",
    family: "Aquatic",
    concentration: "Eau de Toilette",
    short: "The iconic marine citrus — sea salt, bergamot and white musk.",
    description:
      "Acqua di Giò captures the freshness of the Mediterranean: crisp marine notes and sun-warmed citrus meet rosemary and persimmon over a clean woody musk.",
    top: ["Bergamot", "Marine Notes", "Lime"],
    middle: ["Rosemary", "Persimmon", "Jasmine"],
    base: ["White Musk", "Cedar", "Patchouli"],
    images: [U("1619994403073-2cec844b8e63")],
    variants: [
      { ml: 50, price: 11500, stock: 17 },
      { ml: 100, price: 16000, stock: 11 },
    ],
    bestseller: true,
    sales: 119,
    daysAgo: 105,
  },
  {
    name: "The One for Men",
    brand: "Dolce & Gabbana",
    gender: "men",
    family: "Amber",
    concentration: "Eau de Parfum",
    short: "Warm tobacco, amber and spice — refined and quietly seductive.",
    description:
      "The One for Men is a classic oriental-spicy fragrance. Grapefruit and coriander open to a heart of cardamom and ginger, resolving into tobacco, amber and cedar.",
    top: ["Grapefruit", "Coriander", "Basil"],
    middle: ["Cardamom", "Ginger", "Orange Blossom"],
    base: ["Tobacco", "Amber", "Cedarwood"],
    images: [U("1616949755610-8c9bbc08f138")],
    variants: [
      { ml: 50, price: 12500, stock: 10 },
      { ml: 100, price: 17500, stock: 2 },
    ],
    sales: 64,
    daysAgo: 80,
  },
  {
    name: "Replica Jazz Club",
    brand: "Maison Margiela",
    gender: "men",
    family: "Woody",
    concentration: "Eau de Toilette",
    short: "Rum, tobacco leaf and vanilla — a smoky Brooklyn jazz bar.",
    description:
      "Jazz Club recreates the warm atmosphere of a Brooklyn bar in 2013: boozy rum and pink pepper over sweet tobacco leaf and a vanilla bean finish.",
    top: ["Pink Pepper", "Neroli", "Lemon"],
    middle: ["Rum", "Clary Sage", "Java Vetiver"],
    base: ["Tobacco Leaf", "Vanilla Bean", "Styrax"],
    images: [U("1763658731853-ac41d3c42db1"), U("1509432987859-a93add19398d")],
    variants: [{ ml: 100, price: 19500, stock: 8 }],
    newArrival: true,
    sales: 15,
    daysAgo: 4,
  },
  {
    name: "Ombré Leather",
    brand: "Tom Ford",
    gender: "unisex",
    family: "Leather",
    concentration: "Eau de Parfum",
    short: "Supple leather, cardamom and jasmine sambac across a desert sky.",
    description:
      "Ombré Leather evokes the wide-open West. Cardamom spice and jasmine sambac open onto a supple leather heart, warmed by patchouli and white moss.",
    top: ["Cardamom"],
    middle: ["Leather", "Jasmine Sambac"],
    base: ["Amber", "Patchouli", "White Moss"],
    images: [U("1654617058572-f1f473581778")],
    variants: [
      { ml: 50, price: 21000, stock: 7 },
      { ml: 100, price: 29500, stock: 4 },
    ],
    bestseller: true,
    sales: 83,
    daysAgo: 75,
  },
  {
    name: "Tonka 25",
    brand: "Le Labo",
    gender: "unisex",
    family: "Gourmand",
    concentration: "Eau de Parfum",
    short: "Tonka bean, cedar and musk — warm, smooth and unmistakably Le Labo.",
    description:
      "Tonka 25 is a comforting oriental built around Venezuelan tonka bean, with orange blossom and cedar adding depth to a soft, enveloping musky trail.",
    top: ["Orange Blossom"],
    middle: ["Tonka Bean", "Cedar"],
    base: ["Musk", "Vanilla", "Styrax"],
    images: [U("1638777734006-b680454ae5da")],
    variants: [
      { ml: 50, price: 32500, stock: 4 },
      { ml: 100, price: 46500, stock: 2 },
    ],
    newArrival: true,
    sales: 9,
    daysAgo: 3,
  },
  {
    name: "Baie 19",
    brand: "Le Labo",
    gender: "unisex",
    family: "Fresh",
    concentration: "Eau de Parfum",
    short: "The scent of rain on green leaves — juniper, patchouli and petrichor.",
    description:
      "Baie 19 captures the smell of a humid green garden after summer rain: juniper berries and green leaves over a mineral, earthy patchouli.",
    top: ["Juniper Berry", "Green Leaves"],
    middle: ["Petrichor Accord"],
    base: ["Patchouli", "Musk"],
    images: [U("1726135943496-cd61574f281f")],
    variants: [{ ml: 50, price: 31500, stock: 3 }],
    newArrival: true,
    sales: 6,
    daysAgo: 2,
  },
  {
    name: "Bibliothèque",
    brand: "Byredo",
    gender: "unisex",
    family: "Woody",
    concentration: "Eau de Parfum",
    short: "Ripe plum, peach and violet over leather and vanilla — the scent of old books.",
    description:
      "Bibliothèque is a nostalgic, velvety composition of stone fruit and violet resting on leather, patchouli and vanilla, evoking a private library.",
    top: ["Plum", "Peach"],
    middle: ["Violet", "Peony"],
    base: ["Leather", "Patchouli", "Vanilla"],
    images: [U("1664198874730-86cd91c757b7")],
    variants: [
      { ml: 50, price: 27500, compareAt: 30500, stock: 5 },
      { ml: 100, price: 38500, compareAt: 42500, stock: 3 },
    ],
    sales: 22,
    daysAgo: 50,
  },
  {
    name: "Wood Sage & Sea Salt",
    brand: "Jo Malone London",
    gender: "unisex",
    family: "Fresh",
    concentration: "Cologne",
    short: "Mineral sea salt and earthy sage — a windswept walk on the coast.",
    description:
      "Escape the everyday along the windswept shore. Waves breaking white, the air fresh with sea salt and spray, mingled with the woody earthiness of rugged cliffs.",
    top: ["Ambrette Seeds"],
    middle: ["Sea Salt"],
    base: ["Sage", "Grapefruit"],
    images: [U("1664198891866-8a35b73bb95f"), U("1662376569449-cf6cae79defe")],
    variants: [
      { ml: 30, price: 11500, stock: 9 },
      { ml: 100, price: 22500, stock: 6 },
    ],
    bestseller: true,
    sales: 72,
    daysAgo: 88,
  },
  {
    name: "Do Son",
    brand: "Diptyque",
    gender: "unisex",
    family: "Floral",
    concentration: "Eau de Toilette",
    short: "Tuberose carried on a sea breeze — fresh, airy and luminous.",
    description:
      "Do Son is inspired by memories of summer in Vietnam: the scent of tuberose drifting on a warm sea breeze, with rose, orange blossom and a soft musky finish.",
    top: ["Orange Blossom", "Pink Pepper"],
    middle: ["Tuberose", "Rose", "Jasmine"],
    base: ["Musk", "Benzoin"],
    images: [U("1603547547037-cb2289fecaa3")],
    variants: [
      { ml: 50, price: 15500, stock: 0 },
      { ml: 100, price: 21000, stock: 5 },
    ],
    sales: 31,
    daysAgo: 66,
  },
];

const COLLECTIONS = [
  { name: "Evening Signatures", slug: "evening-signatures", description: "Deep, sensual scents made for after dark.", products: ["Coco Noir", "Black Opium", "Luna Rossa Black", "The One for Men", "Ombré Leather", "Replica Jazz Club"] },
  { name: "Fresh & Clean", slug: "fresh-and-clean", description: "Airy citrus, aquatic and green fragrances for everyday wear.", products: ["Acqua di Giò", "Wood Sage & Sea Salt", "Baie 19", "Bleu de Chanel", "Miu Miu Eau de Parfum"] },
  { name: "Gift Favourites", slug: "gift-favourites", description: "Crowd-pleasing icons that make beautiful gifts.", products: ["N°5 Eau de Parfum", "Coco Mademoiselle", "Sauvage", "La Vie Est Belle", "Eros"] },
];

const SAMPLE_CUSTOMERS = [
  ["Wanjiru Kamau", "wanjiru.kamau@example.com", "254712345678", "Kileleshwa, Othaya Rd", "Nairobi"],
  ["Brian Otieno", "brian.otieno@example.com", "254722111222", "Nyali, Links Rd", "Mombasa"],
  ["Amina Hassan", "amina.hassan@example.com", "254733222333", "Lavington, James Gichuru Rd", "Nairobi"],
  ["Kevin Mwangi", "kevin.mwangi@example.com", "254701999888", "Milimani", "Nakuru"],
  ["Grace Achieng", "grace.achieng@example.com", "254745123123", "Kilimani, Argwings Kodhek Rd", "Nairobi"],
  ["David Kiprop", "david.kiprop@example.com", "254711456789", "Elgon View", "Eldoret"],
  ["Faith Njeri", "faith.njeri@example.com", "254790654321", "Runda, Ruaka Rd", "Nairobi"],
  ["Omar Abdi", "omar.abdi@example.com", "254768777666", "South B, Mchumbi Rd", "Nairobi"],
] as const;

async function main() {
  const reset = process.argv.includes("--reset");
  const db = await getDb();
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(schema.products);
  if (existing[0].n > 0 && !reset) {
    console.log("Database already has products — skipping catalogue seed (use --reset to reseed).");
  } else {
    if (reset) {
      await db.execute(sql`TRUNCATE order_status_history, payments, order_items, orders, customers, promotion_products, promotions, discount_codes, price_schedules, price_history, product_collections, collections, product_images, product_variants, products, brands, newsletter_subscribers RESTART IDENTITY CASCADE`);
    }
    const brandIds = new Map<string, number>();
    for (const b of [...new Set(PRODUCTS.map((p) => p.brand))]) {
      const [row] = await db
        .insert(schema.brands)
        .values({ name: b, slug: b.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })
        .returning();
      brandIds.set(b, row.id);
    }
    const productIds = new Map<string, number>();
    const variantIds: { id: number; price: number; productId: number }[] = [];
    for (const p of PRODUCTS) {
      const slug = `${p.brand}-${p.name}`
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/°/g, "")
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const created = new Date(Date.now() - p.daysAgo * 86400_000);
      const [row] = await db
        .insert(schema.products)
        .values({
          slug,
          name: p.name,
          brandId: brandIds.get(p.brand)!,
          gender: p.gender,
          family: p.family,
          concentration: p.concentration,
          shortDescription: p.short,
          description: p.description,
          notesTop: p.top,
          notesMiddle: p.middle,
          notesBase: p.base,
          isBestseller: !!p.bestseller,
          isNewArrival: !!p.newArrival,
          salesCount: p.sales,
          createdAt: created,
          updatedAt: created,
        })
        .returning();
      productIds.set(p.name, row.id);
      await db.insert(schema.productImages).values(
        p.images.map((url, i) => ({ productId: row.id, url, alt: `${p.brand} ${p.name}`, sort: i })),
      );
      for (const v of p.variants) {
        const [vr] = await db
          .insert(schema.productVariants)
          .values({
            productId: row.id,
            sizeMl: v.ml,
            sku: `ANN-${row.id.toString().padStart(3, "0")}-${v.ml}`,
            price: v.price,
            compareAtPrice: v.compareAt ?? null,
            stock: v.stock,
          })
          .returning();
        variantIds.push({ id: vr.id, price: v.price, productId: row.id });
        await db.insert(schema.priceHistory).values({
          variantId: vr.id,
          oldPrice: null,
          newPrice: v.price,
          newCompareAt: v.compareAt ?? null,
          reason: "Initial price",
          changedBy: "seed",
          createdAt: created,
        });
      }
    }
    for (const [i, c] of COLLECTIONS.entries()) {
      const [row] = await db
        .insert(schema.collections)
        .values({ name: c.name, slug: c.slug, description: c.description, featured: true, sort: i })
        .returning();
      await db.insert(schema.productCollections).values(
        c.products.map((n) => ({ productId: productIds.get(n)!, collectionId: row.id })),
      );
    }
    const day = 86400_000;
    const [festive] = await db
      .insert(schema.promotions)
      .values({
        name: "Festive Edit",
        description: "Up to 15% off selected icons for the festive season.",
        discountType: "percent",
        value: 15,
        startsAt: new Date(Date.now() - 2 * day),
        endsAt: new Date(Date.now() + 26 * day),
        isActive: true,
        isFeatured: true,
      })
      .returning();
    await db.insert(schema.promotionProducts).values(
      ["Coco Mademoiselle", "Sauvage", "Black Opium", "Acqua di Giò", "La Vie Est Belle", "Eros"].map((n) => ({
        promotionId: festive.id,
        productId: productIds.get(n)!,
      })),
    );
    const [weekend] = await db
      .insert(schema.promotions)
      .values({
        name: "Niche Weekend",
        description: "KES 2,000 off selected niche fragrances.",
        discountType: "fixed",
        value: 2000,
        startsAt: new Date(Date.now() - day),
        endsAt: new Date(Date.now() + 9 * day),
        isActive: true,
        isFeatured: true,
      })
      .returning();
    await db.insert(schema.promotionProducts).values(
      ["Ombré Leather", "Wood Sage & Sea Salt"].map((n) => ({ promotionId: weekend.id, productId: productIds.get(n)! })),
    );
    // An expired campaign, kept for reference — it no longer affects prices.
    const [expired] = await db
      .insert(schema.promotions)
      .values({
        name: "Valentine's Week",
        description: "10% off women's fragrances.",
        discountType: "percent",
        value: 10,
        startsAt: new Date(Date.now() - 60 * day),
        endsAt: new Date(Date.now() - 50 * day),
        isActive: true,
      })
      .returning();
    await db.insert(schema.promotionProducts).values([{ promotionId: expired.id, productId: productIds.get("N°5 Eau de Parfum")! }]);

    await db.insert(schema.discountCodes).values([
      { code: "WELCOME10", description: "10% off your first order", discountType: "percent", value: 10, minSubtotal: 5000, maxUses: 500 },
      { code: "ANNE2000", description: "KES 2,000 off orders over KES 25,000", discountType: "fixed", value: 2000, minSubtotal: 25000 },
    ]);

    // Upcoming scheduled price change (demonstrates price scheduling)
    const eros = variantIds.find((v) => v.productId === productIds.get("Eros"));
    if (eros)
      await db.insert(schema.priceSchedules).values({
        variantId: eros.id,
        newPrice: eros.price + 500,
        effectiveAt: new Date(Date.now() + 30 * day),
        createdBy: "seed",
      });

    // Sample order history so the dashboard has data to show
    const custIds: number[] = [];
    for (const [name, email, phone] of SAMPLE_CUSTOMERS) {
      const [c] = await db.insert(schema.customers).values({ name, email, phone, createdAt: new Date(Date.now() - 40 * day) }).returning();
      custIds.push(c.id);
    }
    const statuses = ["delivered", "delivered", "delivered", "dispatched", "processing", "delivered", "cancelled"] as const;
    const methods = ["mpesa", "mpesa", "card", "cod"] as const;
    let rnd = 7;
    const rand = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 38; i++) {
      const ci = Math.floor(rand() * SAMPLE_CUSTOMERS.length);
      const c = SAMPLE_CUSTOMERS[ci];
      const created = new Date(Date.now() - Math.floor(rand() * 29 * day) - Math.floor(rand() * day));
      const n = 1 + Math.floor(rand() * 2);
      const lines = Array.from({ length: n }, () => {
        const v = variantIds[Math.floor(rand() * variantIds.length)];
        const p = PRODUCTS.find((x) => productIds.get(x.name) === v.productId)!;
        const variant = p.variants.find((x) => x.price === v.price)!;
        return { v, p, ml: variant.ml, qty: 1 };
      });
      const subtotal = lines.reduce((s, l) => s + l.v.price * l.qty, 0);
      const shipping = subtotal >= 15000 ? 0 : 350;
      const status = i < 3 ? "processing" : statuses[Math.floor(rand() * statuses.length)];
      const method = methods[Math.floor(rand() * methods.length)];
      const paid = status !== "cancelled";
      const ref = "ANN-" + randomBytes(4).toString("hex").toUpperCase().slice(0, 7);
      const [o] = await db
        .insert(schema.orders)
        .values({
          reference: ref,
          accessToken: randomBytes(24).toString("base64url"),
          customerId: custIds[ci],
          customerName: c[0],
          email: c[1],
          phone: c[2],
          addressLine: c[3],
          city: c[4],
          county: c[4],
          subtotal,
          shippingFee: shipping,
          total: subtotal + shipping,
          paymentMethod: method,
          paymentStatus: paid ? "paid" : "failed",
          status,
          stockReleased: status === "cancelled",
          paidAt: paid ? created : null,
          createdAt: created,
          updatedAt: created,
        })
        .returning();
      await db.insert(schema.orderItems).values(
        lines.map((l) => ({
          orderId: o.id,
          productId: l.v.productId,
          variantId: l.v.id,
          productName: l.p.name,
          brandName: l.p.brand,
          sizeMl: l.ml,
          imageUrl: l.p.images[0],
          unitPrice: l.v.price,
          originalUnitPrice: l.v.price,
          quantity: l.qty,
          lineTotal: l.v.price * l.qty,
        })),
      );
      await db.insert(schema.orderStatusHistory).values({ orderId: o.id, toStatus: status, note: "Sample order (seed data)", by: "seed", createdAt: created });
    }
    await db.insert(schema.newsletterSubscribers).values([{ email: "wanjiru.kamau@example.com" }, { email: "grace.achieng@example.com" }]);
    console.log(`✓ Seeded ${PRODUCTS.length} products, ${COLLECTIONS.length} collections, 3 promotions, 2 codes, 38 sample orders`);
  }

  await db
    .insert(schema.siteSettings)
    .values({ key: "site", value: DEFAULT_SETTINGS })
    .onConflictDoNothing();

  const admins = await db.select({ n: sql<number>`count(*)::int` }).from(schema.adminUsers);
  if (admins[0].n === 0) {
    const email = (process.env.ADMIN_EMAIL || "owner@anne.example").toLowerCase();
    let password = process.env.ADMIN_PASSWORD || "";
    let generated = false;
    if (password.length < 10) {
      password = randomBytes(12).toString("base64url");
      generated = true;
    }
    await db.insert(schema.adminUsers).values({
      email,
      name: "Store Owner",
      passwordHash: await bcrypt.hash(password, 12),
      role: "owner",
    });
    console.log(`✓ Created owner account: ${email}`);
    if (generated) {
      console.log(`  Generated password (shown once — store it safely, then change it in Admin › Team): ${password}`);
    }
  }
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
