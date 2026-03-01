import { useState } from 'react';
import {
  Trash2,
  Phone,
  Calendar,
  Droplets,
  Search,
  Edit,
  CreditCard,
  Filter,
  User,
  Shield, // Ícone para representar Obreiros
} from 'lucide-react';
import type { Member } from '../types';

interface MembersTableProps {
  members: Member[];
  onDelete: (id: string) => void;
  onEdit: (member: Member) => void;
  onCard: (member: Member) => void;
}

export default function MembersTable({
  members,
  onDelete,
  onEdit,
  onCard,
}: MembersTableProps) {
  // --- ESTADOS ---
  const [searchTerm, setSearchTerm] = useState('');

  // O filtro agora obedece à regra: TODOS | MEMBROS | OBREIROS
  const [categoryFilter, setCategoryFilter] = useState<
    'TODOS' | 'MEMBROS' | 'OBREIROS'
  >('TODOS');

  // --- LÓGICA DE CÁLCULO (MANTIDA) ---
  const safeDate = (dateStr?: string) => {
    if (!dateStr || dateStr === 'undefined' || dateStr === '') return '-';
    if (dateStr.includes('-')) {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }
    return dateStr;
  };

  const calcYears = (dateStr?: string): string | null => {
    if (!dateStr || dateStr.length < 5) return null;
    const today = new Date();
    let targetDate;
    if (dateStr.includes('/')) {
      const [d, m, y] = dateStr.split('/').map(Number);
      targetDate = new Date(y, m - 1, d);
    } else if (dateStr.includes('-')) {
      const [y, m, d] = dateStr.split('-').map(Number);
      targetDate = new Date(y, m - 1, d);
    } else {
      return null;
    }
    if (isNaN(targetDate.getTime())) return null;
    let years = today.getFullYear() - targetDate.getFullYear();
    const m = today.getMonth() - targetDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < targetDate.getDate())) years--;
    return years >= 0 ? `${years} anos` : null;
  };

  // --- LÓGICA DE FILTRAGEM (ATUALIZADA COM A REGRA) ---
  const filteredMembers = members.filter((member) => {
    const term = searchTerm.toLowerCase();
    const cargo = (member.cargo || 'Membro').toLowerCase();

    // 1. Filtro de Texto (Nome, Cargo Específico, Depto)
    const matchesText =
      member.nomeCompleto.toLowerCase().includes(term) ||
      cargo.includes(term) ||
      member.departamentos.join(' ').toLowerCase().includes(term);

    // 2. Filtro de Categoria (Regra de Negócio)
    let matchesCategory = true;
    if (categoryFilter === 'MEMBROS') {
      matchesCategory = cargo === 'membro';
    } else if (categoryFilter === 'OBREIROS') {
      // Regra: Tudo que NÃO é membro, é Obreiro (Diácono, Pastor, etc)
      matchesCategory = cargo !== 'membro';
    }

    return matchesText && matchesCategory;
  });

  // --- HELPER VISUAL ---
  const getRoleColor = (cargo: string) => {
    const c = cargo.toLowerCase();
    if (c === 'membro') return 'bg-gray-100 text-gray-600 border-gray-200';
    // Destaque para qualquer cargo de liderança
    if (c.includes('pastor'))
      return 'bg-purple-100 text-purple-700 border-purple-200';
    return 'bg-blue-100 text-blue-700 border-blue-200'; // Obreiros, Diáconos, etc.
  };

  if (!members || members.length === 0) {
    return (
      <div className="p-8 text-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
        <p>Nenhum membro encontrado na base de dados.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      {/* BARRA DE FERRAMENTAS */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row gap-4 justify-between">
        {/* Campo de Busca */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-lg bg-gray-50 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            placeholder="Buscar por nome, cargo específico..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filtro Inteligente (Regra de Negócio) */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
              {categoryFilter === 'OBREIROS' ? (
                <Shield size={16} className="text-blue-600" />
              ) : categoryFilter === 'MEMBROS' ? (
                <User size={16} className="text-gray-500" />
              ) : (
                <Filter size={16} className="text-gray-400" />
              )}
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className={`w-full md:w-56 pl-9 pr-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-medium transition-colors ${
                categoryFilter === 'OBREIROS'
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-gray-200'
              }`}
            >
              <option value="TODOS">Todos os Registros</option>
              <option value="MEMBROS">Apenas Membros</option>
              <option value="OBREIROS">Corpo de Obreiros (Liderança)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500 font-bold tracking-wider">
              <tr>
                <th className="p-4">Nome / Cargo</th>
                <th className="p-4">Departamentos</th>
                <th className="p-4 hidden md:table-cell">Idade</th>
                <th className="p-4 hidden md:table-cell">Batismo</th>
                <th className="p-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredMembers.map((member, index) => {
                const idade = calcYears(member.dataNascimento);
                const tempoBatismo = calcYears(member.dataBatismo);

                return (
                  <tr
                    key={member.id || index}
                    className="hover:bg-blue-50/50 transition group"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                          {member.nomeCompleto.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-gray-800 leading-tight">
                            {member.nomeCompleto}
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full border ${getRoleColor(
                              member.cargo || ''
                            )} font-bold mt-1 inline-block`}
                          >
                            {member.cargo || 'Membro'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {member.departamentos &&
                        member.departamentos.length > 0 ? (
                          member.departamentos.map((d) => (
                            <span
                              key={d}
                              className="text-[10px] bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded text-gray-600"
                            >
                              {d}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-400 italic text-xs">
                            Geral
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-4 hidden md:table-cell text-gray-600">
                      {member.dataNascimento &&
                      member.dataNascimento.length > 5 ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-gray-700">
                            <Calendar size={14} className="text-gray-400" />{' '}
                            {idade || '?'}
                          </div>
                          <div className="text-[10px] text-gray-400 ml-5">
                            {safeDate(member.dataNascimento)}
                          </div>
                        </div>
                      ) : (
                        <span className="opacity-30 text-xs">-</span>
                      )}
                    </td>

                    <td className="p-4 hidden md:table-cell text-gray-600">
                      {member.dataBatismo && member.dataBatismo.length > 5 ? (
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-teal-600">
                            <Droplets size={14} className="text-teal-400" />{' '}
                            {tempoBatismo || '?'}
                          </div>
                          <div className="text-[10px] text-gray-400 ml-5">
                            {safeDate(member.dataBatismo)}
                          </div>
                        </div>
                      ) : (
                        <span className="opacity-30 text-xs text-gray-400 italic">
                          Não batizado
                        </span>
                      )}
                    </td>

                    {/* AÇÕES: Botões sempre visíveis */}
                    <td className="p-4">
                      <div className="flex justify-center gap-1">
                        <button
                          onClick={() => onCard(member)}
                          className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition border border-transparent hover:border-blue-200"
                          title="Carteirinha"
                        >
                          <CreditCard size={16} />
                        </button>

                        <button
                          onClick={() => onEdit(member)}
                          className="p-2 text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg transition border border-transparent hover:border-orange-200"
                          title="Editar"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={() => onDelete(member.id)}
                          className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition border border-transparent hover:border-red-200"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>

                        {member.telefone && (
                          <a
                            href={`https://wa.me/55${member.telefone.replace(
                              /\D/g,
                              ''
                            )}`}
                            target="_blank"
                            className="p-2 text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition border border-transparent hover:border-green-200"
                            title="WhatsApp"
                          >
                            <Phone size={16} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-gray-50 text-xs text-gray-500 border-t flex justify-between">
          <span>
            Exibindo <strong>{filteredMembers.length}</strong> registros
          </span>
          <span>Total Geral: {members.length}</span>
        </div>
      </div>
    </div>
  );
}
