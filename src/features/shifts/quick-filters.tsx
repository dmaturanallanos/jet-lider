import Link from 'next/link';
import type { ViewProps } from '@/features/shared/view-props';

export function QuickShiftFilters({ data, params, link }: ViewProps) {
  return (
    <div className="quickfilters">
      <nav className="row wrap" aria-label="Filtro rápido por tipo">
        <span className="muted">Tipo de turno</span>
        {[{ id: '', name: 'Todos los tipos' }, ...data.shiftTypes].map((type) => {
          const selected = (params.type ?? '') === type.id;
          return (
            <Link
              key={type.id}
              className={`filterchip ${selected ? 'selected' : ''}`}
              aria-current={selected ? 'true' : undefined}
              href={link('turnos', { type: type.id, detail: '', page: '' })}
              scroll={false}
            >
              {type.name}
            </Link>
          );
        })}
      </nav>
      <nav className="row wrap" aria-label="Filtro rápido por días">
        <span className="muted">Días</span>
        {[
          ['', 'Todos los días'],
          ['weekdays', 'Lunes a viernes'],
          ['weekend', 'Fin de semana'],
        ].map(([value, label]) => {
          const selected =
            (params.days === 'weekend' || params.days === 'weekdays' ? params.days : '') === value;
          return (
            <Link
              key={value}
              className={`filterchip ${selected ? 'selected' : ''}`}
              aria-current={selected ? 'true' : undefined}
              href={link('turnos', { days: value, detail: '', page: '' })}
              scroll={false}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
