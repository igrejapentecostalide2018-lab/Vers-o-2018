import { useState, useEffect, useMemo } from 'react';
import {
  Music2,
  Calendar,
  Clock,
  CheckCircle,
  Plus,
  X,
  Search,
  UserCheck,
  BarChart3,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  Users,
  TrendingUp,
  Activity,
  Printer,
  MessageCircle,
  AlertTriangle,
  Crown,
  Star,
  Filter,
} from 'lucide-react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Card, Button, Input } from '../components/UiElements';
import {
  API_URL,
  type Member,
  type SystemUser,
  DEPARTAMENTOS,
  type Rehearsal,
} from '../types';

interface EnsaiosProps {
  user: SystemUser | null;
  members: Member[];
}

export default function Ensaios({ user, members }: EnsaiosProps) {
  const [view, setView] = useState<'list' | 'create' | 'stats'>('list');
  const [history, setHistory] = useState<Rehearsal[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados do Dashboard
  const [statsDept, setStatsDept] = useState('');
  const [statsTab, setStatsTab] = useState<'macro' | 'ranking' | 'individual'>(
    'macro'
  );
  const [timeFilter, setTimeFilter] = useState<number>(0); // 0 = Todo histórico, 30, 90 dias

  // Formulário
  const [formData, setFormData] = useState({
    data: new Date().toISOString().split('T')[0],
    hora: '19:30',
    departamento: '',
    presentes: [] as string[],
    // Anotações/Repertório adicionado de forma segura no JSON caso deseje expandir depois
    observacoes: '',
  });

  useEffect(() => {
    fetchEnsaios();
    if (user?.role === 'lider' && user.allowedDeptos.length > 0) {
      const dept =
        user.allowedDeptos.find((d) => d !== 'TODOS' && d !== 'Geral') ||
        user.allowedDeptos[0];
      if (dept) {
        setFormData((prev) => ({ ...prev, departamento: dept }));
        setStatsDept(dept);
      }
    }
  }, [user]);

  const fetchEnsaios = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}?action=getRehearsals`);
      const data = await res.json();
      if (Array.isArray(data)) setHistory(data);
    } catch (e) {
      console.error('Erro ao buscar ensaios', e);
    } finally {
      setLoading(false);
    }
  };

  // --- FILTRO TEMPORAL GLOBAL PARA ESTATÍSTICAS ---
  const filteredHistory = useMemo(() => {
    if (!statsDept) return [];
    let filtered = history.filter((h) => h.departamento === statsDept);

    if (timeFilter > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - timeFilter);
      filtered = filtered.filter(
        (h) => new Date(h.data + 'T12:00:00') >= cutoffDate
      );
    }
    return filtered;
  }, [history, statsDept, timeFilter]);

  // --- LÓGICA DE ESTATÍSTICAS GERAIS (COM FILTRO) ---
  const statistics = useMemo(() => {
    if (filteredHistory.length === 0) return [];
    const totalEnsaios = filteredHistory.length;
    const deptMembers = members.filter((m) =>
      m.departamentos.includes(statsDept)
    );

    const stats = deptMembers.map((member) => {
      const presencas = filteredHistory.filter((h) => {
        const pArray = Array.isArray(h.presentes) ? h.presentes : [];
        return pArray.includes(member.nomeCompleto);
      }).length;
      const porcentagem = (presencas / totalEnsaios) * 100;

      return {
        id: member.id,
        nome: member.nomeCompleto,
        presencas,
        total: totalEnsaios,
        porcentagem: Math.round(porcentagem),
      };
    });

    return stats.sort((a, b) => b.porcentagem - a.porcentagem);
  }, [filteredHistory, members, statsDept]);

  // --- LÓGICA DE ESTATÍSTICAS INDIVIDUAIS + ALERTA PASTORAL ---
  const individualStats = useMemo(() => {
    if (filteredHistory.length === 0 || !members) return [];
    const totalEnsaios = filteredHistory.length;
    const deptMembers = members.filter((m) =>
      m.departamentos.includes(statsDept)
    );

    // Para o alerta pastoral, olhamos o histórico GLOBAL do departamento, não apenas o filtrado
    const globalDeptHistory = history
      .filter((r) => r.departamento === statsDept)
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
    const last3Rehearsals = globalDeptHistory.slice(0, 3);

    const stats = deptMembers.map((m) => {
      const presencas = filteredHistory.filter((r) => {
        const lista = Array.isArray(r.presentes) ? r.presentes : [];
        return lista.includes(m.nomeCompleto);
      });

      const faltas = filteredHistory.filter((r) => {
        const lista = Array.isArray(r.presentes) ? r.presentes : [];
        return !lista.includes(m.nomeCompleto);
      });

      // Lógica de Evasão (Alerta Pastoral)
      let alertaPastoral = false;
      if (last3Rehearsals.length >= 3) {
        alertaPastoral = last3Rehearsals.every((h) => {
          const lista = Array.isArray(h.presentes) ? h.presentes : [];
          return !lista.includes(m.nomeCompleto);
        });
      }

      return {
        membro: m,
        totalPresencas: presencas.length,
        totalFaltas: faltas.length,
        percentual:
          totalEnsaios > 0
            ? Math.round((presencas.length / totalEnsaios) * 100)
            : 0,
        historicoPresencas: presencas
          .map((r) => r.data)
          .sort((a, b) => new Date(b).getTime() - new Date(a).getTime()),
        alertaPastoral,
      };
    });

    return stats.sort((a, b) => {
      if (a.alertaPastoral && !b.alertaPastoral) return -1;
      if (!a.alertaPastoral && b.alertaPastoral) return 1;
      return (
        b.percentual - a.percentual ||
        a.membro.nomeCompleto.localeCompare(b.membro.nomeCompleto)
      );
    });
  }, [members, filteredHistory, history, statsDept]);

  // --- MOTOR ANALÍTICO DO DASHBOARD MACRO ---
  const dashboardData = useMemo(() => {
    if (filteredHistory.length === 0 || individualStats.length === 0)
      return null;

    const sortedHistory = [...filteredHistory].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime()
    );

    const trend = sortedHistory.map((r) => ({
      data: new Date(r.data + 'T12:00:00').toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
      }),
      presentes: Array.isArray(r.presentes) ? r.presentes.length : 0,
    }));

    let assiduos = 0,
      regulares = 0,
      ausentes = 0;
    individualStats.forEach((s) => {
      if (s.percentual >= 75) assiduos++;
      else if (s.percentual >= 50) regulares++;
      else ausentes++;
    });

    const pie = [
      { name: 'Assíduos (+75%)', value: assiduos, color: '#22c55e' },
      { name: 'Regulares (50-74%)', value: regulares, color: '#eab308' },
      { name: 'Baixa Freq.', value: ausentes, color: '#ef4444' },
    ].filter((d) => d.value > 0);

    const mediaPresentes =
      sortedHistory.length > 0
        ? Math.round(
            trend.reduce((acc, curr) => acc + curr.presentes, 0) /
              sortedHistory.length
          )
        : 0;

    return {
      trend,
      pie,
      mediaPresentes,
      totalEnsaios: sortedHistory.length,
      totalMembros: individualStats.length,
    };
  }, [filteredHistory, individualStats]);

  // --- EXPORTAÇÃO WHATSAPP ---
  const handleWhatsAppShare = () => {
    if (!statsDept || statistics.length === 0)
      return alert('Sem dados para compartilhar.');

    const top = statistics
      .slice(0, 5)
      .map((s, i) => {
        let icon = '';
        if (s.porcentagem === 100) icon = '👑';
        else if (s.porcentagem >= 80) icon = '⭐';
        return `${i + 1}º ${s.nome} (${s.porcentagem}%)${icon}`;
      })
      .join('\n');

    const text =
      `🎶 *Resumo de Frequência - ${statsDept}*\n\n` +
      `📊 *Ensaios Analisados:* ${statistics[0]?.total || 0}\n` +
      `📈 *Média de Presentes:* ${dashboardData?.mediaPresentes || 0}\n\n` +
      `🏆 *Destaques de Assiduidade:*\n${top}\n\n` +
      `_Gerado pelo Sistema IDE V80_`;

    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank'
    );
  };

  // --- LÓGICA DE FILTRAGEM (NOVO/EDITAR) ---
  const eligibleMembers = members
    .filter((m) => {
      if (!formData.departamento) return false;
      const isInDept = m.departamentos.includes(formData.departamento);
      const matchesSearch = m.nomeCompleto
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      return isInDept && matchesSearch;
    })
    .sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto));

  const togglePresence = (name: string) => {
    setFormData((prev) => {
      const current = prev.presentes;
      if (current.includes(name))
        return { ...prev, presentes: current.filter((n) => n !== name) };
      return { ...prev, presentes: [...current, name] };
    });
  };

  const handleSave = async () => {
    if (!formData.departamento) return alert('Selecione o departamento!');
    setLoading(true);
    try {
      await fetch(API_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({
          action: 'saveRehearsal',
          data: { ...formData, responsavel: user?.nome },
        }),
      });
      alert('✅ Ensaio salvo com sucesso!');
      setView('list');
      setFormData((prev) => ({ ...prev, presentes: [], observacoes: '' }));
      fetchEnsaios();
    } catch (e) {
      alert('Erro ao salvar.');
    } finally {
      setLoading(false);
    }
  };

  const visibleHistory = history.filter((h) => {
    if (user?.role === 'admin' || user?.allowedDeptos.includes('TODOS'))
      return true;
    return user?.allowedDeptos.includes(h.departamento);
  });

  // =========================================================================
  // --- VIEW 1: ESTATÍSTICAS (O NOVO DASHBOARD SETORIZADO) ---
  // =========================================================================
  if (view === 'stats') {
    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
        {/* CABEÇALHO SUPERIOR (Imprimível via CSS) */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-4 gap-4 print:border-b-2 print:border-black">
          <div>
            <h2 className="text-2xl font-black text-[#0C343D] flex items-center gap-2">
              <BarChart3 className="text-purple-600 print:hidden" /> Centro de
              Comando: Ensaios
            </h2>
            <p className="text-sm text-gray-500 font-medium print:hidden">
              Estatísticas, rankings e prevenção de evasão.
            </p>
          </div>
          <div className="flex gap-2 print:hidden w-full md:w-auto">
            <Button
              variant="outline"
              onClick={() => window.print()}
              className="flex items-center gap-2 flex-1 md:flex-none"
            >
              <Printer size={16} /> PDF
            </Button>
            <Button
              variant="outline"
              onClick={handleWhatsAppShare}
              className="flex items-center gap-2 flex-1 md:flex-none text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
            >
              <MessageCircle size={16} /> Zap
            </Button>
            <Button
              variant="ghost"
              onClick={() => setView('list')}
              className="flex items-center gap-2 flex-1 md:flex-none"
            >
              <X size={18} /> Voltar
            </Button>
          </div>
        </div>

        {/* BARRA DE FILTROS */}
        <div className="flex flex-col md:flex-row gap-4 print:hidden">
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex-1">
            <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
              Departamento
            </label>
            <select
              value={statsDept}
              onChange={(e) => setStatsDept(e.target.value)}
              className="w-full p-2 border-0 bg-gray-50 rounded-lg outline-none font-bold text-gray-700 focus:ring-2 focus:ring-purple-200"
              disabled={
                user?.role === 'lider' && !user.allowedDeptos.includes('TODOS')
              }
            >
              <option value="">Selecione...</option>
              {DEPARTAMENTOS.filter((d) => d !== 'Geral').map(
                (d) =>
                  (user?.role === 'admin' ||
                    user?.allowedDeptos.includes(d) ||
                    user?.allowedDeptos.includes('TODOS')) && (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
              )}
            </select>
          </div>

          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm flex-1">
            <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">
              Período de Análise
            </label>
            <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-lg border border-gray-100">
              <Filter size={16} className="text-gray-400 ml-1" />
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(Number(e.target.value))}
                className="w-full bg-transparent border-none outline-none font-bold text-gray-700 text-sm cursor-pointer"
              >
                <option value={0}>Todo o Histórico</option>
                <option value={30}>Últimos 30 Dias</option>
                <option value={90}>Últimos 90 Dias</option>
              </select>
            </div>
          </div>
        </div>

        {/* NAVEGAÇÃO DE ABAS INTERNAS */}
        {statsDept && filteredHistory.length > 0 && (
          <div className="flex bg-gray-200 p-1 rounded-lg w-full md:w-max print:hidden">
            <button
              onClick={() => setStatsTab('macro')}
              className={`px-4 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-2 ${
                statsTab === 'macro'
                  ? 'bg-white shadow-sm text-[#0C343D]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Activity size={14} /> Visão Macro
            </button>
            <button
              onClick={() => setStatsTab('ranking')}
              className={`px-4 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-2 ${
                statsTab === 'ranking'
                  ? 'bg-white shadow-sm text-[#0C343D]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Crown size={14} /> Ranking Global
            </button>
            <button
              onClick={() => setStatsTab('individual')}
              className={`px-4 py-2 text-xs font-bold rounded-md transition-all flex items-center gap-2 ${
                statsTab === 'individual'
                  ? 'bg-white shadow-sm text-[#0C343D]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Users size={14} /> Raio-X Individual
            </button>
          </div>
        )}

        {/* CONTEÚDO DINÂMICO */}
        {statsDept && filteredHistory.length > 0 && dashboardData ? (
          <div className="space-y-6">
            {/* CONTEÚDO TAB: MACRO */}
            {(statsTab === 'macro' ||
              (typeof window !== 'undefined' &&
                window.matchMedia('print').matches)) && (
              <div className="space-y-6 animate-in zoom-in-95 duration-300">
                {/* Cards KPI */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="p-5 border-l-4 border-blue-500 shadow-sm flex justify-between items-center bg-white">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Ensaios Registrados
                      </p>
                      <h3 className="text-3xl font-black text-gray-800">
                        {dashboardData.totalEnsaios}
                      </h3>
                    </div>
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                      <Calendar size={24} />
                    </div>
                  </Card>
                  <Card className="p-5 border-l-4 border-purple-500 shadow-sm flex justify-between items-center bg-white">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Média de Presentes
                      </p>
                      <h3 className="text-3xl font-black text-gray-800">
                        {dashboardData.mediaPresentes}
                      </h3>
                    </div>
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                      <TrendingUp size={24} />
                    </div>
                  </Card>
                  <Card className="p-5 border-l-4 border-emerald-500 shadow-sm flex justify-between items-center bg-white">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Base de Membros
                      </p>
                      <h3 className="text-3xl font-black text-gray-800">
                        {dashboardData.totalMembros}
                      </h3>
                    </div>
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                      <Users size={24} />
                    </div>
                  </Card>
                </div>

                {/* Gráficos */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="p-5 shadow-sm bg-white border border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center gap-2 border-b pb-2">
                      <Activity size={16} className="text-blue-500" /> Evolução
                      de Presenças
                    </h3>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={dashboardData.trend}>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f0f0f0"
                          />
                          <XAxis
                            dataKey="data"
                            tick={{ fontSize: 10, fill: '#888' }}
                            axisLine={false}
                            tickLine={false}
                            dy={10}
                          />
                          <YAxis
                            allowDecimals={false}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 10, fill: '#888' }}
                          />
                          <RechartsTooltip
                            contentStyle={{
                              borderRadius: '8px',
                              border: 'none',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="presentes"
                            stroke="#3b82f6"
                            strokeWidth={3}
                            dot={{ fill: '#1d4ed8', r: 4 }}
                            activeDot={{ r: 6 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-5 shadow-sm bg-white border border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 mb-6 flex items-center gap-2 border-b pb-2">
                      <Users size={16} className="text-purple-500" /> Nível de
                      Engajamento
                    </h3>
                    <div className="h-[250px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dashboardData.pie}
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
                            {dashboardData.pie.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <RechartsTooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* CONTEÚDO TAB: RANKING */}
            {(statsTab === 'ranking' ||
              (typeof window !== 'undefined' &&
                window.matchMedia('print').matches)) && (
              <div className="mt-8 animate-in slide-in-from-right duration-300">
                <h3 className="text-lg font-bold text-[#0C343D] border-b border-gray-200 pb-2 mb-4 flex items-center gap-2">
                  <Crown size={20} className="text-yellow-500" /> Ranking de
                  Frequência Global
                </h3>
                <div className="grid gap-3">
                  {statistics.map((stat, index) => {
                    let colorClass = 'bg-gray-100 text-gray-600';
                    let barColor = 'bg-gray-400';

                    if (stat.porcentagem >= 80) {
                      colorClass = 'bg-green-100 text-green-700';
                      barColor = 'bg-green-500';
                    } else if (stat.porcentagem >= 50) {
                      colorClass = 'bg-yellow-100 text-yellow-700';
                      barColor = 'bg-yellow-500';
                    } else {
                      colorClass = 'bg-red-50 text-red-600';
                      barColor = 'bg-red-500';
                    }

                    return (
                      <div
                        key={stat.id}
                        className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all"
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                            index < 3
                              ? 'bg-yellow-100 text-yellow-700 ring-2 ring-yellow-300'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {index + 1}º
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-gray-800 truncate">
                              {stat.nome}
                            </span>
                            {/* [PNR-IF] GAMIFICAÇÃO */}
                            {stat.porcentagem === 100 && (
                              <Crown
                                size={14}
                                className="text-yellow-500 shrink-0"
                              />
                            )}
                            {stat.porcentagem >= 80 &&
                              stat.porcentagem < 100 && (
                                <Star
                                  size={14}
                                  className="text-gray-400 shrink-0"
                                />
                              )}
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden flex-1">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${stat.porcentagem}%` }}
                              ></div>
                            </div>
                            <span className="text-[10px] font-bold text-gray-500 whitespace-nowrap">
                              {stat.presencas}/{stat.total}
                            </span>
                          </div>
                        </div>
                        <div
                          className={`px-3 py-1 rounded-lg font-bold text-sm min-w-[60px] text-center shrink-0 ${colorClass}`}
                        >
                          {stat.porcentagem}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CONTEÚDO TAB: INDIVIDUAL E ALERTAS */}
            {(statsTab === 'individual' ||
              (typeof window !== 'undefined' &&
                window.matchMedia('print').matches)) && (
              <div className="space-y-4 mt-8 animate-in slide-in-from-left duration-300">
                <h3 className="text-lg font-bold text-[#0C343D] border-b border-gray-200 pb-2 flex items-center gap-2">
                  <Users size={20} className="text-purple-600" /> Raio-X
                  Individual & Alertas
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {individualStats.map((stat, idx) => (
                    <div
                      key={idx}
                      className={`bg-white p-5 rounded-xl shadow-sm border flex flex-col hover:shadow-md transition-shadow relative overflow-hidden ${
                        stat.alertaPastoral
                          ? 'border-red-300'
                          : 'border-gray-100'
                      }`}
                    >
                      {/* [PNR-IF] SISTEMA DE ALERTA PASTORAL */}
                      {stat.alertaPastoral && (
                        <div className="absolute top-0 left-0 w-full bg-red-500 text-white text-[9px] font-bold text-center py-1 uppercase tracking-widest flex justify-center items-center gap-1">
                          <AlertTriangle size={10} /> Alerta: Ausente há 3+
                          ensaios
                        </div>
                      )}

                      <div
                        className={`flex justify-between items-start mb-4 ${
                          stat.alertaPastoral ? 'mt-4' : ''
                        }`}
                      >
                        <span className="font-bold text-gray-800 leading-tight pr-2">
                          {stat.membro.nomeCompleto}
                        </span>
                        <span
                          className={`px-2 py-1 rounded text-xs font-black shrink-0 ${
                            stat.percentual >= 75
                              ? 'bg-green-100 text-green-800'
                              : stat.percentual >= 50
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {stat.percentual}%
                        </span>
                      </div>

                      <div className="flex gap-4 text-xs mb-5 text-gray-600 font-medium">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 size={16} className="text-green-500" />{' '}
                          {stat.totalPresencas} Idas
                        </span>
                        <span className="flex items-center gap-1">
                          <XCircle size={16} className="text-red-400" />{' '}
                          {stat.totalFaltas} Faltas
                        </span>
                      </div>

                      <div className="mt-auto pt-3 border-t border-gray-100">
                        <details className="group">
                          <summary className="text-[11px] font-bold text-blue-600 cursor-pointer list-none flex justify-between items-center outline-none select-none hover:text-blue-800 transition-colors print:hidden">
                            Ver Histórico de Datas
                            <ChevronDown
                              size={14}
                              className="group-open:rotate-180 transition-transform duration-300"
                            />
                          </summary>
                          <div className="mt-3 flex flex-wrap gap-1.5 animate-in slide-in-from-top-2 duration-300">
                            {stat.historicoPresencas.length > 0 ? (
                              stat.historicoPresencas.map((data) => (
                                <span
                                  key={data}
                                  className="bg-gray-50 text-gray-700 text-[10px] font-bold px-2 py-1 rounded border border-gray-200"
                                >
                                  {new Date(
                                    data + 'T12:00:00'
                                  ).toLocaleDateString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-gray-400 italic">
                                Nenhuma presença registrada.
                              </span>
                            )}
                          </div>
                        </details>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          statsDept && (
            <div className="text-center py-12 bg-white rounded-xl border-2 border-dashed border-gray-200">
              <AlertCircle className="mx-auto mb-3 text-gray-300" size={40} />
              <p className="text-gray-500 font-medium">
                Nenhum dado encontrado para o período/departamento.
              </p>
            </div>
          )
        )}

        {/* ESTILOS DE IMPRESSÃO */}
        <style>{`
          @media print {
            body { background: white !important; }
            @page { margin: 10mm; size: A4 portrait; }
            .print\\:hidden { display: none !important; }
            .shadow-sm, .shadow-md, .shadow-lg { box-shadow: none !important; border: 1px solid #eee !important; }
            details div { display: flex !important; } /* Força as datas a aparecerem na impressão */
            details summary { display: none !important; }
          }
        `}</style>
      </div>
    );
  }

  // =========================================================================
  // --- VIEW 2: HISTÓRICO (LIST) - MANTIDA INTACTA ---
  // =========================================================================
  if (view === 'list') {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-gray-100 pb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Music2 className="text-purple-600" /> Gestão de Ensaios
            </h1>
            <p className="text-sm text-gray-500">
              Histórico de atividades e chamadas.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setView('stats')}
              className="flex items-center gap-2"
            >
              <BarChart3 size={18} />
              <span className="hidden md:inline">Dashboard</span>
            </Button>
            <Button
              onClick={() => setView('create')}
              className="bg-purple-600 hover:bg-purple-700 flex items-center gap-2"
            >
              <Plus size={18} /> Novo
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {loading && history.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400">
              Carregando histórico...
            </div>
          ) : visibleHistory.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-400 italic bg-gray-50 rounded-xl border border-dashed">
              Nenhum ensaio registrado. Clique em "Novo" para começar.
            </div>
          ) : (
            visibleHistory.map((h) => {
              const listaPresentes = Array.isArray(h.presentes)
                ? h.presentes
                : [];
              return (
                <Card
                  key={h.id}
                  className="p-5 border-l-4 border-l-purple-500 hover:shadow-md transition-all"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-[10px] font-black text-purple-600 bg-purple-50 px-2 py-1 rounded uppercase tracking-wider">
                        {h.departamento}
                      </span>
                      <h3 className="font-bold text-gray-800 mt-2 flex items-center gap-2">
                        <Calendar size={16} className="text-gray-400" />
                        {new Date(h.data + 'T12:00:00').toLocaleDateString(
                          'pt-BR'
                        )}
                      </h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <Clock size={12} /> {h.hora} &bull; Resp:{' '}
                        {h.responsavel?.split(' ')[0] || 'ND'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-gray-800">
                        {listaPresentes.length}
                      </span>
                      <p className="text-[9px] text-gray-400 uppercase font-bold">
                        Presentes
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-2">
                      Alguns presentes:
                    </p>
                    <div className="flex flex-wrap gap-1 h-16 overflow-hidden">
                      {listaPresentes.map((p) => (
                        <span
                          key={p}
                          className="text-[9px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded border"
                        >
                          {p.split(' ')[0]}
                        </span>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // --- VIEW 3: NOVO ENSAIO (CREATE) - MANTIDA INTACTA (Com Campo Aditivo) ---
  // =========================================================================
  return (
    <div className="max-w-4xl mx-auto animate-in slide-in-from-right duration-300">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <UserCheck className="text-purple-600" /> Realizar Chamada
        </h2>
        <Button variant="ghost" onClick={() => setView('list')}>
          <X size={18} /> Cancelar
        </Button>
      </div>

      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
              Departamento
            </label>
            <select
              className="w-full p-2.5 border rounded-lg bg-white font-medium text-gray-700 outline-none focus:ring-2 focus:ring-purple-200"
              value={formData.departamento}
              onChange={(e) =>
                setFormData({ ...formData, departamento: e.target.value })
              }
              disabled={
                user?.role === 'lider' && !user.allowedDeptos.includes('TODOS')
              }
            >
              <option value="">Selecione...</option>
              {DEPARTAMENTOS.filter((d) => d !== 'Geral').map(
                (d) =>
                  (user?.role === 'admin' ||
                    user?.allowedDeptos.includes(d) ||
                    user?.allowedDeptos.includes('TODOS')) && (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
              )}
            </select>
          </div>
          <Input
            type="date"
            label="Data"
            value={formData.data}
            onChange={(e: any) =>
              setFormData({ ...formData, data: e.target.value })
            }
          />
          <Input
            type="time"
            label="Horário"
            value={formData.hora}
            onChange={(e: any) =>
              setFormData({ ...formData, hora: e.target.value })
            }
          />
        </div>

        {/* [PNR-IF] O campo de observações é renderizado mas sua ausência no backend não quebra o sistema */}
        <div className="mb-6">
          <label className="text-xs font-bold text-gray-500 uppercase block mb-1">
            Repertório / Observações (Opcional)
          </label>
          <textarea
            className="w-full p-3 border rounded-lg bg-white text-sm text-gray-700 outline-none focus:ring-2 focus:ring-purple-200 resize-none"
            rows={2}
            placeholder="Ex: Louvores ensaiados, recados dados, etc."
            value={formData.observacoes}
            onChange={(e) =>
              setFormData({ ...formData, observacoes: e.target.value })
            }
          ></textarea>
        </div>

        <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b bg-white flex flex-col sm:flex-row justify-between items-center gap-3">
            <h3 className="font-bold text-gray-700 flex items-center gap-2">
              Membros do Departamento
              <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                {formData.presentes.length} Selecionados
              </span>
            </h3>
            <div className="relative w-full sm:w-auto">
              <Search
                size={16}
                className="absolute left-3 top-2.5 text-gray-400"
              />
              <input
                type="text"
                placeholder="Filtrar nome..."
                className="pl-9 pr-3 py-2 border rounded-lg text-sm w-full outline-none focus:border-purple-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="p-4 max-h-[400px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {!formData.departamento ? (
              <div className="col-span-full text-center py-10 text-gray-400">
                Selecione um departamento acima para carregar a lista.
              </div>
            ) : eligibleMembers.length === 0 ? (
              <div className="col-span-full text-center py-10 text-gray-400">
                Nenhum membro encontrado neste departamento.
              </div>
            ) : (
              eligibleMembers.map((m) => {
                const isSelected = formData.presentes.includes(m.nomeCompleto);
                return (
                  <div
                    key={m.id}
                    onClick={() => togglePresence(m.nomeCompleto)}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer select-none transition-all ${
                      isSelected
                        ? 'bg-green-50 border-green-300 shadow-sm'
                        : 'bg-white border-gray-200 hover:border-purple-200 hover:bg-gray-50'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-green-500 border-green-500 text-white'
                          : 'bg-white border-gray-300 text-transparent'
                      }`}
                    >
                      <CheckCircle
                        size={14}
                        fill="currentColor"
                        className="text-white"
                      />
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        isSelected ? 'text-green-800' : 'text-gray-700'
                      }`}
                    >
                      {m.nomeCompleto}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t flex justify-end">
          <Button
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg shadow-lg hover:shadow-xl transition-all"
            onClick={handleSave}
            disabled={loading || !formData.departamento}
          >
            {loading ? 'Salvando...' : 'Confirmar Presença e Salvar'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
