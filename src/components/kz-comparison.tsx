import { useLanguage } from '@/lib/language';
import { explainKz, type KzResult } from '@/lib/scoring-kz';

export function KzComparison({ result, detail = false }: { result: KzResult; detail?: boolean }) {
  const { t, lang } = useLanguage();
  return <div className="mt-3 space-y-2 text-xs text-muted-foreground" data-testid="kz-comparison">
    {result.grantClassification && <p className="font-medium">{t('kz.grantLabel', { classification: t(result.grantClassification === 'Safety' ? 'university.safety' : result.grantClassification === 'Match' ? 'university.match' : 'university.reach') })}</p>}
    {result.basis === 'paid' && !detail && <p>{t('kz.missingPaid')}</p>}
    {(detail || result.basis === 'nu') && <p>{explainKz(result, lang)}</p>}
    {result.grant && <>
      {!detail && <p>{t('kz.range', { min: result.grant.min, max: result.grant.max })}</p>}
      <a className="inline-block text-primary underline" href={result.grant.source} target="_blank" rel="noreferrer">{t('kz.source')}</a>
      <p>{t('kz.notice')}</p>
    </>}
  </div>;
}
