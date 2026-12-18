import { Skeleton } from '@/components/ui/skeleton';
import { getTranslator } from '@/lib/i18n/server';

const CARD = 'rounded-xl border border-border bg-surface shadow-fsm-card';

/**
 * Shown while an Oliveira FSM record (view, new or edit) loads: the header
 * card, then two section cards on the same grid and over the same width the
 * page takes — so it settles into place.
 */
export async function FsmRecordLoading() {
  const t = await getTranslator();

  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label={t('table.loading')}>
      <div className={`${CARD} flex items-center gap-4 p-[22px]`}>
        <Skeleton className="size-12 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="mt-2.5 h-6 w-64 max-w-full" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
      {[0, 1].map((section) => (
        <div key={section} className={`${CARD} px-[22px] py-[18px]`}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="mt-5 grid gap-x-5 gap-y-[18px] md:grid-cols-4">
            {[0, 1, 2, 3].map((field) => (
              <div key={field} className="grid gap-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
