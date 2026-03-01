import { useState } from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Card = ({ children, className }: any) => (
  <div
    className={cn(
      'bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden',
      className
    )}
  >
    {children}
  </div>
);

export const Button = ({ className, variant = 'primary', ...props }: any) => {
  const styles = {
    primary: 'bg-brasil-verde text-white hover:bg-green-700',
    secondary: 'bg-brasil-azul text-white hover:bg-blue-900',
    outline: 'border-2 border-brasil-azul text-brasil-azul hover:bg-blue-50',
    ghost: 'text-gray-600 hover:bg-gray-100',
    danger: 'bg-red-100 text-red-600 hover:bg-red-200',
  };
  // @ts-ignore
  const style = styles[variant] || styles.primary;
  return (
    <button
      className={cn(
        'px-4 py-2 rounded-lg font-bold transition-all active:scale-95 flex items-center justify-center gap-2',
        style,
        className
      )}
      {...props}
    />
  );
};

export const Input = ({ label, ...props }: any) => (
  <div className="space-y-1">
    {label && (
      <label className="text-sm font-semibold text-gray-700">{label}</label>
    )}
    <input
      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-brasil-azul outline-none"
      {...props}
    />
  </div>
);

export const Select = ({ label, options, value, onChange }: any) => (
  <div className="space-y-1">
    {label && (
      <label className="text-sm font-semibold text-gray-700">{label}</label>
    )}
    <select
      value={value}
      onChange={onChange}
      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-brasil-azul outline-none bg-white"
    >
      {options.map((opt: string) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

export const Checkbox = ({ label, checked, onChange }: any) => (
  <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded border border-transparent hover:border-gray-200 transition-all">
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="w-5 h-5 accent-brasil-azul rounded cursor-pointer"
    />
    <span className="text-sm text-gray-700">{label}</span>
  </label>
);

export const MiniCalendar = ({
  day,
  month,
}: {
  day: number;
  month: string;
}) => (
  <div className="flex flex-col items-center bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm w-12 flex-shrink-0">
    <div className="bg-red-600 text-white text-[9px] uppercase font-black w-full text-center py-0.5 tracking-wider">
      {month}
    </div>
    <div className="text-xl font-black text-gray-800 py-1 leading-none">
      {day}
    </div>
  </div>
);

export const TabsList = ({ children }: any) => (
  <div className="flex space-x-1 rounded-xl bg-gray-100 p-1 mb-6 w-fit overflow-x-auto">
    {children}
  </div>
);

export const TabTrigger = ({ active, onClick, children, icon: Icon }: any) => (
  <button
    onClick={onClick}
    className={cn(
      'flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-all duration-200 whitespace-nowrap',
      active
        ? 'bg-white text-brasil-azul shadow-sm ring-1 ring-black/5'
        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
    )}
  >
    {Icon && <Icon size={16} />}
    {children}
  </button>
);

// --- [PNR-IF] COMPONENTE 1: SINALIZADOR DE FREQUÊNCIA ---
export const AttendanceBadge = ({
  presentes,
  total,
}: {
  presentes: number;
  total: number;
}) => {
  const safeTotal = total > 0 ? total : 1;
  const percentage = Math.round((presentes / safeTotal) * 100);

  let badgeStyle = '';
  let label = '';
  let dotColor = '';

  if (total === 0) {
    badgeStyle = 'bg-gray-100 text-gray-500 border-gray-200';
    label = 'S/ DADOS';
  } else if (percentage >= 75) {
    badgeStyle =
      'bg-green-50 text-green-700 border-green-200 ring-1 ring-green-100';
    label = 'ASSÍDUO';
    dotColor = 'bg-green-500';
  } else if (percentage >= 50) {
    badgeStyle =
      'bg-yellow-50 text-yellow-700 border-yellow-200 ring-1 ring-yellow-100';
    label = 'ATENÇÃO';
    dotColor = 'bg-yellow-500';
  } else {
    badgeStyle = 'bg-red-50 text-red-700 border-red-200 ring-1 ring-red-100';
    label = 'AUSENTE';
    dotColor = 'bg-red-500';
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-2.5 py-1 rounded-md border text-[10px] uppercase font-bold tracking-wider shadow-sm w-fit transition-all',
        badgeStyle
      )}
    >
      {total > 0 && (
        <span className="relative flex h-2 w-2">
          {percentage >= 75 && (
            <span
              className={cn(
                'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                dotColor
              )}
            ></span>
          )}
          <span
            className={cn(
              'relative inline-flex rounded-full h-2 w-2',
              dotColor
            )}
          ></span>
        </span>
      )}
      <span>{total > 0 ? `${presentes}/${total} • ${label}` : label}</span>
    </div>
  );
};

// --- [PNR-IF] COMPONENTE 2: LISTA DETALHADA COM BOTÃO ---
export function AttendanceList({
  historico,
}: {
  historico?: { data: string; status: boolean }[];
}) {
  const [expandido, setExpandido] = useState(false);

  if (!historico || historico.length === 0) return null;

  const itensParaMostrar = expandido ? historico : historico.slice(-3);

  return (
    <div className="mt-3 pt-2 border-t border-gray-100 w-full animate-in fade-in">
      <button
        onClick={() => setExpandido(!expandido)}
        className="text-[10px] uppercase font-bold text-blue-600 hover:text-blue-800 mb-2 flex items-center gap-1 transition-colors w-full justify-between focus:outline-none"
      >
        <span>
          {expandido ? 'Ocultar Detalhes' : 'Ver Frequência Detalhada'}
        </span>
        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
          {historico.length} Cultos
        </span>
      </button>

      <div
        className={`grid gap-1 transition-all duration-300 ${
          expandido ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-3'
        }`}
      >
        {itensParaMostrar.map((item, idx) => (
          <div
            key={idx}
            className={`flex flex-col items-center justify-center p-1.5 rounded border ${
              item.status
                ? 'bg-green-50 border-green-200'
                : 'bg-red-50 border-red-200 opacity-70'
            }`}
          >
            <span className="text-[9px] font-bold text-gray-500 mb-1">
              {item.data}
            </span>
            {item.status ? (
              <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shadow-sm text-white text-[10px]">
                ✓
              </div>
            ) : (
              <div className="w-5 h-5 rounded-full bg-white border-2 border-red-200 flex items-center justify-center text-red-400 text-[10px] font-bold">
                ✕
              </div>
            )}
          </div>
        ))}

        {!expandido && historico.length > 3 && (
          <div className="flex items-center justify-center text-[10px] text-gray-400 font-medium bg-gray-50 rounded border border-dashed border-gray-200 p-1">
            +{historico.length - 3}
          </div>
        )}
      </div>
    </div>
  );
}
