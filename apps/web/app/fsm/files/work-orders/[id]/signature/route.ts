import { workOrderPath } from '@/lib/api/fsm';
import { serveStoredFile } from '@/lib/stored-file';

interface SignatureContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: SignatureContext) {
  return serveStoredFile(`${workOrderPath((await params).id)}/signature/content`);
}
