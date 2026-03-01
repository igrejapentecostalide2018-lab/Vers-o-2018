import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Lock, RefreshCw, ExternalLink, Church } from 'lucide-react';

import MemberForm from './components/MemberForm';
import Dashboard from './components/Dashboard';
import MembersTable from './components/MembersTable';
import UserManagement from './components/UserManagement';
import Toast from './components/Toast';
import MembershipCard from './components/MembershipCard';
import Sidebar from './components/Sidebar';
import { Card, Input, Button } from './components/UiElements';
import Relatorios from './pages/Relatorios';
import Frequencia from './pages/Frequencia';
import Ensaios from './pages/Ensaios';
import Reunioes from './pages/Reunioes'; // [NOVO] Importação do Módulo de Reuniões

import {
  type Member,
  type SystemUser,
  type AttendanceData,
  API_URL_CURRENT,
  API_URL_HISTORICAL,
} from './types';

export default function App() {
  // --- ESTADOS DO SISTEMA ---
  const [members, setMembers] = useState<Member[]>([]);

  // Estados de Frequência (Dual Source)
  const [attendanceQualitative, setAttendanceQualitative] = useState<
    AttendanceData[]
  >([]);
  const [attendanceQuantitative, setAttendanceQuantitative] = useState<
    AttendanceData[]
  >([]);
  const [attendance, setAttendance] = useState<AttendanceData[]>([]);

  const [sysUsers, setSysUsers] = useState<SystemUser[]>([]);
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);

  // --- ESTADOS DE INTERFACE ---
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    type: 'success' | 'error';
  } | null>(null);

  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [cardMember, setCardMember] = useState<Member | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  const showToast = (msg: string, type: 'success' | 'error') =>
    setToast({ msg, type });

  // --- NORMALIZAÇÃO DE DADOS (V8.5 Legacy) ---
  const normalizeQuantitativeData = (data: any[]): AttendanceData[] => {
    if (!Array.isArray(data)) return [];
    return data
      .filter((item) => item !== null && item !== undefined)
      .map((item) => {
        const getVal = (keys: string[]) => {
          for (const k of keys) {
            if (item[k] !== undefined && item[k] !== '') return Number(item[k]);
            const lowerKey = Object.keys(item).find(
              (ik) => ik.toLowerCase() === k.toLowerCase()
            );
            if (
              lowerKey &&
              item[lowerKey] !== undefined &&
              item[lowerKey] !== ''
            )
              return Number(item[lowerKey]);
          }
          return 0;
        };
        const getStr = (keys: string[]) => {
          for (const k of keys) if (item[k]) return String(item[k]);
          return '';
        };
        return {
          data: getStr(['Data', 'data']) || '',
          departamento: 'Geral Executivo',
          quantidade: getVal(['Total', 'quantidade', 'total']),
          adultos: getVal(['Adultos', 'adultos']),
          criancas: getVal(['Crianças', 'criancas', '0-12']),
          adolescentes: getVal(['Adolescentes', 'adolescentes', '13-17']),
          visitantes: getVal(['Visitantes', 'visitantes']),
          obreiros: getVal(['Obreiros', 'obreiros']),
          pregador: getStr(['Pregador', 'pregador']),
          tipo: getStr(['Tipo', 'tipo']) || 'Culto',
        };
      });
  };

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. DADOS ADMINISTRATIVOS
      const fetchAdminData = async () => {
        try {
          const [resMembers, resUsers] = await Promise.all([
            fetch(`${API_URL_CURRENT}?action=getMembers`),
            fetch(`${API_URL_CURRENT}?action=getUsers`),
          ]);
          const dataMembers = await resMembers.json();
          const dataUsers = await resUsers.json();
          setMembers(Array.isArray(dataMembers) ? dataMembers : []);
          if (Array.isArray(dataUsers)) {
            setSysUsers(
              dataUsers.map((u: any) => ({
                ...u,
                username: String(u.username),
                password: String(u.password),
              }))
            );
          }
        } catch (e) {
          console.warn('Erro admin', e);
        }
      };

      // 2. DADOS DE FREQUÊNCIA
      const fetchAttendanceData = async () => {
        try {
          const results = await Promise.allSettled([
            fetch(`${API_URL_CURRENT}?action=getAttendance`),
            fetch(`${API_URL_HISTORICAL}?action=getAttendance`),
          ]);
          let dataQuali = [];
          let dataQuantiRaw: any = [];

          if (results[0].status === 'fulfilled')
            dataQuali = await results[0].value.json();
          if (results[1].status === 'fulfilled')
            dataQuantiRaw = await results[1].value.json();

          let dataQuantiList = [];
          if (dataQuantiRaw && dataQuantiRaw.attendanceRaw)
            dataQuantiList = dataQuantiRaw.attendanceRaw;
          else if (Array.isArray(dataQuantiRaw)) dataQuantiList = dataQuantiRaw;

          setAttendanceQuantitative(normalizeQuantitativeData(dataQuantiList));

          const formattedQualitative = Array.isArray(dataQuali)
            ? dataQuali.map((item: any) => ({
                data: item.data,
                departamento: item.departamento,
                quantidade: Number(item.quantidade) || 0,
                tipo: 'departamento',
              }))
            : [];
          setAttendanceQualitative(formattedQualitative);
          setAttendance(formattedQualitative);
        } catch (e) {
          console.error('Erro freq', e);
        }
      };

      await Promise.all([fetchAdminData(), fetchAttendanceData()]);
    } catch (error) {
      showToast('Conexão instável.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) fetchAllData();
  }, [currentUser, fetchAllData]);

  // --- AÇÕES DO SISTEMA ---

  const handleSaveMember = async (data: any) => {
    const isEdit = !!data.id;
    // [CORREÇÃO] Envia 'updateMember' se for edição
    const action = isEdit ? 'updateMember' : 'saveMember';

    if (isEdit) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === data.id ? { ...data, id: data.nomeCompleto } : m
        )
      );
      setEditingMember(null);
      navigate('/membros');
    } else {
      setMembers((prev) => [...prev, { ...data, id: data.nomeCompleto }]);
    }

    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action, data }),
      });
      showToast('Salvo com sucesso!', 'success');
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao salvar.', 'error');
    }
  };

  const deleteMember = async (id: string) => {
    if (!window.confirm('Confirmar exclusão?')) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'deleteMember', id }),
      });
      showToast('Excluído.', 'success');
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao excluir.', 'error');
    }
  };

  const addUser = async (user: SystemUser) => {
    setSysUsers((prev) => [...prev, user]);
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'saveUser', data: user }),
      });
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao salvar líder.', 'error');
    }
  };

  const deleteUser = async (username: string) => {
    if (!window.confirm('Remover acesso?')) return;
    setSysUsers((prev) => prev.filter((u) => u.username !== username));
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'deleteUser', username }),
      });
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao remover.', 'error');
    }
  };

  const handleLogin = () => {
    if (loginUser.toLowerCase() === 'admin' && loginPass === '27042024') {
      setCurrentUser({
        nome: 'Admin Master',
        username: 'admin',
        role: 'admin',
        allowedDeptos: ['TODOS'],
      });
      return;
    }
    const found = sysUsers.find(
      (u) =>
        String(u.username).toLowerCase().trim() ===
          String(loginUser).toLowerCase().trim() &&
        String(u.password).trim() === loginPass
    );
    if (found) setCurrentUser(found);
    else showToast('Acesso negado.', 'error');
  };

  // --- FILTROS DE VISUALIZAÇÃO ---
  const visibleMembers =
    currentUser?.role === 'admin'
      ? members
      : members.filter((m) =>
          m.departamentos.some((d) => currentUser?.allowedDeptos.includes(d))
        );

  const visibleAttendance =
    currentUser?.role === 'admin'
      ? attendance
      : attendance.filter((a) =>
          currentUser?.allowedDeptos.includes(a.departamento)
        );

  // --- RENDERIZAÇÃO (LOGIN) ---
  if (!currentUser && window.location.pathname !== '/auto-cadastro') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-green-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center shadow-2xl bg-white/95 border-none">
          <div className="mb-6 flex justify-center">
            <div className="bg-blue-600 p-5 rounded-full text-white">
              <Lock className="w-8 h-8" />
            </div>
          </div>
          <h1 className="text-3xl font-black text-gray-800">SISTEMA IDE</h1>
          <div className="space-y-4 mt-8 text-left">
            <Input
              placeholder="Usuário"
              value={loginUser}
              onChange={(e: any) => setLoginUser(e.target.value)}
              className="py-3"
            />
            <Input
              type="password"
              placeholder="Senha"
              value={loginPass}
              onChange={(e: any) => setLoginPass(e.target.value)}
              className="py-3"
            />
            <Button
              onClick={handleLogin}
              className="w-full py-4 bg-blue-700 hover:bg-black transition-all"
              disabled={loading}
            >
              ACESSAR SISTEMA
            </Button>
            <div className="text-xs font-bold text-center text-gray-400 uppercase tracking-widest mt-4">
              {loading ? (
                <>
                  <RefreshCw size={12} className="inline animate-spin" />{' '}
                  Conectando Bases...
                </>
              ) : (
                `Base: ${sysUsers.length} Usuários`
              )}
            </div>
          </div>
          <div className="mt-6 pt-6 border-t">
            <Link
              to="/auto-cadastro"
              className="text-sm text-blue-600 font-bold flex justify-center gap-2"
            >
              <ExternalLink size={14} /> Ficha de Auto-Cadastro
            </Link>
          </div>
        </Card>
        {toast && (
          <Toast
            message={toast.msg}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    );
  }

  // --- RENDERIZAÇÃO (LAYOUT PRINCIPAL) ---
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 dark:bg-gray-900 transition-colors">
      <Sidebar
        currentUser={currentUser}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        setCurrentUser={setCurrentUser}
        setEditingMember={setEditingMember}
      />

      <main className="flex-1 p-4 md:p-8 overflow-auto h-screen">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                members={visibleMembers}
                attendance={visibleAttendance}
                userRole={currentUser.role}
              />
            }
          />

          <Route
            path="/relatorios"
            element={
              <Relatorios
                members={visibleMembers}
                attendanceQualitative={attendanceQualitative}
                attendanceQuantitative={attendanceQuantitative}
                userRole={currentUser.role}
                allowedDeptos={currentUser.allowedDeptos}
              />
            }
          />

          <Route
            path="/frequencia"
            element={<Frequencia user={currentUser} />}
          />

          <Route
            path="/ensaios"
            element={<Ensaios user={currentUser} members={members} />}
          />

          {/* [PNR-IF] CAMADA ADITIVA: ROTA DE REUNIÕES E ATAS */}
          <Route path="/reunioes" element={<Reunioes members={members} />} />

          <Route
            path="/novo"
            element={
              <MemberForm
                onSubmit={handleSaveMember}
                initialData={editingMember}
                currentUser={currentUser}
                onCancel={() => {
                  setEditingMember(null);
                  navigate('/membros');
                }}
              />
            }
          />

          <Route
            path="/membros"
            element={
              <MembersTable
                members={visibleMembers}
                onDelete={deleteMember}
                onEdit={(m) => {
                  setEditingMember(m);
                  navigate('/novo');
                }}
                onCard={(m) => setCardMember(m)}
              />
            }
          />

          {currentUser?.role === 'admin' && (
            <Route
              path="/lideranca"
              element={
                <UserManagement
                  users={sysUsers}
                  onAddUser={addUser}
                  onDeleteUser={deleteUser}
                />
              }
            />
          )}

          <Route
            path="/auto-cadastro"
            element={
              <div className="flex justify-center p-4">
                <Card className="max-w-md w-full p-8 text-center border-t-4 border-blue-600 shadow-xl">
                  <Church className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                  <h1 className="text-2xl font-black text-blue-800 uppercase">
                    Ficha Digital
                  </h1>
                  <MemberForm onSubmit={handleSaveMember} isPublic={true} />
                </Card>
              </div>
            }
          />
        </Routes>
      </main>

      {toast && (
        <Toast
          message={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      {cardMember && (
        <MembershipCard
          member={cardMember}
          onClose={() => setCardMember(null)}
        />
      )}
    </div>
  );
}
