import { FloorEditor } from '@/features/admin/editor/floor-editor';

export default async function Page({ params }: { params: Promise<{ floorId: string }> }) {
  const { floorId } = await params;
  return <FloorEditor floorId={decodeURIComponent(floorId)} />;
}
