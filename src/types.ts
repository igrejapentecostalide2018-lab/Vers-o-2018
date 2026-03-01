// --- CONFIGURAÇÃO DE FONTES DE DADOS (DUAL-SOURCE) ---

// 1. Fonte Primária: API V80 (Membros + Ensaios + Varões + Correção Edição)
// [ATUALIZADO] Link da Nova Implantação (V80.0.3)
export const API_URL_CURRENT =
  'https://script.google.com/macros/s/AKfycbyP7MUS4EkXYkcYMhJmHh0PPHehGA6Tp2kzr1vmCKDWdiJTzjLMXHNgEGsX3Cgx92DU/exec';

// 2. Fonte Secundária (Histórico): Dados Legados
// [ATUALIZADO] Link apontando para a versão v8.5 com payloads quantitativos
export const API_URL_HISTORICAL =
  'https://script.google.com/macros/s/AKfycbzWT9vlXAxhL1fkhMT7l3N7cA5fUw51N7AZo6KT78uMm3HmnX3FJqhjf6wTVRgVC2vHAg/exec';

// [NOVA FONTE] 3. Fonte Terciária: Módulo de Reuniões e Atas
// [ATUALIZADO] Link da implantação V3.4 para gestão de documentos e PDF
export const API_URL_REUNIOES =
  'https://script.google.com/macros/s/AKfycbzxO2I1pRGdzr7xK2UkFxx671-Xe5yodBTHM5gkmaHaOkoWDmpfLQ_GPN_Ce6ofbGayNg/exec';

// Fallback de compatibilidade
export const API_URL = API_URL_CURRENT;

// --- TIPAGENS GLOBAIS ---

export const CARGOS = [
  'Membro',
  'Obreiro',
  'Diácono',
  'Presbítero',
  'Evangelista',
  'Pastor',
  'Missionário',
  'Cooperador',
];

export const DEPARTAMENTOS = [
  'Geral',
  'Mocidade',
  'Varões', // [NOVO] Departamento Adicionado
  'Crianças',
  'Círculo de Oração',
  'Obreiros',
  'Banda',
];

export interface Member {
  id: string;
  nomeCompleto: string;
  cargo: string;
  departamentos: string[];
  telefone?: string;
  dataNascimento?: string;
  dataBatismo?: string;

  // [PNR-IF] CAMADA ADITIVA: Dados de Frequência Individual
  frequencia?: {
    presentes: number;
    total: number;
    ultimaPresenca?: string;

    // Histórico detalhado para visualização dia a dia
    historico?: {
      data: string;
      status: boolean;
    }[];
  };
}

export interface SystemUser {
  username: string;
  password?: string;
  nome: string;
  role: 'admin' | 'lider';
  allowedDeptos: string[];
}

export interface AttendanceData {
  data: string;
  departamento: string;
  quantidade: number;
  pregador?: string;
  tipo?: string;
  adultos?: number;
  visitantes?: number;
  criancas?: number;
  adolescentes?: number;
  obreiros?: number;
}

// [MÓDULO ENSAIOS] Interface para o sistema de presença
export interface Rehearsal {
  id: string;
  data: string;
  hora: string;
  departamento: string;
  presentes: string[]; // Lista de nomes (IDs) presentes
  responsavel: string;
}

// [MÓDULO REUNIÕES] Interfaces para o sistema de Atas Documentais
export interface EventoAgendado {
  nomeEvento: string;
  dataEvento: string;
}

export interface AtaReuniao {
  id: string;
  dataReuniao: string;
  horaInicio?: string; // [PNR-IF ADITIVO] Adicionado suporte a horário
  horaFim?: string; // [PNR-IF ADITIVO] Adicionado suporte a horário
  obreiros: string[];
  topicos: string;
  eventos: EventoAgendado[];
  linkDoc: string;
  linkPdf: string;
}
