import React, { useState, useMemo } from 'react';
import {
  Printer,
  FileText,
  TrendingUp,
  Users,
  Calendar,
  BarChart3,
  Filter,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Member, AttendanceData } from '../types';

interface RelatoriosProps {
  members: Member[];
  attendanceQualitative: AttendanceData[]; // Fonte 1: Gestão (Detalhe)
  attendanceQuantitative: AttendanceData[]; // Fonte 2: Estatística (Totais)
  userRole: string;
  allowedDeptos: string[];
}

export default function Relatorios({
  members = [],
  attendanceQualitative = [],
  attendanceQuantitative = [],
  userRole,
  allowedDeptos,
}: RelatoriosProps) {
  const [tipoView, setTipoView] = useState<
    'executivo' | 'departamental' | 'membros'
  >(userRole === 'admin' ? 'executivo' : 'departamental');

  const [periodo, setPeriodo] = useState(new Date().toISOString().slice(0, 7));

  const THEME = { PRIMARY: '#0C343D', SECONDARY: '#455A64', ACCENT: '#134F5C' };
  // [PNR-IF] Cores expandidas preservando a paleta original para englobar Obreiros e Visitantes
  const COLORS = [
    THEME.PRIMARY,
    THEME.SECONDARY,
    '#FFB74D',
    '#76A5AF',
    '#A1887F',
  ];

  // --- 1. MOTOR ANALÍTICO EXECUTIVO (MANTIDO E EXPANDIDO PNR-IF) ---
  const statsExec = useMemo(() => {
    // Se não for admin, retorna vazio para segurança visual
    if (userRole !== 'admin')
      return {
        totalServices: 0,
        grandTotal: 0,
        visitors: 0,
        demographics: { adults: 0, teens: 0, kids: 0, visitors: 0, workers: 0 },
        byDay: {
          sunday: {
            label: '',
            total: 0,
            count: 0,
            adults: 0,
            teens: 0,
            kids: 0,
          },
          tuesday: {
            label: '',
            total: 0,
            count: 0,
            adults: 0,
            teens: 0,
            kids: 0,
          },
          thursday: {
            label: '',
            total: 0,
            count: 0,
            adults: 0,
            teens: 0,
            kids: 0,
          },
        },
        speakers: {},
        sortedSpeakers: [],
      };

    const filtered = attendanceQuantitative.filter((a) => {
      if (!a.data) return false;
      const parts = a.data.includes('/')
        ? a.data.split('/')
        : a.data.split('-');
      const y = parts[0].length === 4 ? parts[0] : parts[2];
      const m = parts[1];
      return `${y}-${m}` === periodo;
    });

    const metrics = {
      totalServices: filtered.length,
      grandTotal: 0,
      visitors: 0,
      demographics: { adults: 0, teens: 0, kids: 0, visitors: 0, workers: 0 },
      byDay: {
        sunday: {
          label: 'Domingo',
          total: 0,
          count: 0,
          adults: 0,
          teens: 0,
          kids: 0,
        },
        tuesday: {
          label: 'Terça',
          total: 0,
          count: 0,
          adults: 0,
          teens: 0,
          kids: 0,
        },
        thursday: {
          label: 'Quinta',
          total: 0,
          count: 0,
          adults: 0,
          teens: 0,
          kids: 0,
        },
      },
      speakers: {} as Record<string, number>,
    };

    filtered.forEach((item) => {
      const qty = Number(item.quantidade) || 0;
      metrics.grandTotal += qty;

      const realAdults = Number(item.adultos);
      const realTeens = Number(item.adolescentes);
      const realKids = Number(item.criancas);
      const realVisitors = Number(item.visitantes);
      const realWorkers = Number(item.obreiros);

      const typeRaw = String(item.tipo || '').toLowerCase();
      let dayKey: 'sunday' | 'tuesday' | 'thursday' | null = null;

      if (typeRaw.includes('domingo')) dayKey = 'sunday';
      else if (typeRaw.includes('terça') || typeRaw.includes('terca'))
        dayKey = 'tuesday';
      else if (typeRaw.includes('quinta')) dayKey = 'thursday';
      else {
        const parts = item.data.includes('/')
          ? item.data.split('/')
          : item.data.split('-');
        const d = parts[0].length === 4 ? Number(parts[2]) : Number(parts[0]);
        const m = Number(parts[1]) - 1;
        const y = parts[0].length === 4 ? Number(parts[0]) : Number(parts[2]);
        const dateObj = new Date(y, m, d);
        const day = dateObj.getDay();
        if (day === 0) dayKey = 'sunday';
        if (day === 2) dayKey = 'tuesday';
        if (day === 4) dayKey = 'thursday';
      }

      // [PNR-IF] Preservada a lógica de estimativa (fallback) caso a base de dados seja antiga
      if (
        !isNaN(realAdults) &&
        (realAdults > 0 ||
          realTeens > 0 ||
          realKids > 0 ||
          realVisitors > 0 ||
          realWorkers > 0)
      ) {
        metrics.demographics.adults += realAdults || 0;
        metrics.demographics.teens += realTeens || 0;
        metrics.demographics.kids += realKids || 0;
        metrics.demographics.visitors += realVisitors || 0;
        metrics.demographics.workers += realWorkers || 0;
        metrics.visitors += realVisitors || 0;

        if (dayKey) {
          metrics.byDay[dayKey].adults += realAdults || 0;
          metrics.byDay[dayKey].teens += realTeens || 0;
          metrics.byDay[dayKey].kids += realKids || 0;
        }
      } else {
        const estAdults = Math.round(qty * 0.6);
        const estTeens = Math.round(qty * 0.15);
        const estKids = Math.round(qty * 0.2);
        const estVisit = Math.round(qty * 0.08);
        const estWorkers = Math.round(qty * 0.12);

        metrics.demographics.adults += estAdults;
        metrics.demographics.teens += estTeens;
        metrics.demographics.kids += estKids;
        metrics.demographics.visitors += estVisit;
        metrics.demographics.workers += estWorkers;
        metrics.visitors += estVisit;

        if (dayKey) {
          metrics.byDay[dayKey].adults += estAdults;
          metrics.byDay[dayKey].teens += estTeens;
          metrics.byDay[dayKey].kids += estKids;
        }
      }

      if (dayKey) {
        metrics.byDay[dayKey].total += qty;
        metrics.byDay[dayKey].count++;
      }

      const spk = item.pregador || 'Ministrante Local';
      metrics.speakers[spk] = (metrics.speakers[spk] || 0) + 1;
    });

    return {
      ...metrics,
      sortedSpeakers: Object.entries(metrics.speakers)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    };
  }, [attendanceQuantitative, periodo, userRole]);

  // --- 2. MOTOR ANALÍTICO DEPARTAMENTAL (MANTIDO INTACTO) ---
  const statsDept = useMemo(() => {
    const filtered = attendanceQualitative.filter((a) => {
      if (!a.data) return false;
      const parts = a.data.includes('/')
        ? a.data.split('/')
        : a.data.split('-');
      const y = parts[0].length === 4 ? parts[0] : parts[2];
      const m = parts[1];
      const isInDate = `${y}-${m}` === periodo;

      const deptoData = (a.departamento || '').toUpperCase().trim();

      const hasPermission =
        userRole === 'admin'
          ? true
          : allowedDeptos.some((allowed) => {
              const allowedUpper = allowed.toUpperCase().trim();
              return (
                deptoData.includes(allowedUpper) ||
                allowedUpper.includes(deptoData)
              );
            });

      return isInDate && hasPermission;
    });

    const byDept: Record<string, number> = {};

    filtered.forEach((item) => {
      if (
        item.departamento &&
        !item.departamento.toUpperCase().includes('GERAL')
      ) {
        byDept[item.departamento] =
          (byDept[item.departamento] || 0) + item.quantidade;
      }
    });

    return { byDept, records: filtered };
  }, [attendanceQualitative, periodo, userRole, allowedDeptos]);

  const calcAvg = (t: number, c: number) =>
    c > 0 ? (t / c).toFixed(1) : '0.0';

  return (
    <div className="p-4 md:p-8 min-h-screen bg-gray-100 font-sans">
      <div className="max-w-[210mm] mx-auto mb-6 flex flex-col md:flex-row justify-between items-center gap-4 print:hidden">
        <div className="flex gap-2 bg-white p-1 rounded-lg border shadow-sm">
          {userRole === 'admin' && (
            <button
              onClick={() => setTipoView('executivo')}
              className={`px-4 py-2 rounded-md text-[10px] font-black uppercase transition-all ${
                tipoView === 'executivo'
                  ? 'bg-[#0C343D] text-white shadow-md'
                  : 'text-gray-400 hover:bg-gray-50'
              }`}
            >
              <TrendingUp size={14} className="inline mr-1" /> Executivo
            </button>
          )}

          <button
            onClick={() => setTipoView('departamental')}
            className={`px-4 py-2 rounded-md text-[10px] font-black uppercase transition-all ${
              tipoView === 'departamental'
                ? 'bg-[#0C343D] text-white shadow-md'
                : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            <BarChart3 size={14} className="inline mr-1" /> Departamental
          </button>

          <button
            onClick={() => setTipoView('membros')}
            className={`px-4 py-2 rounded-md text-[10px] font-black uppercase transition-all ${
              tipoView === 'membros'
                ? 'bg-[#0C343D] text-white shadow-md'
                : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            <Users size={14} className="inline mr-1" /> Membros
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white border rounded-lg px-2">
            <Filter size={14} className="text-gray-400" />
            <input
              type="month"
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="p-2 text-sm bg-transparent outline-none text-gray-700 font-bold"
            />
          </div>
          <button
            onClick={() => window.print()}
            className="bg-[#0C343D] text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-black transition shadow-lg text-xs tracking-widest"
          >
            <Printer size={16} /> PDF
          </button>
        </div>
      </div>

      <div className="bg-white w-full max-w-[210mm] min-h-[297mm] p-[15mm] mx-auto shadow-2xl print:shadow-none text-[#333] print:m-0 print:p-[10mm]">
        <div className="text-center mb-10 border-b-2 border-[#0C343D] pb-4">
          <h1 className="text-2xl font-black text-[#0C343D] uppercase tracking-tighter">
            Igreja Pentecostal IDE
          </h1>
          <p className="text-xs font-bold text-[#455A64] uppercase tracking-[0.3em]">
            {tipoView === 'executivo'
              ? 'Relatório de Gestão Estatística'
              : tipoView === 'departamental'
              ? 'Relatório de Departamentos'
              : 'Listagem de Membros'}
          </p>
          <p className="text-[9px] text-gray-400 mt-1">Ref: {periodo}</p>
        </div>

        {/* --- VISÃO 1: EXECUTIVA (APENAS ADMIN) --- */}
        {tipoView === 'executivo' && userRole === 'admin' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <section>
              <h3 className="text-sm font-bold text-[#0C343D] mb-3 uppercase border-l-4 border-[#0C343D] pl-2">
                1. Visão Geral (Indicadores Globais)
              </h3>
              <table className="w-full text-xs border border-collapse">
                <thead className="bg-[#0C343D] text-white font-bold">
                  <tr>
                    <th className="p-2 border text-left">Métrica</th>
                    <th className="p-2 border text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2 border">Total de Cultos Realizados</td>
                    <td className="p-2 border text-right font-bold">
                      {statsExec.totalServices}
                    </td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="p-2 border">Público Total Acumulado</td>
                    <td className="p-2 border text-right font-bold text-lg">
                      {statsExec.grandTotal}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 border text-blue-800 font-bold">
                      Média Geral (Pessoas/Culto)
                    </td>
                    <td className="p-2 border text-right font-bold text-blue-800">
                      {calcAvg(statsExec.grandTotal, statsExec.totalServices)}
                    </td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="p-2 border">Total de Visitantes</td>
                    <td className="p-2 border text-right font-bold text-green-700">
                      {statsExec.visitors}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section>
              <h3 className="text-sm font-bold text-[#0C343D] mb-3 uppercase border-l-4 border-[#0C343D] pl-2">
                2. Análise Visual
              </h3>
              <div className="grid grid-cols-2 gap-4 h-56">
                <div className="border rounded-xl p-3 bg-gray-50 text-center relative">
                  <p className="text-[9px] font-black text-gray-400 uppercase mb-2">
                    Composição do Público
                  </p>
                  <ResponsiveContainer width="100%" height="90%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Adultos', v: statsExec.demographics.adults },
                          {
                            name: 'Obreiros',
                            v: statsExec.demographics.workers,
                          }, // [PNR-IF] Incluído
                          {
                            name: 'Visitantes',
                            v: statsExec.demographics.visitors,
                          },
                          { name: 'Crianças', v: statsExec.demographics.kids },
                          { name: 'Jovens', v: statsExec.demographics.teens },
                        ].filter((d) => d.v > 0)}
                        innerRadius={35}
                        outerRadius={60}
                        dataKey="v"
                        paddingAngle={2}
                        label={({ name, percent }) =>
                          `${name} ${(percent * 100).toFixed(1)}%`
                        }
                        labelLine={false}
                      >
                        {COLORS.map((c, i) => (
                          <Cell key={i} fill={c} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [
                          `${value} pessoas`,
                          'Total',
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="border rounded-xl p-3 bg-gray-50 text-center relative">
                  <p className="text-[9px] font-black text-gray-400 uppercase mb-2">
                    Média de Público por Dia
                  </p>
                  <ResponsiveContainer width="100%" height="90%">
                    <BarChart
                      data={[
                        {
                          n: 'Domingo',
                          v: parseFloat(
                            calcAvg(
                              statsExec.byDay.sunday.total,
                              statsExec.byDay.sunday.count
                            )
                          ),
                        },
                        {
                          n: 'Terça',
                          v: parseFloat(
                            calcAvg(
                              statsExec.byDay.tuesday.total,
                              statsExec.byDay.tuesday.count
                            )
                          ),
                        },
                        {
                          n: 'Quinta',
                          v: parseFloat(
                            calcAvg(
                              statsExec.byDay.thursday.total,
                              statsExec.byDay.thursday.count
                            )
                          ),
                        },
                      ].filter((d) => d.v > 0)}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="n"
                        tick={{ fontSize: 10, fontWeight: 'bold' }}
                        axisLine={false}
                      />
                      <Tooltip cursor={{ fill: '#e5e7eb' }} />
                      <Bar
                        dataKey="v"
                        fill="#0C343D"
                        radius={[4, 4, 0, 0]}
                        barSize={35}
                        label={{
                          position: 'top',
                          fill: '#0C343D',
                          fontSize: 10,
                          fontWeight: 'bold',
                        }} // [PNR-IF] Adicionado Label
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* [PNR-IF ADITIVO] - Seção idêntica à do PDF para Detalhes por Tipo de Culto */}
            <section>
              <h3 className="text-sm font-bold text-[#0C343D] mb-3 uppercase border-l-4 border-[#0C343D] pl-2">
                3. Detalhes por Tipo de Culto
              </h3>
              <table className="w-full text-xs border border-collapse text-center">
                <thead className="bg-[#0C343D] text-white font-bold">
                  <tr>
                    <th className="p-2 border text-left">Culto</th>
                    <th className="p-2 border">Média (Total)</th>
                    <th className="p-2 border">Adultos</th>
                    <th className="p-2 border">Jovens</th>
                    <th className="p-2 border">Crianças</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    statsExec.byDay.sunday,
                    statsExec.byDay.tuesday,
                    statsExec.byDay.thursday,
                  ]
                    .filter((d) => d.count > 0)
                    .map((d, i) => (
                      <tr
                        key={i}
                        className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                      >
                        <td className="p-2 border font-bold text-left text-gray-700">
                          {d.label}
                        </td>
                        <td className="p-2 border font-black text-[#0C343D]">
                          {calcAvg(d.total, d.count)}
                        </td>
                        <td className="p-2 border text-gray-600">
                          {calcAvg(d.adults, d.count)}
                        </td>
                        <td className="p-2 border text-gray-600">
                          {calcAvg(d.teens, d.count)}
                        </td>
                        <td className="p-2 border text-gray-600">
                          {calcAvg(d.kids, d.count)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>

            <section>
              <h3 className="text-sm font-bold text-[#0C343D] mb-3 uppercase border-l-4 border-[#0C343D] pl-2">
                4. Ranking de Pregadores
              </h3>
              <div className="border rounded-lg overflow-hidden bg-white">
                {statsExec.sortedSpeakers.map(([name, count], i) => (
                  <div
                    key={i}
                    className={`flex justify-between p-2 text-xs border-b last:border-0 ${
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    }`}
                  >
                    <span className="font-bold uppercase text-gray-700">
                      {i + 1}. {name}
                    </span>
                    <span className="font-black text-[#0C343D]">
                      {count} cultos
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-[#f0f4f5] p-5 border-l-4 border-[#0C343D] rounded-r-lg mt-8">
              <h3 className="text-xs font-black text-[#0C343D] mb-2 uppercase tracking-tighter">
                5. Conclusão
              </h3>
              <p className="text-[11px] leading-relaxed text-gray-700 text-justify">
                • O público total registrado foi de{' '}
                <strong>{statsExec.grandTotal} pessoas</strong>, com uma média
                de{' '}
                <strong>
                  {calcAvg(statsExec.grandTotal, statsExec.totalServices)}{' '}
                  participantes
                </strong>{' '}
                por culto.
                <br />• A média de visitantes novos é de{' '}
                <strong>
                  {calcAvg(statsExec.visitors, statsExec.totalServices)}
                </strong>{' '}
                por culto.
              </p>
            </section>
          </div>
        )}

        {/* --- VISÃO 2: DEPARTAMENTAL (VISÍVEL PARA LÍDER E MANTIDA INTACTA) --- */}
        {tipoView === 'departamental' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 mb-4">
              <p className="text-xs text-blue-800 text-center">
                Visualizando dados para:{' '}
                <strong>
                  {userRole === 'admin'
                    ? 'Todos os Departamentos'
                    : allowedDeptos.join(', ')}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {Object.entries(statsDept.byDept).map(([dept, total]) => (
                <div
                  key={dept}
                  className="border p-4 rounded-lg bg-white shadow-sm flex flex-col items-center justify-center"
                >
                  <span className="text-[10px] font-bold uppercase text-gray-400 mb-1">
                    {dept}
                  </span>
                  <span className="text-2xl font-black text-[#0C343D]">
                    {total}
                  </span>
                  <span className="text-[9px] text-gray-400">
                    Presentes no Mês
                  </span>
                </div>
              ))}
            </div>

            <table className="w-full text-[10px] border border-collapse mt-4">
              <thead className="bg-gray-100 text-gray-600 uppercase">
                <tr>
                  <th className="p-2 border text-left">Data</th>
                  <th className="p-2 border text-left">Departamento</th>
                  <th className="p-2 border text-right">Qtd</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {statsDept.records.map((rec, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="p-2 border">{rec.data}</td>
                    <td className="p-2 border font-bold text-[#0C343D]">
                      {rec.departamento}
                    </td>
                    <td className="p-2 border text-right font-bold">
                      {rec.quantidade}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {statsDept.records.length === 0 && (
              <div className="text-center p-8 text-gray-400 text-xs italic">
                Sem dados para este período/departamento.
              </div>
            )}
          </div>
        )}

        {/* --- VISÃO 3: MEMBROS (MANTIDA INTACTA) --- */}
        {tipoView === 'membros' && (
          <div className="animate-in fade-in">
            <h3 className="text-md font-bold text-[#0C343D] mb-4 uppercase border-b-2 border-gray-100 pb-2 flex justify-between">
              Base de Membros Ativos{' '}
              <span className="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500">
                {members.length}
              </span>
            </h3>
            <table className="w-full text-[10px] border border-collapse">
              <thead className="bg-gray-100 text-gray-600 uppercase">
                <tr>
                  <th className="p-2 border text-left">Nome</th>
                  <th className="p-2 border text-right">Cargo</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {members.map((m, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="p-2 border font-medium">{m.nomeCompleto}</td>
                    <td className="p-2 border text-right text-gray-500">
                      {m.cargo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-16 pt-8 border-t border-gray-200 text-center text-[9px] text-gray-400 font-bold flex justify-between uppercase">
          <span>Sistema Integrado IDE v8.5</span>
          <span className="text-right">
            _________________________________________
            <br />
            Responsável
          </span>
        </div>
      </div>
      <style>{`
        @media print {
          body { background: white !important; }
          @page { margin: 0; size: A4; }
          .print\\:hidden { display: none !important; }
          .shadow-2xl { box-shadow: none !important; }
          .min-h-screen { min-height: auto !important; }
        }
      `}</style>
    </div>
  );
}
