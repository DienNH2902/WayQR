import type { ReactNode } from 'react';
import { BuildingDraftProvider } from '@/features/admin/building-draft-provider';

export default async function BuildingLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <BuildingDraftProvider slug={decodeURIComponent(slug)}>{children}</BuildingDraftProvider>;
}
