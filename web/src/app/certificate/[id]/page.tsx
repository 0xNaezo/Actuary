import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadBundle } from "@/lib/data";
import { CertificateApp } from "@/components/certificate/CertificateApp";

type Props = { params: Promise<{ id: string }> };

function nameFor(id: number): string | null {
  const dir = loadBundle("coin_directory");
  const row = dir?.rows.find((r) => r[0] === id);
  return row ? `${row[1]} (${row[2]})` : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const n = Number(id);
  const label = Number.isInteger(n) && n > 0 ? (nameFor(n) ?? `CMC #${n}`) : "Unknown coin";
  const title = `${label} — actuarial certificate`;
  const description = `Probability that ${label} survives 1, 3 and 5 years, scored on 13 years of CoinMarketCap life tables. #BuildwithCMC`;
  const image = { url: `/api/og/certificate/${id}`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    openGraph: { title, description, images: [image], type: "article" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function CertificateIdPage({ params }: Props) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) notFound();
  return (
    <main className="mx-auto max-w-[1240px] px-4 py-8 md:px-8">
      <div className="kicker">Actuarial certificate · live keyless scoring</div>
      <h1 className="headline mt-1 text-[36px] md:text-[48px]">What are the odds it is still here in five years?</h1>
      <div className="mt-6">
        <CertificateApp initialId={n} cox={loadBundle("cox_model")} lindy={loadBundle("lindy_weibull")} />
      </div>
    </main>
  );
}
