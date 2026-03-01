import { useState } from 'react';
import { Trash2, UserPlus, ShieldAlert, Crown, UserCog } from 'lucide-react';
import { Button, Card, Input, Select } from './UiElements';
import { DEPARTAMENTOS, type SystemUser } from '../types';

export default function UserManagement({
  users,
  onAddUser,
  onDeleteUser,
}: {
  users: SystemUser[];
  onAddUser: any;
  onDeleteUser: any;
}) {
  // Estado inicial padrão
  const [newUser, setNewUser] = useState<SystemUser>({
    username: '',
    password: '',
    nome: '',
    role: 'lider',
    allowedDeptos: [],
  });

  // Controle visual do Tipo de Conta (Dropdown)
  const [accountType, setAccountType] = useState('Líder de Departamento');

  const handleAccountTypeChange = (e: any) => {
    const type = e.target.value;
    setAccountType(type);

    if (type === 'Administrador Geral') {
      // Se for Admin, dá acesso total automaticamente
      setNewUser({ ...newUser, role: 'admin', allowedDeptos: ['TODOS'] });
    } else {
      // Se for Líder, reseta para escolher o departamento
      setNewUser({ ...newUser, role: 'lider', allowedDeptos: [] });
    }
  };

  const handleAdd = () => {
    // Validação
    if (!newUser.nome || !newUser.username || !newUser.password) {
      alert('Preencha nome, login e senha.');
      return;
    }

    // Se for líder, obriga a ter departamento. Se for admin, já tem "TODOS".
    if (newUser.role === 'lider' && newUser.allowedDeptos.length === 0) {
      alert('Selecione o departamento para este líder.');
      return;
    }

    const cleanUser = {
      ...newUser,
      username: newUser.username.toLowerCase().trim(),
    };
    onAddUser(cleanUser);

    // Reset do formulário
    setNewUser({
      username: '',
      password: '',
      nome: '',
      role: 'lider',
      allowedDeptos: [],
    });
    setAccountType('Líder de Departamento');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* CARD DE CADASTRO */}
      <Card className="p-6 border-l-4 border-brasil-azul shadow-lg">
        <div className="flex items-center gap-3 mb-6 border-b pb-4">
          <div className="bg-blue-50 p-3 rounded-full">
            {accountType === 'Administrador Geral' ? (
              <Crown className="text-yellow-600 w-6 h-6" />
            ) : (
              <UserCog className="text-brasil-azul w-6 h-6" />
            )}
          </div>
          <div>
            <h3 className="font-bold text-xl text-brasil-azul">
              Gestão de Acessos
            </h3>
            <p className="text-xs text-gray-500">
              Conceda permissões de liderança ou administração.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          <Input
            label="Nome do Usuário"
            placeholder="Ex: Pr. Presidente"
            value={newUser.nome}
            onChange={(e: any) =>
              setNewUser({ ...newUser, nome: e.target.value })
            }
          />

          <Input
            label="Login de Acesso"
            placeholder="Ex: presidente.admin"
            value={newUser.username}
            onChange={(e: any) =>
              setNewUser({ ...newUser, username: e.target.value })
            }
          />

          <Input
            label="Senha"
            type="password"
            value={newUser.password}
            onChange={(e: any) =>
              setNewUser({ ...newUser, password: e.target.value })
            }
          />

          {/* SELETOR DE TIPO DE CONTA */}
          <div className="space-y-1">
            <label className="text-sm font-semibold text-gray-700">
              Tipo de Permissão
            </label>
            <select
              value={accountType}
              onChange={handleAccountTypeChange}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-brasil-azul outline-none bg-white font-medium"
            >
              <option>Líder de Departamento</option>
              <option>Administrador Geral</option>
            </select>
          </div>

          {/* SELETOR DE DEPARTAMENTO (Só aparece se for Líder) */}
          {accountType === 'Líder de Departamento' && (
            <div className="md:col-span-2 animate-in slide-in-from-top-2">
              <Select
                label="Departamento Responsável"
                options={['Selecione...', ...DEPARTAMENTOS]}
                value={newUser.allowedDeptos[0] || ''}
                onChange={(e: any) =>
                  setNewUser({ ...newUser, allowedDeptos: [e.target.value] })
                }
              />
            </div>
          )}

          {/* AVISO DE ADMIN (Só aparece se for Admin) */}
          {accountType === 'Administrador Geral' && (
            <div className="md:col-span-2 bg-yellow-50 p-3 rounded border border-yellow-200 flex items-center gap-2 text-yellow-800 text-xs font-bold animate-in slide-in-from-top-2">
              <ShieldAlert size={16} />
              ATENÇÃO: O Administrador terá acesso total a todos os dados e
              configurações do sistema.
            </div>
          )}
        </div>

        <Button
          className={`mt-6 w-full ${
            accountType === 'Administrador Geral'
              ? 'bg-yellow-600 hover:bg-yellow-700'
              : ''
          }`}
          onClick={handleAdd}
        >
          {accountType === 'Administrador Geral' ? (
            <Crown size={18} />
          ) : (
            <UserPlus size={18} />
          )}
          {accountType === 'Administrador Geral'
            ? ' Criar Administrador'
            : ' Criar Líder'}
        </Button>
      </Card>

      {/* LISTA DE USUÁRIOS */}
      <Card className="overflow-hidden">
        <div className="bg-gray-50 p-4 border-b">
          <h4 className="font-bold text-gray-600 text-sm uppercase tracking-wider">
            Usuários do Sistema
          </h4>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-white text-gray-400 font-medium border-b">
            <tr>
              <th className="p-4">Nome</th>
              <th className="p-4">Login</th>
              <th className="p-4">Nível</th>
              <th className="p-4 text-center">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((u) => (
              <tr key={u.username} className="hover:bg-gray-50 transition">
                <td className="p-4 font-bold text-gray-800 flex items-center gap-2">
                  {u.role === 'admin' && (
                    <Crown size={14} className="text-yellow-500" />
                  )}
                  {u.nome}
                </td>
                <td className="p-4 font-mono text-gray-500 text-xs">
                  {u.username}
                </td>
                <td className="p-4">
                  {u.role === 'admin' ? (
                    <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded text-[10px] font-black uppercase tracking-wide border border-yellow-200">
                      ADMIN MASTER
                    </span>
                  ) : (
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-[10px] font-bold uppercase border border-blue-200">
                      LÍDER: {u.allowedDeptos.join(', ')}
                    </span>
                  )}
                </td>
                <td className="p-4 text-center">
                  {/* Proteção: Não permite deletar o admin principal padrão */}
                  {u.username !== 'admin' && (
                    <button
                      onClick={() => onDeleteUser(u.username)}
                      className="text-gray-400 hover:text-red-600 hover:bg-red-50 p-2 rounded transition"
                      title="Revogar Acesso"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="p-8 text-center text-gray-400 italic">
            Carregando lista de usuários...
          </div>
        )}
      </Card>
    </div>
  );
}
