import { useState, useEffect, useMemo } from 'react';
import { API_URL, type Member, type SystemUser } from '../types';
import {
  Card,
  AttendanceBadge,
  AttendanceList,
} from '../components/UiElements';
import {
  CalendarRange,
  Search,
  RefreshCcw,
  ShieldAlert,
  BarChart3,
  List,
  Users,
  Activity,
  Award,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

interface FrequenciaProps {
  user: SystemUser | null;
}

export default function Frequencia({ user }: FrequenciaProps) {
  // [PNR-IF] CAMADA ADITIVA: Controle de View
  const [view, setView] = useState<'list' | 'dashboard'>('list');

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // 1. Time Machine: Busca sempre que o mês mudar (MANTIDO INTACTO)
  useEffect(() => {
    fetchData(selectedMonth);
  }, [selectedMonth]);

  const fetchData = async (monthIndex: number) => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}?action=getMembers&month=${monthIndex}`
      );
      const data = await response.json();
      if (Array.isArray(data)) {
        setMembers(data);
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  // 2. Filtro de Segurança (Líder só vê seu Depto) + Busca por Nome (MANTIDO INTACTO)
  const filteredMembers = members.filter((m) => {
    const matchesSearch = m.nomeCompleto
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    let hasPermission = false;
    if (user?.role === 'admin') {
      hasPermission = true;
    } else if (user?.allowedDeptos && m.departamentos) {
      hasPermission = m.departamentos.some(
        (dept) =>
          user.allowedDeptos.includes(dept) ||
          user.allowedDeptos.includes('TODOS')
      );
    }

    return matchesSearch && hasPermission;
  });

  // [PNR-IF] MOTOR ANALÍTICO DO DASHBOARD DE FREQUÊNCIA
  const dashboardData = useMemo(() => {
    if (filteredMembers.length === 0) return null;

    let totalPresentes = 0;
    let totalPossiveis = 0;
    let assiduos = 0;
    let regulares = 0;
    let faltosos = 0;
    let perfeitos = 0; // 100% de presença

    const ranking: {
      nome: string;
      perc: number;
      p: number;
      t: number;
      depto: string;
    }[] = [];

    filteredMembers.forEach((m) => {
      const p = m.frequencia?.presentes || 0;
      const t = m.frequencia?.total || 0;

      totalPresentes += p;
      totalPossiveis += t;

      if (t > 0) {
        const perc = (p / t) * 100;
        if (perc === 100) perfeitos++;

        if (perc >= 75) assiduos++;
        else if (perc >= 50) regulares++;
        else faltosos++;

        ranking.push({
          nome: m.nomeCompleto,
          perc: Math.round(perc),
          p,
          t,
          depto: m.departamentos[0] || 'Geral',
        });
      }
    });

    ranking.sort(
      (a, b) => b.perc - a.perc || b.p - a.p || a.nome.localeCompare(b.nome)
    );

    const pieData = [
      { name: 'Assíduos (≥75%)', value: assiduos, color: '#22c55e' }, // Verde
      { name: 'Regulares (50-74%)', value: regulares, color: '#eab308' }, // Amarelo
      { name: 'Baixa Freq. (<50%)', value: faltosos, color: '#ef4444' }, // Vermelho
    ].filter((d) => d.value > 0);

    const mediaGeral =
      totalPossiveis > 0
        ? Math.round((totalPresentes / totalPossiveis) * 100)
        : 0;

    return {
      totalMembers: filteredMembers.length,
      mediaGeral,
      perfeitos,
      pieData,
      ranking: ranking.slice(0, 10), // Top 10
    };
  }, [filteredMembers]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CalendarRange className="text-blue-600" />
            Controle de Frequência
          </h1>
          <p className="text-sm text-gray-500">
            {user?.role === 'admin'
              ? 'Visão Geral Administrativa'
              : `Visão Restrita: ${user?.allowedDeptos.join(', ')}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* [PNR-IF] SWITCHER DE VIEW COM SINCRONIZAÇÃO ATIVA */}
          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => {
                setView('dashboard');
                setSearchTerm('');
                fetchData(selectedMonth); // Força sincronização ao abrir o Dashboard
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                view === 'dashboard'
                  ? 'bg-white shadow-sm text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <BarChart3 size={14} /> Dashboard
            </button>
            <button
              onClick={() => {
                setView('list');
                fetchData(selectedMonth); // Força sincronização ao abrir a Lista
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all flex items-center gap-1 ${
                view === 'list'
                  ? 'bg-white shadow-sm text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <List size={14} /> Lista Nominal
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white border border-gray-200 px-3 py-2 rounded-lg shadow-sm">
            <span className="text-xs font-bold text-gray-500 uppercase">
              Mês:
            </span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="bg-transparent font-bold text-blue-700 outline-none cursor-pointer text-sm"
            >
              {MESES.map((m, i) => (
                <option key={i} value={i}>
                  {m} / {new Date().getFullYear()}
                </option>
              ))}
            </select>
          </div>

          {/* [PNR-IF] BOTÃO DE FORCE SYNC */}
          <button
            onClick={() => fetchData(selectedMonth)}
            disabled={loading}
            className="p-2 bg-white border border-gray-200 rounded-lg shadow-sm text-gray-500 hover:text-blue-600 transition-colors disabled:opacity-50"
            title="Sincronizar Dados"
          >
            <RefreshCcw
              size={18}
              className={loading ? 'animate-spin text-blue-600' : ''}
            />
          </button>
        </div>
      </div>

      {/* RENDERIZAÇÃO: DASHBOARD (CAMADA ADITIVA) */}
      {view === 'dashboard' && (
        <>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <RefreshCcw className="w-10 h-10 animate-spin mb-4 text-blue-300" />
              <p>Sincronizando dados de {MESES[selectedMonth]}...</p>
            </div>
          ) : dashboardData ? (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              {/* KPIs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="p-5 border-l-4 border-l-blue-500 shadow-sm flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Membros Monitorados
                    </p>
                    <h3 className="text-3xl font-black text-gray-800 mt-1">
                      {dashboardData.totalMembers}
                    </h3>
                  </div>
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Users size={24} />
                  </div>
                </Card>

                <Card className="p-5 border-l-4 border-l-emerald-500 shadow-sm flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Média de Frequência
                    </p>
                    <h3 className="text-3xl font-black text-gray-800 mt-1">
                      {dashboardData.mediaGeral}%
                    </h3>
                  </div>
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Activity size={24} />
                  </div>
                </Card>

                <Card className="p-5 border-l-4 border-l-yellow-500 shadow-sm flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      100% Presentes
                    </p>
                    <h3 className="text-3xl font-black text-gray-800 mt-1">
                      {dashboardData.perfeitos}
                    </h3>
                  </div>
                  <div className="p-3 bg-yellow-50 text-yellow-600 rounded-xl">
                    <Award size={24} />
                  </div>
                </Card>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Gráfico de Engajamento */}
                <Card className="p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-800 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                    <BarChart3 className="text-blue-500" size={18} /> Nível de
                    Engajamento (Mês Atual)
                  </h3>
                  <div className="h-[250px]">
                    {dashboardData.pieData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dashboardData.pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={90}
                            paddingAngle={2}
                            dataKey="value"
                            label={({ name, percent }) =>
                              `${name} ${(percent * 100).toFixed(0)}%`
                            }
                            labelLine={false}
                          >
                            {dashboardData.pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip
                            contentStyle={{
                              borderRadius: '8px',
                              border: 'none',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-sm text-gray-400 italic">
                        Dados insuficientes neste mês.
                      </div>
                    )}
                  </div>
                </Card>

                {/* Top 10 Assiduidade */}
                <Card className="p-6 shadow-sm flex flex-col">
                  <h3 className="text-sm font-bold text-gray-800 border-b border-gray-100 pb-3 mb-4 flex items-center gap-2">
                    <Award className="text-yellow-500" size={18} /> Top 10 -
                    Frequência Impecável
                  </h3>
                  <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                    {dashboardData.ranking.length > 0 ? (
                      dashboardData.ranking.map((m, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors border border-transparent hover:border-gray-100"
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              i === 0
                                ? 'bg-yellow-100 text-yellow-700 ring-2 ring-yellow-300'
                                : i === 1
                                ? 'bg-gray-200 text-gray-700'
                                : i === 2
                                ? 'bg-orange-100 text-orange-800'
                                : 'bg-blue-50 text-blue-600'
                            }`}
                          >
                            {i + 1}º
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-800 truncate">
                              {m.nome}
                            </p>
                            <p className="text-[10px] text-gray-500 uppercase">
                              {m.depto}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="block text-sm font-black text-[#0C343D]">
                              {m.perc}%
                            </span>
                            <span className="block text-[9px] text-gray-400 font-bold">
                              {m.p} de {m.t}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="h-full flex items-center justify-center text-sm text-gray-400 italic py-10">
                        Nenhuma presença registrada neste mês.
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          ) : (
            <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <ShieldAlert className="mx-auto mb-2 opacity-20" size={48} />
              <p>Nenhum dado calculado para este período.</p>
            </div>
          )}
        </>
      )}

      {/* RENDERIZAÇÃO: LISTA NOMINAL (ORIGINAL MANTIDA INTACTA) */}
      {view === 'list' && (
        <div className="animate-in slide-in-from-right duration-300">
          <div className="relative mb-6">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Pesquisar membro..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none shadow-sm"
            />
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <RefreshCcw className="w-10 h-10 animate-spin mb-4 text-blue-300" />
              <p>Sincronizando dados de {MESES[selectedMonth]}...</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredMembers.length > 0 ? (
                filteredMembers.map((member) => (
                  <Card
                    key={member.id}
                    className="p-4 flex flex-col gap-3 hover:shadow-lg transition-shadow border-l-4 border-l-blue-500"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h3
                          className="font-bold text-gray-800 line-clamp-1"
                          title={member.nomeCompleto}
                        >
                          {member.nomeCompleto}
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded uppercase font-bold">
                            {member.cargo}
                          </span>
                          {member.departamentos.map((d) => (
                            <span
                              key={d}
                              className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-600 rounded border border-blue-100"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {member.frequencia && (
                      <div className="flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-100">
                        <span className="text-xs text-gray-500 font-medium">
                          Assiduidade:
                        </span>
                        <AttendanceBadge
                          presentes={member.frequencia.presentes}
                          total={member.frequencia.total}
                        />
                      </div>
                    )}

                    {member.frequencia && member.frequencia.total > 0 ? (
                      <AttendanceList historico={member.frequencia.historico} />
                    ) : (
                      <div className="text-xs text-gray-400 italic text-center py-2 border-t border-dashed">
                        Sem dados para este mês.
                      </div>
                    )}
                  </Card>
                ))
              ) : (
                <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <ShieldAlert className="mx-auto mb-2 opacity-20" size={48} />
                  <p>Nenhum membro encontrado.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
