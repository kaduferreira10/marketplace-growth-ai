import { isFeeProfileStale, FEE_PROFILE_STALE_DAYS } from '@mgai/shared';
import { formatDate, today } from '../../lib/dates';

/** Origem da taxa, sempre visível (RN-08.3), com aviso para reconferir (RN-08.4). */
export function FeeSourceNote({
  verifiedAt,
  sourceDescription,
  sourceUrl,
}: {
  verifiedAt: string;
  sourceDescription: string;
  sourceUrl: string | null;
}) {
  const stale = isFeeProfileStale(verifiedAt, today());
  return (
    <div className="space-y-1 text-xs text-text-muted">
      <p>
        Taxa informada por você — verificada em {formatDate(verifiedAt)}. Fonte:{' '}
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium break-words text-brand-600 underline underline-offset-2"
          >
            {sourceDescription}
          </a>
        ) : (
          <span className="break-words">{sourceDescription}</span>
        )}
        .
      </p>
      {stale && (
        <p className="font-medium text-danger">
          Verificada há mais de {FEE_PROFILE_STALE_DAYS} dias: confira se a taxa ainda vale.
        </p>
      )}
    </div>
  );
}
