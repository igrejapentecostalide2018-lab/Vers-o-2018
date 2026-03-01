import { X, User, Church, Printer } from 'lucide-react';
import type { Member } from '../types';

export default function MembershipCard({
  member,
  onClose,
}: {
  member: Member;
  onClose: () => void;
}) {
  // Data de Validade (Ex: 2 anos a partir de hoje)
  const validade = new Date();
  validade.setFullYear(validade.getFullYear() + 2);
  const validadeString = validade.toLocaleDateString('pt-BR', {
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in">
      {/* Estilos de Impressão (Só ativa ao imprimir) */}
      <style>
        {`
          @media print {
            body * { visibility: hidden; }
            #printable-card, #printable-card * { visibility: visible; }
            #printable-card { position: fixed; left: 0; top: 0; width: 100%; height: 100%; margin: 0; padding: 0; display: flex; align-items: center; justify-content: center; background: white; }
            .no-print { display: none !important; }
          }
        `}
      </style>

      <div className="bg-white rounded-2xl overflow-hidden shadow-2xl max-w-sm w-full relative border border-gray-200">
        {/* Botão Fechar (Não sai na impressão) */}
        <button
          onClick={onClose}
          className="no-print absolute top-2 right-2 p-2 bg-black/20 rounded-full hover:bg-black/30 text-white z-20 transition"
        >
          <X size={16} />
        </button>

        {/* --- A CARTEIRINHA (ID para impressão) --- */}
        <div
          id="printable-card"
          className="relative h-[500px] w-full bg-gradient-to-br from-[#002776] to-[#001b52] text-white flex flex-col items-center text-center p-6 border-y-8 border-[#ffdf00]"
        >
          {/* Marca D'água Decorativa */}
          <div className="absolute top-0 left-0 w-full h-40 bg-white/5 skew-y-6 transform -translate-y-20 pointer-events-none"></div>

          {/* Cabeçalho */}
          <div className="flex flex-col items-center mb-6 z-10">
            <Church size={40} className="text-[#ffdf00] mb-2 drop-shadow-md" />
            <h1 className="text-lg font-black uppercase tracking-widest text-[#ffdf00] leading-none">
              IGREJA PENTECOSTAL
            </h1>
            <h1 className="text-3xl font-black uppercase tracking-widest text-white leading-none mt-1">
              IDE
            </h1>
            <p className="text-[9px] uppercase tracking-[0.2em] opacity-70 mt-2 border-t border-white/20 pt-1 w-full text-center">
              Membro Oficial
            </p>
          </div>

          {/* Foto (Placeholder) */}
          <div className="w-28 h-28 bg-gray-100 rounded-full border-4 border-[#ffdf00] flex items-center justify-center mb-4 shadow-xl overflow-hidden z-10">
            <User size={64} className="text-gray-300" />
          </div>

          {/* Dados Principais */}
          <h2 className="text-xl font-bold leading-tight mb-1">
            {member.nomeCompleto}
          </h2>
          <span className="bg-[#009c37] px-3 py-0.5 rounded-sm uppercase text-[10px] font-bold tracking-wider shadow-sm mb-6">
            {member.cargo}
          </span>

          {/* Grid de Informações */}
          <div className="w-full grid grid-cols-2 gap-3 text-left bg-black/20 p-4 rounded-lg border border-white/10">
            <div>
              <p className="text-[8px] uppercase text-[#ffdf00] opacity-80 mb-0.5">
                Departamento
              </p>
              <p className="text-xs font-bold truncate">
                {member.departamentos[0]}
              </p>
            </div>
            <div>
              <p className="text-[8px] uppercase text-[#ffdf00] opacity-80 mb-0.5">
                Data Batismo
              </p>
              <p className="text-xs font-bold">
                {member.dataBatismo || 'Em Processo'}
              </p>
            </div>
            <div>
              <p className="text-[8px] uppercase text-[#ffdf00] opacity-80 mb-0.5">
                Nascimento
              </p>
              <p className="text-xs font-bold">
                {member.dataNascimento || 'Não Inf.'}
              </p>
            </div>
            <div>
              <p className="text-[8px] uppercase text-[#ffdf00] opacity-80 mb-0.5">
                Válido Até
              </p>
              <p className="text-xs font-bold">{validadeString}</p>
            </div>
          </div>

          {/* Rodapé da Carteirinha */}
          <div className="mt-auto opacity-40 text-[8px] uppercase font-mono">
            ID DO SISTEMA: {new Date().getTime().toString().slice(-6)}
          </div>
        </div>

        {/* --- CONTROLES (Não saem na impressão) --- */}
        <div className="no-print p-4 bg-gray-50 text-center border-t">
          <button
            onClick={() => window.print()}
            className="bg-blue-600 text-white font-bold py-3 px-6 rounded-xl hover:bg-blue-700 w-full flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all"
          >
            <Printer size={18} /> IMPRIMIR CARTEIRINHA
          </button>
          <p className="text-xs text-gray-400 mt-2">
            Dica: Nas opções de impressão, ative "Gráficos de Plano de Fundo".
          </p>
        </div>
      </div>
    </div>
  );
}
