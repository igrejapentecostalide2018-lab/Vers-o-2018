// --- CONSTANTE DE CONEXÃO (LINK ATUALIZADO V44) ---
export const API_URL =
  'https://script.google.com/macros/s/AKfycbz_pWUW7jIIpAsCZJU7mfWmLRGzvC4oPTEAX9fchaTenPcVNJTlIWrRWMJb3bZiueHpNw/exec';

export interface Member {
  id: string;
  nomeCompleto: string;
  cargo: string;
  departamentos: string[];
  telefone?: string; // Opcional para evitar erro se faltar na planilha
  dataNascimento?: string; // Opcional
  dataBatismo?: string; // Opcional
  dataCadastro?: string;
}

export interface AttendanceData {
  data: string;
  departamento: string;
  quantidade: number;
}

export interface SystemUser {
  username: string;
  password?: string;
  nome: string;
  role: 'admin' | 'lider';
  allowedDeptos: string[];
}

export const CARGOS = [
  'Membro',
  'Obreiro',
  'Diácono',
  'Presbítero',
  'Evangelista',
  'Missionário',
  'Pastor',
];
export const DEPARTAMENTOS = [
  'Mocidade',
  'Círculo de Oração',
  'Banda',
  'Crianças',
  'Obreiros',
  'Geral',
];
