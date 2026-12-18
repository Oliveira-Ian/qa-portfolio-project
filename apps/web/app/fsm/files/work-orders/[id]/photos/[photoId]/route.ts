import { workOrderPhotoPath } from '@/lib/api/fsm';
import { serveStoredFile } from '@/lib/stored-file';

interface PhotoContext {
  params: Promise<{ id: string; photoId: string }>;
}

export async function GET(_request: Request, { params }: PhotoContext) {
  const { id, photoId } = await params;

  return serveStoredFile(`${workOrderPhotoPath(id, photoId)}/content`);
}
