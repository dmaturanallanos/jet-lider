'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Modal } from '@/components/ui/primitives';
import type { ViewProps } from '@/features/shared/view-props';
import { safeMutate } from '@/features/shared/client-mutation';
import { addDays, clock, dateLabel, localInput, monday, today } from '@/utils/dates';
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
  params,
  demo,
  notify,
  onClose,
}: ViewProps & { onClose: () => void }) {
  const router = useRouter();
  const start = monday(params.mode === 'month' ? date.slice(0, 7) + '-01' : date);
  const end = addDays(start, params.mode === 'month' ? 41 : 6);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('pending');
  const [selected, setSelected] = useState<Selection[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const rows = data.shifts
    .filter(
      (s) =>
        s.worker_id &&
        s.status !== 'cancelled' &&
        localInput(s.starts_at).slice(0, 10) >= start &&
        localInput(s.starts_at).slice(0, 10) <= end &&
        localInput(s.starts_at).slice(0, 10) <= today(),
    )
    .map((s) => {
      const record = data.attendance?.find((a) => a.shift_id === s.id);
      const name = data.workers.find((w) => w.id === s.worker_id)?.full_name ?? 'Trabajador';
      const day = localInput(s.starts_at).slice(0, 10);
      return {
        shift_id: s.id,
        shift_version: s.version,
        attendance_version: record?.version ?? 0,
        label: `${name} · ${dateLabel(day, { weekday: 'short', day: 'numeric', month: 'short' })} · ${clock(s.starts_at)}–${clock(s.ends_at)}`,
        name,
        worker_id: s.worker_id!,
        day,
        absent: record?.status === 'absent',
        present: record?.status === 'present',
      };
    })
    .filter(
      (row) =>
        row.day >= from &&
        row.day <= to &&
        row.name.toLocaleLowerCase('es-CL').includes(search.toLocaleLowerCase('es-CL')) &&
        (status === 'all' || (status === 'pending' ? !row.present && !row.absent : row.absent)),
    )
    .sort((a, b) => a.day.localeCompare(b.day) || a.label.localeCompare(b.label, 'es-CL'));
  const available = rows.filter((r) => !r.present);
  const workers = [...new Set(rows.map((row) => row.worker_id))];
  const hiddenSelected = selected.filter(
    (s) => !rows.some((r) => r.shift_id === s.shift_id),
  ).length;
  function selectRows(items: Selection[]) {
    setSelected((current) =>
      [...new Map([...current, ...items].map((row) => [row.shift_id, row])).values()].slice(0, 200),
    );
  }
  return (
    <Modal
      title="Asistencia múltiple"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="dialogbody">
        <p>
          Selecciona turnos de distintas fechas, por persona o todos juntos. Solo se incluyen turnos
          asignados, no cancelados y de hoy o anteriores.
        </p>
        {!review ? (
          <>
            <strong>
              {params.mode === 'month' ? 'Período del calendario' : 'Semana del calendario'}:{' '}
              {dateLabel(start)} – {dateLabel(end)}
            </strong>
            <label>
              Buscar en la selección
              <input
                type="search"
                placeholder="Nombre del trabajador"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <details>
              <summary className="link">Filtrar por fecha o estado</summary>
              <div className="formgrid" style={{ marginTop: 12 }}>
                <label>
                  Desde
                  <input
                    type="date"
                    min={start}
                    max={end}
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </label>
                <label>
                  Hasta
                  <input
                    type="date"
                    min={start}
                    max={end}
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </label>
                <label className="full">
                  Estado de asistencia
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="pending">Sin registrar</option>
                    <option value="absent">No asistió (corregir)</option>
                    <option value="all">Todos los estados</option>
                  </select>
                </label>
              </div>
            </details>
            {from > to && <p role="alert">La fecha Desde no puede ser posterior a Hasta.</p>}
            <div className="bulk-selectionbar">
              <strong aria-live="polite">{selected.length} turnos seleccionados</strong>
              <div className="row wrap">
                <button
                  className="btn"
                  disabled={!available.length}
                  onClick={() => selectRows(available)}
                >
                  Seleccionar todos los visibles
                </button>
                <button className="btn" disabled={!selected.length} onClick={() => setSelected([])}>
                  Quitar selección
                </button>
              </div>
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
            </div>
            {hiddenSelected > 0 && (
              <p>
                {hiddenSelected} seleccionados están fuera del filtro actual; también se incluirán
                en la revisión.
              </p>
            )}
            {available.length > 200 && (
              <p>Máximo 200 turnos por operación. Se agregarán hasta completar ese límite.</p>
            )}
            {!rows.length && (
              <p role="status">
                No hay turnos que coincidan. Cambia los filtros o el período del calendario.
              </p>
            )}
            {workers.map((workerId) => {
              const group = rows.filter((row) => row.worker_id === workerId);
              const pending = group.filter((row) => !row.present);
              const allSelected =
                pending.length > 0 &&
                pending.every((row) => selected.some((s) => s.shift_id === row.shift_id));
              return (
                <section className="stack" key={workerId} aria-label={`Turnos de ${group[0].name}`}>
                  <div className="row spread wrap">
                    <h3>{group[0].name}</h3>
                    <button
                      className="btn"
                      disabled={!pending.length || (!allSelected && selected.length >= 200)}
                      onClick={() =>
                        allSelected
                          ? setSelected((current) =>
                              current.filter(
                                (s) => !pending.some((row) => row.shift_id === s.shift_id),
                              ),
                            )
                          : selectRows(pending)
                      }
                    >
                      {allSelected ? 'Quitar turnos' : `Seleccionar ${pending.length} turnos`}
                    </button>
                  </div>
                  {group.map((row) => (
                    <label className="checklabel" key={row.shift_id}>
                      <input
                        type="checkbox"
                        disabled={
                          row.present ||
                          (selected.length >= 200 &&
                            !selected.some((s) => s.shift_id === row.shift_id))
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
                          {
                            attendanceLabels[
                              row.present ? 'present' : row.absent ? 'absent' : 'pending'
                            ]
                          }
                          {row.present && ' · ya registrado'}
                        </small>
                      </span>
                    </label>
                  ))}
                </section>
              );
            })}
            <small className="muted">
              Se respetan los filtros del calendario. Para cargar otro período, cambia de semana o
              mes antes de abrir la selección. Los nocturnos corresponden al día de inicio en Chile.
            </small>
          </>
        ) : (
          <>
            <p>
              Se marcará <strong>Asistió</strong> en {selected.length} turnos de las siguientes
              fechas:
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
