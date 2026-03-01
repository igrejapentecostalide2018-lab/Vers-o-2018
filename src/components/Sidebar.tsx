import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  LogOut,
  Church,
  ShieldCheck,
  Sun,
  Moon,
  Shield,
  CalendarCheck,
  FileText,
  Music2, // [NOVO] Ícone
  Briefcase, // [PNR-IF] Novo Ícone para Módulo de Reuniões
  Menu, // [RECUPERADO]
  X, // [RECUPERADO]
} from 'lucide-react';
import { Button } from './UiElements';
import type { SystemUser } from '../types';

interface SidebarProps {
  currentUser: SystemUser | null;
  darkMode: boolean;
  setDarkMode: (v: boolean) => void;
  setCurrentUser: (u: SystemUser | null) => void;
  setEditingMember: (m: any) => void;
}

export default function Sidebar({
  currentUser,
  darkMode,
  setDarkMode,
  setCurrentUser,
  setEditingMember,
}: SidebarProps) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false); // [RECUPERADO] Estado do Mobile

  const isActive = (path: string) => location.pathname === path;

  // Fecha o menu ao clicar em um link (Melhoria de UX no mobile)
  const handleLinkClick = () => setIsOpen(false);

  return (
    <>
      {/* [RECUPERADO] BOTÃO MOBILE */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-md text-gray-700 dark:text-gray-200"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-gray-800 border-r dark:border-gray-700 flex flex-col transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:static md:h-screen sticky top-0
        `}
      >
        <div className="p-6 border-b dark:border-gray-700 bg-gradient-to-r from-blue-900 to-blue-800 text-white">
          <h1 className="font-black text-xl flex items-center gap-2">
            <Church size={18} /> IGREJA IDE
          </h1>
          <div className="mt-4 flex items-center gap-3 bg-black/20 p-2 rounded-lg">
            <ShieldCheck size={14} className="text-yellow-400" />
            <div>
              <p className="text-xs font-bold">{currentUser?.nome}</p>
              <p className="text-[9px] uppercase font-bold opacity-70">
                {currentUser?.role === 'admin' ? 'Administrador' : 'Líder'}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <Link to="/" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/') ? 'bg-blue-50 text-blue-700 font-bold' : ''
              }`}
            >
              <LayoutDashboard size={18} /> Dashboard
            </Button>
          </Link>

          <Link to="/membros" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/membros') ? 'bg-blue-50 text-blue-700 font-bold' : ''
              }`}
            >
              <Users size={18} /> Membros
            </Button>
          </Link>

          <Link to="/frequencia" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/frequencia')
                  ? 'bg-blue-50 text-blue-700 font-bold'
                  : ''
              }`}
            >
              <CalendarCheck size={18} /> Frequência
            </Button>
          </Link>

          <Link to="/ensaios" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/ensaios')
                  ? 'bg-purple-50 text-purple-700 font-bold'
                  : ''
              }`}
            >
              <Music2 size={18} /> Ensaios
            </Button>
          </Link>

          {/* [PNR-IF] CAMADA ADITIVA: MÓDULO DE REUNIÕES E ATAS */}
          <Link to="/reunioes" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/reunioes')
                  ? 'bg-purple-50 text-purple-700 font-bold'
                  : ''
              }`}
            >
              <Briefcase size={18} /> Reuniões e Atas
            </Button>
          </Link>

          <Link to="/relatorios" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/relatorios')
                  ? 'bg-blue-50 text-blue-700 font-bold'
                  : ''
              }`}
            >
              <FileText size={18} /> Relatórios
            </Button>
          </Link>

          <Link to="/novo" onClick={handleLinkClick}>
            <Button
              variant="ghost"
              className={`w-full justify-start ${
                isActive('/novo') ? 'bg-blue-50 text-blue-700 font-bold' : ''
              }`}
              onClick={() => {
                setEditingMember(null);
                handleLinkClick();
              }}
            >
              <UserPlus size={18} /> Cadastro
            </Button>
          </Link>

          {currentUser?.role === 'admin' && (
            <Link to="/lideranca" onClick={handleLinkClick}>
              <Button
                variant="ghost"
                className={`w-full justify-start ${
                  isActive('/lideranca')
                    ? 'bg-blue-50 text-blue-700 font-bold'
                    : ''
                }`}
              >
                <Shield size={18} /> Liderança
              </Button>
            </Link>
          )}
        </nav>

        <div className="p-4 border-t space-y-3">
          <Button
            onClick={() => setDarkMode(!darkMode)}
            variant="outline"
            className="w-full text-xs font-bold"
          >
            {darkMode ? <Sun size={14} /> : <Moon size={14} />}
            {darkMode ? ' Claro' : ' Escuro'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setCurrentUser(null)}
            className="w-full bg-red-50 text-red-600 border-none"
          >
            <LogOut size={16} /> Sair
          </Button>
        </div>
      </aside>

      {/* [RECUPERADO] OVERLAY */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
