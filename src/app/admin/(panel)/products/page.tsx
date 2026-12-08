import Image from "next/image";
import Link from "next/link";
import { asc, desc } from "drizzle-orm";
import { Eye, EyeOff, Plus, Sparkles, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getDb, schema } from "@/db";
import { Badge, Empty, PageHeader, Table } from "@/components/admin/ui";
import { toggleProductFlagAction } from "../../actions/products";
import { formatKES, cn } from "@/lib/utils";

export const metadata = { title: "Products" };

type SP = Promise<{ q?: string; gender?: string; status?: string; stock?: string; deleted?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  await requireAdmin("products");
  const sp = await searchParams;
  const db = await getDb();
  const all = await db.query.products.findMany({
    with: {
      brand: true,
      images: { orderBy: [asc(schema.productImages.sort)], limit: 1 },
      variants: { orderBy: [asc(schema.productVariants.sizeMl)] },
    },
    orderBy: [desc(schema.products.createdAt)],
  });
  const q = sp.q?.toLowerCase().trim();
  const rows = all.filter((p) => {
    if (q && !`${p.name} ${p.brand.name} ${p.variants.map((v) => v.sku).join(" ")}`.toLowerCase().includes(q)) return false;
    if (sp.gender && p.gender !== sp.gender) return false;
    if (sp.status === "visible" && !p.isVisible) return false;
    if (sp.status === "hidden" && p.isVisible) return false;
    if (sp.stock === "low" && !p.variants.some((v) => v.stock <= v.lowStockThreshold)) return false;
    return true;
  });

  const Toggle = ({ id, flag, on, label, Icon }: { id: number; flag: string; on: boolean; label: string; Icon: React.ElementType }) => (
    <form action={toggleProductFlagAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="flag" value={flag} />
      <input type="hidden" name="value" value={on ? "0" : "1"} />
      <button title={`${on ? "Unmark" : "Mark"} ${label}`} aria-label={`${on ? "Unmark" : "Mark"} ${label}`} className={cn("p-1.5 border", on ? "border-orange text-orange-dark bg-[#fff6ef]" : "border-line text-[#bbb] hover:text-ink")}>
        <Icon size={14} />
      </button>
    </form>
  );

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${all.length} perfumes in the catalogue`}
        actions={
          <Link href="/admin/products/new" className="btn-primary h-11 px-5 text-[11px]">
            <Plus size={14} /> Add perfume
          </Link>
        }
      />
      {sp.deleted ? <p className="mb-6 bg-[#eef7f0] text-[#245c30] px-4 py-3 text-[14px]">Product deleted.</p> : null}
      <form className="mb-5 flex flex-wrap gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Search name, brand or SKU" className="input h-10 max-w-xs" />
        <select name="gender" defaultValue={sp.gender ?? ""} className="input h-10 w-auto">
          <option value="">All categories</option>
          <option value="women">Women</option>
          <option value="men">Men</option>
          <option value="unisex">Unisex</option>
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input h-10 w-auto">
          <option value="">Visible &amp; hidden</option>
          <option value="visible">Visible only</option>
          <option value="hidden">Hidden only</option>
        </select>
        <select name="stock" defaultValue={sp.stock ?? ""} className="input h-10 w-auto">
          <option value="">Any stock</option>
          <option value="low">Low / out of stock</option>
        </select>
        <button className="btn-dark h-10 px-5 text-[11px]">Filter</button>
        {Object.values(sp).some(Boolean) ? <Link href="/admin/products" className="self-center text-[12px] underline text-muted">Reset</Link> : null}
      </form>
      {rows.length ? (
        <Table>
          <thead>
            <tr><th>Product</th><th>Category</th><th>Prices</th><th>Stock</th><th>Status</th><th>Visible · Best · New</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const stock = p.variants.reduce((s, v) => s + v.stock, 0);
              const low = p.variants.some((v) => v.stock <= v.lowStockThreshold);
              return (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 group">
                      <span className="relative h-12 w-10 shrink-0 bg-mist">
                        {p.images[0] ? <Image src={p.images[0].url} alt="" fill sizes="40px" className="object-cover" /> : null}
                      </span>
                      <span>
                        <span className="block font-medium group-hover:text-orange-dark">{p.name}</span>
                        <span className="block text-muted text-[12px]">{p.brand.name}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="capitalize">{p.gender}</td>
                  <td className="tabular-nums whitespace-nowrap">
                    {p.variants.map((v) => (
                      <span key={v.id} className="block">
                        {v.sizeMl}ml · {formatKES(v.price)}
                        {v.compareAtPrice ? <span className="ml-1 text-muted line-through">{formatKES(v.compareAtPrice)}</span> : null}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className="tabular-nums">{stock}</span>{" "}
                    {low ? <Badge status={p.variants.some((v) => v.stock <= 0) ? "out" : "low"}>{p.variants.some((v) => v.stock <= 0) ? "size out" : "low"}</Badge> : null}
                  </td>
                  <td>{p.isVisible ? <Badge status="active">Live</Badge> : <Badge status="hidden">Hidden</Badge>}</td>
                  <td>
                    <div className="flex gap-1.5">
                      <Toggle id={p.id} flag="isVisible" on={p.isVisible} label="visible" Icon={p.isVisible ? Eye : EyeOff} />
                      <Toggle id={p.id} flag="isBestseller" on={p.isBestseller} label="bestseller" Icon={Star} />
                      <Toggle id={p.id} flag="isNewArrival" on={p.isNewArrival} label="new arrival" Icon={Sparkles} />
                    </div>
                  </td>
                  <td className="text-right"><Link href={`/admin/products/${p.id}`} className="text-[12px] underline">Edit</Link></td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      ) : (
        <Empty>No products match these filters.</Empty>
      )}
    </>
  );
}
