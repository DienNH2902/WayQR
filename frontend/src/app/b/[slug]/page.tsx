import { ChooseStart } from '@/features/visitor/choose-start';

/** Vào tòa nhà không qua QR: /b/{slug}. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ChooseStart slug={decodeURIComponent(slug)} />;
}
