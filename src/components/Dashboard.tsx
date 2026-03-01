import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Member, AttendanceData } from '../types';
import { API_URL } from '../types';
import {
  Card,
  MiniCalendar,
  TabsList,
  TabTrigger,
  AttendanceBadge,
  AttendanceList,
} from './UiElements';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import {
  Users,
  UserCheck,
  Cake,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Activity,
  LayoutGrid,
  BarChart3,
  Calendar,
  FileText,
  UserPlus,
  CalendarRange,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  RefreshCcw,
  Printer,
  Share2,
  Lightbulb,
} from 'lucide-react';

// --- CONSTANTES ---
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

// --- COMPONENTE STATCARD (INTERNO - INTOCÁVEL) ---
interface StatCardProps {
  title: string;
  value: string | number;
  icon: any;
  color: 'blue' | 'green' | 'orange' | 'purple';
  description?: string;
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
}: StatCardProps) {
  const styles = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', ring: 'ring-blue-100' },
    green: {
      bg: 'bg-green-50',
      text: 'text-green-600',
      ring: 'ring-green-100',
    },
    orange: {
      bg: 'bg-orange-50',
      text: 'text-orange-600',
      ring: 'ring-orange-100',
    },
    purple: {
      bg: 'bg-purple-50',
      text: 'text-purple-600',
      ring: 'ring-purple-100',
    },
  };

  const currentStyle = styles[color];

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-800 tracking-tight">
            {value}
          </h3>
        </div>
        <div
          className={`p-3 rounded-lg ${currentStyle.bg} ${currentStyle.text} ring-1 ${currentStyle.ring}`}
        >
          <Icon size={22} strokeWidth={2} />
        </div>
      </div>
      {description && (
        <div className="mt-4 flex items-center text-xs text-gray-400 font-medium">
          {description}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------

interface DashboardProps {
  members: Member[];
  attendance: AttendanceData[];
  userRole: string;
}

export default function Dashboard({
  members: initialMembers = [],
  attendance: initialAttendance = [],
  userRole,
}: DashboardProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  const [selectedMonthIndex, setSelectedMonthIndex] = useState(
    new Date().getMonth()
  );
  const [localMembers, setLocalMembers] = useState<Member[]>(initialMembers);
  const [localAttendance, setLocalAttendance] =
    useState<AttendanceData[]>(initialAttendance);
  const [isLoadingMonth, setIsLoadingMonth] = useState(false);

  useEffect(() => {
    setLocalMembers(initialMembers);
    setLocalAttendance(initialAttendance);
  }, [initialMembers, initialAttendance]);

  // Sincronização Dupla
  const handleMonthChange = async (newMonthIndex: number) => {
    setSelectedMonthIndex(newMonthIndex);
    setIsLoadingMonth(true);

    try {
      const [resMembers, resAtt] = await Promise.all([
        fetch(`${API_URL}?action=getMembers&month=${newMonthIndex}`),
        fetch(`${API_URL}?action=getAttendance`),
      ]);

      const dataMembers = await resMembers.json();
      const dataAtt = await resAtt.json();

      if (Array.isArray(dataMembers)) setLocalMembers(dataMembers);
      if (Array.isArray(dataAtt)) setLocalAttendance(dataAtt);
    } catch (error) {
      console.error('Erro ao sincronizar dados atualizados:', error);
      alert('Erro ao carregar dados em tempo real.');
    } finally {
      setIsLoadingMonth(false);
    }
  };

  const isAdmin =
    String(userRole || '')
      .toLowerCase()
      .trim() === 'admin';

  const COLORS = [
    '#009c37',
    '#ffdf00',
    '#002776',
    '#FF8042',
    '#0088FE',
    '#00C49F',
    '#8884d8',
    '#ff6b6b',
  ];
  const today = new Date();
  const currentMonthDisplay = selectedMonthIndex + 1;

  // --- CÁLCULO DE IDADE ---
  const calculateAge = (birthDateString?: string) => {
    if (!birthDateString || birthDateString.length < 5) return -1;
    let day, month, year;
    const cleanDate = birthDateString.trim();

    if (cleanDate.includes('/')) {
      [day, month, year] = cleanDate.split('/').map(Number);
    } else if (cleanDate.includes('-')) {
      [year, month, day] = cleanDate.split('-').map(Number);
    } else {
      return -1;
    }

    const birthDate = new Date(year, month - 1, day);
    if (isNaN(birthDate.getTime())) return -1;

    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const validAgesList = localMembers
    .map((m) => calculateAge(m.dataNascimento))
    .filter((age) => age >= 0);
  const sumAges = validAgesList.reduce((acc, curr) => acc + curr, 0);
  const averageAge =
    validAgesList.length > 0 ? Math.floor(sumAges / validAgesList.length) : 0;
  const leadershipCount = localMembers.filter(
    (m) => m.cargo && m.cargo !== 'Membro'
  ).length;

  const ageGroups: Record<string, number> = {
    'Crianças (0-12)': 0,
    'Jovens (13-17)': 0,
    'Adultos (18-59)': 0,
    'Idosos (60+)': 0,
    'Não Informado': 0,
  };
  localMembers.forEach((m) => {
    const age = calculateAge(m.dataNascimento);
    if (age === -1) ageGroups['Não Informado']++;
    else if (age <= 12) ageGroups['Crianças (0-12)']++;
    else if (age <= 17) ageGroups['Jovens (13-17)']++;
    else if (age <= 59) ageGroups['Adultos (18-59)']++;
    else ageGroups['Idosos (60+)']++;
  });
  const ageData = Object.entries(ageGroups)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);

  const birthdays = localMembers
    .filter((m) => {
      if (!m.dataNascimento || m.dataNascimento.length < 5) return false;
      let month;
      const cleanDate = m.dataNascimento.trim();
      if (cleanDate.includes('/')) [, month] = cleanDate.split('/').map(Number);
      else [, month] = cleanDate.split('-').map(Number);
      return month === currentMonthDisplay;
    })
    .sort((a, b) => {
      const getDay = (d: string) =>
        d.includes('/') ? Number(d.split('/')[0]) : Number(d.split('-')[2]);
      return getDay(a.dataNascimento!) - getDay(b.dataNascimento!);
    });

  const deptoData = localMembers.reduce((acc: any[], curr) => {
    const deptos = Array.isArray(curr.departamentos)
      ? curr.departamentos
      : ['Geral'];
    deptos.forEach((dept) => {
      if (dept === 'Geral') return;
      const existing = acc.find((x: any) => x.name === dept);
      if (existing) existing.value++;
      else acc.push({ name: dept, value: 1 });
    });
    return acc;
  }, []);

  // =========================================================================
  // --- [PNR-IF] MOTOR MATEMÁTICO UNIVERSAL (PRECISÃO EXATA ATÉ 2 CASAS) ---
  // =========================================================================

  // Formatador global para exibir até 2 casas decimais, mantendo padrão BR
  const fmt = (val: number) => {
    return val.toLocaleString('pt-BR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  };

  // 0. Normalização: Garante que "04/01/2026" e "2026-01-04" sejam lidos como o MESMO culto.
  const cleanAttendance = useMemo(() => {
    const map = new Map();
    localAttendance.forEach((item) => {
      const dept = item.departamento || 'Geral';

      const parts = item.data.includes('-')
        ? item.data.split('-')
        : item.data.split('/');
      const isFormatDDMMYYYY = parts[0].length <= 2 && parts[2].length === 4;
      const y = isFormatDDMMYYYY ? parts[2] : parts[0];
      const m = String(Number(parts[1])).padStart(2, '0');
      const d = String(isFormatDDMMYYYY ? parts[0] : parts[2]).padStart(2, '0');
      const normalizedDate = `${y}-${m}-${d}`;

      const key = `${normalizedDate}|${dept}`;

      if (!map.has(key) || item.quantidade > map.get(key).quantidade) {
        map.set(key, { ...item, data: normalizedDate, departamento: dept });
      }
    });
    return Array.from(map.values());
  }, [localAttendance]);

  // 1. Fonte da Verdade Geral (apenas checkboxes da Lista Geral)
  const sourceAttendance = useMemo(() => {
    return cleanAttendance.some((a) => a.departamento === 'Geral')
      ? cleanAttendance.filter((a) => a.departamento === 'Geral')
      : cleanAttendance;
  }, [cleanAttendance]);

  // 2. Dados Diários do Mês Selecionado (Evolução de Frequência)
  const currentMonthData = useMemo(() => {
    return sourceAttendance
      .filter((curr) => {
        const m = Number(curr.data.split('-')[1]) - 1;
        return m === selectedMonthIndex;
      })
      .map((curr) => {
        const d = Number(curr.data.split('-')[2]);
        const y = Number(curr.data.split('-')[0]);
        const dateObj = new Date(y, selectedMonthIndex, d);
        return {
          name: `${String(d).padStart(2, '0')}/${MESES[
            selectedMonthIndex
          ].substring(0, 3)}`,
          presentes: curr.quantidade,
          sortKey: d,
          dayOfWeek: dateObj.getDay(),
        };
      })
      .sort((a, b) => a.sortKey - b.sortKey);
  }, [sourceAttendance, selectedMonthIndex]);

  // 3. Dados Anuais (Comparativo de 12 meses)
  const yearlyData = useMemo(() => {
    return MESES.map((nomeMes, index) => {
      const monthRecords = sourceAttendance.filter((curr) => {
        const m = Number(curr.data.split('-')[1]) - 1;
        return m === index;
      });
      const totalQty = monthRecords.reduce(
        (acc, curr) => acc + curr.quantidade,
        0
      );
      const count = monthRecords.length;
      return {
        name: nomeMes.substring(0, 3).toUpperCase(),
        media: count > 0 ? Number((totalQty / count).toFixed(2)) : 0,
      };
    });
  }, [sourceAttendance]);

  // 4. Performance por Dia da Semana
  const dayOfWeekData = useMemo(() => {
    const days = {
      0: { name: 'Domingo', soma: 0, count: 0 },
      2: { name: 'Terça', soma: 0, count: 0 },
      4: { name: 'Quinta', soma: 0, count: 0 },
    };
    currentMonthData.forEach((d) => {
      if (days[d.dayOfWeek as keyof typeof days]) {
        days[d.dayOfWeek as keyof typeof days].soma += d.presentes;
        days[d.dayOfWeek as keyof typeof days].count += 1;
      }
    });
    return [days[0], days[2], days[4]]
      .map((d) => ({
        name: d.name,
        media: d.count > 0 ? Number((d.soma / d.count).toFixed(2)) : 0,
      }))
      .filter((d) => d.media > 0);
  }, [currentMonthData]);

  // 5. Departamentos Subjacentes (O CÁLCULO EXATO COM DIVISOR UNIVERSAL DO MÊS)
  const deptoAttendanceData = useMemo(() => {
    const onlyDeptos = cleanAttendance.filter(
      (a) => a.departamento !== 'Geral'
    );
    const monthDeptos = onlyDeptos.filter((curr) => {
      const m = Number(curr.data.split('-')[1]) - 1;
      return m === selectedMonthIndex;
    });

    const groups: Record<string, number> = {};
    monthDeptos.forEach((d) => {
      if (!groups[d.departamento]) groups[d.departamento] = 0;
      groups[d.departamento] += d.quantidade;
    });

    // O divisor ABSOLUTO é o número de cultos que ocorreram na Lista Geral no mês
    const totalCultosNoMes = currentMonthData.length || 1;

    return Object.entries(groups)
      .map(([name, soma]) => ({
        name: name.replace('GRUPO: ', '').replace(/[0-9]. /g, ''),
        media: Number((soma / totalCultosNoMes).toFixed(2)),
      }))
      .sort((a, b) => b.media - a.media);
  }, [cleanAttendance, selectedMonthIndex, currentMonthData.length]);

  // KPIs Matemáticos (Com Precisão Máxima)
  const monthAverage =
    currentMonthData.length > 0
      ? Number(
          (
            currentMonthData.reduce((acc, curr) => acc + curr.presentes, 0) /
            currentMonthData.length
          ).toFixed(2)
        )
      : 0;

  const monthPeak =
    currentMonthData.length > 0
      ? Math.max(...currentMonthData.map((d) => d.presentes))
      : 0;

  const totalYearRecords = sourceAttendance.length;
  const yearAverage =
    totalYearRecords > 0
      ? Number(
          (
            sourceAttendance.reduce((acc, curr) => acc + curr.quantidade, 0) /
            totalYearRecords
          ).toFixed(2)
        )
      : 0;

  // Crescimento MoM (Month over Month)
  const prevMonthIndex = selectedMonthIndex === 0 ? 11 : selectedMonthIndex - 1;
  const prevMonthAverage = yearlyData[prevMonthIndex]?.media || 0;
  let growth = 0;
  if (prevMonthAverage > 0) {
    growth = Number(
      (((monthAverage - prevMonthAverage) / prevMonthAverage) * 100).toFixed(2)
    );
  }

  // Smart Insights
  const smartInsight = useMemo(() => {
    if (currentMonthData.length === 0)
      return `Ainda não existem dados de presenças da Lista Geral processados para ${MESES[selectedMonthIndex]}. O sistema aguarda novos registos para gerar análises e insights.`;

    const peakDay =
      currentMonthData.find((d) => d.presentes === monthPeak)?.name || '';
    const trendText =
      growth > 0
        ? `indicando um crescimento de ${fmt(growth)}% face ao mês anterior`
        : growth < 0
        ? `sofrendo uma redução de ${fmt(
            Math.abs(growth)
          )}% face ao mês anterior`
        : 'mantendo-se perfeitamente estável em relação ao último mês';

    let bestDayText = '';
    if (dayOfWeekData.length > 0) {
      const sortedDays = [...dayOfWeekData].sort((a, b) => b.media - a.media);
      if (sortedDays[0]) {
        bestDayText = ` Historicamente, o dia com melhor afluência de público tem sido ao ${sortedDays[0].name}.`;
      }
    }

    return `Em ${MESES[selectedMonthIndex]}, a média congregacional é de ${fmt(
      monthAverage
    )} pessoas por culto, ${trendText}. O pico de público foi registado no dia ${peakDay}, com ${monthPeak} presentes.${bestDayText}`;
  }, [
    currentMonthData,
    growth,
    monthAverage,
    monthPeak,
    selectedMonthIndex,
    dayOfWeekData,
  ]);

  const handleWhatsAppShare = () => {
    const text =
      `📊 *Resumo Analítico IDE - ${MESES[selectedMonthIndex]}*\n\n` +
      `👥 Média por Culto: *${fmt(monthAverage)} pessoas*\n` +
      `🚀 Pico do Mês: *${monthPeak} pessoas*\n` +
      `📈 Tendência: *${
        growth > 0
          ? 'Crescimento 📈 +'
          : growth < 0
          ? 'Redução 📉 '
          : 'Estabilidade ⚖️ '
      }${fmt(growth)}%*\n\n` +
      `_Sistema Integrado IDE_`;
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank'
    );
  };

  // =========================================================================

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      {isLoadingMonth && (
        <div className="absolute inset-0 bg-white/80 z-50 flex flex-col items-center justify-center rounded-xl backdrop-blur-sm">
          <RefreshCcw className="w-10 h-10 text-blue-600 animate-spin mb-3" />
          <p className="text-blue-800 font-bold animate-pulse">
            Sincronizando dados de {MESES[selectedMonthIndex]}...
          </p>
        </div>
      )}

      {/* CABEÇALHO GERAL */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            Painel de Controle
            {isAdmin ? (
              <span className="text-[10px] bg-black text-white px-2 py-0.5 rounded uppercase flex items-center gap-1">
                <ShieldCheck size={10} /> Admin
              </span>
            ) : (
              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                <Users size={10} /> Liderança
              </span>
            )}
          </h1>
          <p className="text-gray-500 text-sm">
            Bem-vindo ao sistema de gestão executiva.
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 items-end md:items-center">
          <div className="relative group">
            <div className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg shadow-sm hover:border-blue-300 transition-colors cursor-pointer">
              <CalendarRange size={16} className="text-blue-600" />
              <select
                value={selectedMonthIndex}
                onChange={(e) => handleMonthChange(Number(e.target.value))}
                className="appearance-none bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 cursor-pointer pr-6 outline-none"
              >
                {MESES.map((mes, index) => (
                  <option key={index} value={index}>
                    {mes} / {today.getFullYear()}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 text-gray-400 pointer-events-none"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => navigate('/relatorios')}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition shadow-sm font-medium text-sm"
            >
              <FileText size={18} />
              <span className="hidden md:inline">Relatórios</span>
            </button>

            <button
              onClick={() => navigate('/membros')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md font-medium text-sm"
            >
              <UserPlus size={18} />
              <span className="hidden md:inline">Novo Membro</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <TabsList>
          <TabTrigger
            icon={LayoutGrid}
            active={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          >
            Visão Geral
          </TabTrigger>
          <TabTrigger
            icon={BarChart3}
            active={activeTab === 'demographics'}
            onClick={() => setActiveTab('demographics')}
          >
            Demografia
          </TabTrigger>
          <TabTrigger
            icon={TrendingUp}
            active={activeTab === 'attendance'}
            onClick={() => setActiveTab('attendance')}
          >
            Frequência Estratégica
          </TabTrigger>
          <TabTrigger
            icon={Cake}
            active={activeTab === 'birthdays'}
            onClick={() => setActiveTab('birthdays')}
          >
            Aniversariantes
          </TabTrigger>
        </TabsList>
        <div className="text-xs text-gray-400 font-medium px-2 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          Dados de: <strong>{MESES[selectedMonthIndex]}</strong>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Membresia Total"
              value={localMembers.length}
              icon={Users}
              color="blue"
              description="Cadastros ativos"
            />
            <StatCard
              title="Liderança Ativa"
              value={leadershipCount}
              icon={UserCheck}
              color="green"
              description={`${Math.round(
                (leadershipCount / localMembers.length) * 100 || 0
              )}% do corpo`}
            />
            <StatCard
              title="Média de Idade"
              value={averageAge}
              icon={Activity}
              color="purple"
              description="Anos"
            />
            <StatCard
              title="Aniversariantes"
              value={birthdays.length}
              icon={Calendar}
              color="orange"
              description={`Mês de ${MESES[selectedMonthIndex]}`}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {isAdmin ? (
              <Card className="p-6 h-[400px]">
                <h3 className="font-bold text-[#0c343d] mb-4">
                  Estrutura Departamental
                </h3>
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie
                      data={deptoData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, value }: any) => {
                        const totalIgreja = localMembers.length || 1;
                        const percent = ((value / totalIgreja) * 100).toFixed(
                          0
                        );
                        return `${name} ${percent}%`;
                      }}
                    >
                      {deptoData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            ) : (
              <Card className="p-6 h-[400px] flex flex-col items-center justify-center text-center bg-gray-50 border-2 border-dashed border-gray-200">
                <ShieldAlert size={48} className="text-gray-300 mb-4" />
                <h3 className="font-bold text-gray-500 text-lg">
                  Visão Macro Restrita
                </h3>
                <p className="text-gray-400 text-sm mt-2 max-w-xs">
                  A comparação departamental é exclusiva para a administração.
                </p>
              </Card>
            )}

            <Card className="p-6 h-[400px]">
              <h3 className="font-bold text-[#0c343d] mb-4 flex items-center gap-2">
                <TrendingUp className="text-[#009c37]" /> Evolução Diária (
                {MESES[selectedMonthIndex]})
              </h3>
              <div className="h-[90%]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={currentMonthData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#eee"
                    />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis
                      allowDecimals={false}
                      width={30}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="presentes"
                      stroke="#0C343D"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#0C343D' }}
                      activeDot={{
                        r: 6,
                        fill: '#134F5C',
                        stroke: '#fff',
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'demographics' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-8 border-l-8 border-yellow-500 bg-yellow-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-yellow-100 rounded-full">
                  <Activity className="w-8 h-8 text-yellow-700" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">
                    Idade Média da Igreja
                  </p>
                  <h2 className="text-5xl font-black text-[#0c343d]">
                    {averageAge}{' '}
                    <span className="text-xl text-gray-400 font-medium">
                      anos
                    </span>
                  </h2>
                  <p className="text-sm text-gray-500 mt-2">
                    Baseado em {validAgesList.length} cadastros válidos.
                  </p>
                </div>
              </div>
            </Card>
            <Card className="p-6 h-[300px]">
              <h3 className="font-bold text-[#0c343d] mb-4">
                Distribuição por Faixa Etária
              </h3>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart
                  data={ageData}
                  layout="vertical"
                  margin={{ left: 10, right: 30 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={100}
                    tick={{ fontSize: 12, fontWeight: 500 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip cursor={{ fill: '#f4f4f5' }} />
                  <Bar
                    dataKey="value"
                    fill="#002776"
                    radius={[0, 4, 4, 0]}
                    barSize={30}
                    label={{ position: 'right', fill: '#666' }}
                  >
                    {ageData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index % 2 === 0 ? '#009c37' : '#002776'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      )}

      {/* ========================================================================================= */}
      {/* --- ABA DE FREQUÊNCIA ESTRATÉGICA --- */}
      {/* ========================================================================================= */}
      {activeTab === 'attendance' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300 print:m-0 print:p-0">
          <div className="flex flex-col md:flex-row justify-between items-center bg-blue-50 p-4 rounded-xl border border-blue-100 gap-4 print:hidden">
            <div>
              <h3 className="font-bold text-blue-900 flex items-center gap-2">
                <Activity size={18} /> Dashboard de Inteligência Congregacional
              </h3>
              <p className="text-xs text-blue-700 mt-1">
                Cálculo algorítmico de precisão (até 2 casas decimais) baseado
                nos Checkboxes reais.
              </p>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <button
                onClick={handleWhatsAppShare}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-green-50 text-green-700 font-bold text-xs rounded-lg border border-green-200 hover:bg-green-100 transition-colors"
              >
                <Share2 size={14} /> WhatsApp
              </button>
              <button
                onClick={() => window.print()}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-gray-800 text-white font-bold text-xs rounded-lg shadow-sm hover:bg-black transition-colors"
              >
                <Printer size={14} /> PDF
              </button>
            </div>
          </div>

          <div className="bg-gradient-to-r from-[#0C343D] to-[#134F5C] rounded-xl p-5 shadow-md flex items-start gap-4 text-white">
            <Lightbulb className="shrink-0 text-yellow-400 mt-1" size={28} />
            <div>
              <h4 className="font-bold text-lg mb-1 tracking-wide">
                Insights da Liderança
              </h4>
              <p className="text-sm opacity-90 leading-relaxed">
                {smartInsight}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-5 border-l-4 border-l-blue-500 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  Média de {MESES[selectedMonthIndex]}
                </p>
                <div className="flex items-end gap-2 mt-1">
                  <h3 className="text-4xl font-black text-gray-800 leading-none">
                    {fmt(monthAverage)}
                  </h3>
                  {prevMonthAverage > 0 && (
                    <span
                      className={`flex items-center text-xs font-bold mb-1 ${
                        growth > 0
                          ? 'text-green-500'
                          : growth < 0
                          ? 'text-red-500'
                          : 'text-gray-400'
                      }`}
                    >
                      {growth > 0 ? (
                        <TrendingUp size={14} className="mr-0.5" />
                      ) : growth < 0 ? (
                        <TrendingDown size={14} className="mr-0.5" />
                      ) : (
                        ''
                      )}
                      {growth > 0 ? '+' : ''}
                      {fmt(growth)}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1.5">
                  {currentMonthData.length} cultos avaliados
                </p>
              </div>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
                <Users size={28} strokeWidth={1.5} />
              </div>
            </Card>
            <Card className="p-5 border-l-4 border-l-emerald-500 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  Pico de Congregação
                </p>
                <h3 className="text-4xl font-black text-gray-800 mt-1 leading-none">
                  {monthPeak}
                </h3>
                <p className="text-xs text-gray-500 mt-1.5">
                  Máximo num único culto
                </p>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                <TrendingUp size={28} strokeWidth={1.5} />
              </div>
            </Card>
            <Card className="p-5 border-l-4 border-l-purple-500 flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  Média Anual (YTD)
                </p>
                <h3 className="text-4xl font-black text-gray-800 mt-1 leading-none">
                  {fmt(yearAverage)}
                </h3>
                <p className="text-xs text-gray-500 mt-1.5">
                  Desempenho histórico {today.getFullYear()}
                </p>
              </div>
              <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
                <BarChart3 size={28} strokeWidth={1.5} />
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0c343d] mb-6 flex items-center gap-2 border-b border-gray-100 pb-3">
                <CalendarDays size={18} className="text-blue-600" /> Curva de
                Frequência Diária
              </h3>
              <div className="h-[250px] w-full">
                {currentMonthData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={currentMonthData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#eee"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#888' }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#888' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '8px',
                          border: 'none',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        }}
                        formatter={(value) => [`${value} Pessoas`, 'Presentes']}
                      />
                      <Line
                        type="monotone"
                        dataKey="presentes"
                        stroke="#0C343D"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#0C343D' }}
                        activeDot={{
                          r: 6,
                          fill: '#134F5C',
                          stroke: '#fff',
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-sm text-gray-400 italic bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <ShieldAlert className="mb-2 opacity-30" size={32} />
                    Aguardando registos para {MESES[selectedMonthIndex]}.
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0c343d] mb-6 flex items-center gap-2 border-b border-gray-100 pb-3">
                <BarChart3 size={18} className="text-emerald-600" /> Comparativo
                Anual de Médias
              </h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={yearlyData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#eee"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#888' }}
                      axisLine={false}
                      tickLine={false}
                      dy={10}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#888' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8f9fa' }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      }}
                      formatter={(val) => [
                        `${fmt(Number(val))} de Média`,
                        'Pessoas',
                      ]}
                    />
                    <Bar
                      dataKey="media"
                      fill="#134F5C"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                    >
                      {yearlyData.map((entry, index) => {
                        const isMax =
                          entry.media ===
                            Math.max(...yearlyData.map((d) => d.media)) &&
                          entry.media > 0;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={isMax ? '#009c37' : '#134F5C'}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0c343d] mb-6 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Activity size={18} className="text-orange-500" /> Desempenho
                por Dia da Semana
              </h3>
              <div className="h-[200px] w-full">
                {dayOfWeekData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dayOfWeekData}
                      layout="vertical"
                      margin={{ top: 0, right: 20, left: -20, bottom: 0 }}
                    >
                      <XAxis type="number" hide />
                      <YAxis
                        dataKey="name"
                        type="category"
                        tick={{
                          fontSize: 12,
                          fill: '#555',
                          fontWeight: 'bold',
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f4f4f5' }}
                        contentStyle={{
                          borderRadius: '8px',
                          border: 'none',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        }}
                        formatter={(val) => [
                          `${fmt(Number(val))} pessoas`,
                          'Média Exata',
                        ]}
                      />
                      <Bar
                        dataKey="media"
                        fill="#FFB74D"
                        radius={[0, 4, 4, 0]}
                        maxBarSize={30}
                        label={{
                          position: 'right',
                          fill: '#0c343d',
                          fontWeight: 'bold',
                          formatter: (val: number) => fmt(val),
                        }}
                      >
                        {dayOfWeekData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={index === 0 ? '#009c37' : '#FFB74D'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-gray-400 italic">
                    Dados insuficientes.
                  </div>
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0c343d] mb-6 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Users size={18} className="text-purple-600" /> Engajamento
                Departamental no Mês
              </h3>
              <div className="h-[200px] w-full">
                {deptoAttendanceData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={deptoAttendanceData}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#eee"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#888' }}
                        axisLine={false}
                        tickLine={false}
                        dy={10}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#888' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f8f9fa' }}
                        contentStyle={{
                          borderRadius: '8px',
                          border: 'none',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        }}
                        formatter={(val) => [
                          `${fmt(Number(val))} Pessoas`,
                          'Média Exata',
                        ]}
                      />
                      <Bar
                        dataKey="media"
                        fill="#8884d8"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                        label={{
                          position: 'top',
                          fill: '#0c343d',
                          fontWeight: 'bold',
                          fontSize: 10,
                          formatter: (val: number) => fmt(val),
                        }}
                      >
                        {deptoAttendanceData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-sm text-gray-400 italic">
                    Sem reuniões departamentais registadas.
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'birthdays' && (
        <div className="animate-in zoom-in-95 duration-300">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-6 pb-4 border-b">
              <h3 className="font-bold text-[#0c343d] flex items-center gap-2 text-lg">
                <Cake className="text-red-500" /> Aniversariantes de{' '}
                {MESES[selectedMonthIndex]}
              </h3>
              <span className="bg-red-100 text-red-700 font-bold px-3 py-1 rounded-full text-xs">
                {birthdays.length} Celebrações
              </span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {birthdays.length === 0 ? (
                <div className="col-span-3 py-12 text-center text-gray-400">
                  <CalendarDays size={48} className="mx-auto mb-2 opacity-20" />
                  <p>Nenhum aniversário registrado neste mês.</p>
                </div>
              ) : (
                birthdays.map((m) => {
                  const cleanDate = m.dataNascimento!.trim();
                  const day = cleanDate.includes('/')
                    ? Number(cleanDate.split('/')[0])
                    : Number(cleanDate.split('-')[2]);
                  const monthName = MESES[selectedMonthIndex]
                    .substring(0, 3)
                    .toUpperCase();

                  let birthYear;
                  if (cleanDate.includes('/'))
                    birthYear = Number(cleanDate.split('/')[2]);
                  else birthYear = Number(cleanDate.split('-')[0]);

                  const turningAge = today.getFullYear() - birthYear;
                  const isToday =
                    day === today.getDate() &&
                    selectedMonthIndex === today.getMonth();

                  return (
                    <div
                      key={m.id}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all hover:shadow-md ${
                        isToday
                          ? 'bg-yellow-50 border-yellow-300 ring-2 ring-yellow-100'
                          : 'bg-white border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <MiniCalendar day={day} month={monthName} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-800 leading-tight">
                            {m.nomeCompleto}
                          </p>
                          {isToday && (
                            <span className="bg-red-500 text-white text-[9px] px-2 py-0.5 rounded animate-pulse font-bold">
                              HOJE
                            </span>
                          )}
                        </div>

                        {m.frequencia && m.frequencia.total > 0 && (
                          <div className="mt-1 w-full">
                            <div className="mb-2">
                              <AttendanceBadge
                                presentes={m.frequencia.presentes}
                                total={m.frequencia.total}
                              />
                            </div>
                            <AttendanceList
                              historico={m.frequencia.historico}
                            />
                          </div>
                        )}

                        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                          <Activity size={12} className="text-green-500" />{' '}
                          Completando{' '}
                          <span className="font-bold text-gray-700">
                            {turningAge} anos
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
