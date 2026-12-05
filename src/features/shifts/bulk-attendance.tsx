'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/primitives';
import type { ViewProps } from '@/features/shared/view-props';
import { safeMutate } from '@/features/shared/client-mutation';
import { clock, dateLabel, localInput, today } from '@/utils/dates';
import { attendanceLabels } from './attendance';

type Selection = {
  shift_id: string;
  shift_version: number;
  attendance_version: number;
  label: string;
  absent: boolean;
};

export function BulkAttendance(props: ViewProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>
        Marcar asistencia múltiple
      </button>
      {open && <BulkAttendanceDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function BulkAttendanceDialog({
  data,
  date,
  demo,
  notify,
  onClose,
}: ViewProps & { onClose: () => void }) {
  const router = useRouter();
  const [day, setDay] = useState(date);
  const [selected, setSelected] = useState<Selection[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const rows = data.shifts
    .filter(
      (s) =>
        s.worker_id &&
        s.status !== 'cancelled' &&
        localInput(s.starts_at).slice(0, 10) === day &&
        day <= today(),
    )
    .map((s) => {
      const record = data.attendance?.find((a) => a.shift_id === s.id);
      const name = data.workers.find((w) => w.id === s.worker_id)?.full_name ?? 'Trabajador';
      return {
        shift_id: s.id,
        shift_version: s.version,
        attendance_version: record?.version ?? 0,
        label: `${name} · ${clock(s.starts_at)}–${clock(s.ends_at)}`,
        absent: record?.status === 'absent',
        present: record?.status === 'present',
      };
    });
  const available = rows.filter((r) => !r.present);
  return (
    <Modal
      title="Asistencia múltiple"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="dialogbody">
        <p>
          Selecciona turnos del calendario filtrado que comienzan en este día. Solo se incluyen
          turnos asignados, no cancelados y de hoy o anteriores.
        </p>
        {!review ? (
          <>
            <label>
              Día de asistencia
              <input
                type="date"
                value={day}
                max={today()}
                onChange={(e) => {
                  setDay(e.target.value);
                  setSelected([]);
                  setMessage('');
                }}
              />
            </label>
            <p className="muted">
              Si no aparece un turno, cierra esta ventana y cambia la fecha o los filtros del
              calendario. Cada turno se marca por separado, incluidos los nocturnos por su fecha de
              inicio en Chile.
            </p>
            <div className="row wrap">
              <button
                className="btn"
                disabled={!available.length}
                onClick={() => setSelected(available.slice(0, 200))}
              >
                Seleccionar todos los pendientes
              </button>
              <button className="btn" disabled={!selected.length} onClick={() => setSelected([])}>
                Quitar selección
              </button>
            </div>
            {available.length > 200 && (
              <p>Máximo 200 turnos por operación. Seleccionar todos toma los primeros 200.</p>
            )}
            {!rows.length && (
              <p role="status">
                No hay turnos disponibles para este día en el calendario filtrado.
              </p>
            )}
            {rows.map((row) => (
              <label className="checklabel" key={row.shift_id}>
                <input
                  type="checkbox"
                  disabled={
                    row.present ||
                    (selected.length >= 200 && !selected.some((s) => s.shift_id === row.shift_id))
                  }
                  checked={row.present || selected.some((s) => s.shift_id === row.shift_id)}
                  onChange={(e) =>
                    setSelected((current) =>
                      e.target.checked
                        ? [...current, row]
                        : current.filter((s) => s.shift_id !== row.shift_id),
                    )
                  }
                />
                <span>
                  {row.label}
                  <br />
                  <small>
                    {attendanceLabels[row.present ? 'present' : row.absent ? 'absent' : 'pending']}
                    {row.present && ' · ya registrado'}
                  </small>
                </span>
              </label>
            ))}
            <p>{selected.length} turnos seleccionados</p>
            <button
              className="btn primary"
              disabled={!selected.length}
              onClick={() => {
                setReview(true);
                setMessage('');
              }}
            >
              Revisar selección
            </button>
          </>
        ) : (
          <>
            <p>
              Se marcará <strong>Asistió</strong> en {selected.length} turnos del {dateLabel(day)}:
            </p>
            <ul>
              {selected.map((row) => (
                <li key={row.shift_id}>{row.label}</li>
              ))}
            </ul>
            {selected.some((row) => row.absent) && (
              <p className="notice">
                La selección contiene registros «No asistió». Se corregirán a «Asistió» y el cambio
                quedará en el historial.
              </p>
            )}
            <p>
              Se conservarán las notas existentes. Se guardará toda la selección junta; si algún
              turno o asistencia cambió, no se guardará ninguna marca. Esto no registra horas reales
              de entrada o salida.
            </p>
            <div className="row wrap">
              <button className="btn" disabled={busy} onClick={() => setReview(false)}>
                Volver a seleccionar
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
                  const result = await safeMutate(
                    'attendance-bulk',
                    selected.map(({ shift_id, shift_version, attendance_version }) => ({
                      shift_id,
                      shift_version,
                      attendance_version,
                    })),
                  );
                  setBusy(false);
                  notify(result.message);
                  setMessage(result.message);
                  if (result.ok) {
                    router.refresh();
                    onClose();
                  }
                }}
              >
                {busy ? 'Guardando…' : 'Confirmar que asistieron'}
              </button>
            </div>
          </>
        )}
        {message && <p role="alert">{message}</p>}
      </div>
    </Modal>
  );
}
