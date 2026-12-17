'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { safeMutate } from '@/features/shared/client-mutation';
import type { PaymentRow } from './calculations';
import { dateLabel } from '@/utils/dates';

export function BoletaReceipt({
  row,
  week,
  demo,
  notify,
}: {
  row: PaymentRow;
  week: string;
  demo: boolean;
  notify: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const received = Boolean(row.entry?.boleta_received_at);
  if (!row.entry || row.worker.employment_type !== 'boleta')
    return (
      <small className="muted">
        Guarda la preparación para habilitar el seguimiento de recepción.
      </small>
    );
  return (
    <div className="stack">
      {row.entry.boleta_received_at && (
        <p className="muted">
          Recibida el{' '}
          {dateLabel(row.entry.boleta_received_at, {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
          })}
        </p>
      )}
      {!confirming ? (
        <button
          className="btn"
          onClick={() => {
            setConfirming(true);
            setError('');
          }}
        >
          {received ? 'Volver a pendientes' : 'Marcar boleta recibida'}
        </button>
      ) : (
        <>
          <p>
            {received
              ? `La boleta de ${row.worker.full_name} volverá a la lista de pendientes de esta semana.`
              : `Confirmo que recibí la boleta de ${row.worker.full_name} para esta semana. Se ocultará de Pendientes y quedará en Recibidas.`}
          </p>
          <div className="row wrap">
            <button className="btn" disabled={busy} onClick={() => setConfirming(false)}>
              Volver
            </button>
            <button
              className="btn primary"
              disabled={busy}
              onClick={async () => {
                if (demo) {
                  notify('Demostración de solo lectura.');
                  return;
                }
                setBusy(true);
                const result = await safeMutate('boleta-received', {
                  worker_id: row.worker.id,
                  week_start: week,
                  received: !received,
                  version: row.entry!.version,
                });
                setBusy(false);
                notify(result.message);
                if (result.ok) {
                  setConfirming(false);
                  router.refresh();
                } else setError(result.message);
              }}
            >
              {busy
                ? 'Guardando…'
                : received
                  ? 'Confirmar vuelta a pendientes'
                  : 'Confirmar recepción'}
            </button>
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
