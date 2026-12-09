import Image from "next/image";

/** Brand picture behind every orders page (list and single order). */
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 lg:left-64 z-0 bg-white print:hidden">
        <Image
          src="/brand/orders-background.jpg"
          alt=""
          fill
          priority
          sizes="(min-width:1024px) calc(100vw - 16rem), 100vw"
          className="object-contain object-center opacity-90"
        />
      </div>
      <div className="orders-bg relative z-10">{children}</div>
    </>
  );
}
