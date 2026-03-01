import { useState, useEffect } from 'react';
import { CARGOS, DEPARTAMENTOS, type Member, type SystemUser } from '../types';
import { Card, Button, Input, Select, Checkbox } from './UiElements';
import {
  CheckCircle,
  Church,
  Save,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';

interface FormProps {
  onSubmit: (data: any) => void;
  isPublic?: boolean;
  initialData?: Member | null;
  onCancel?: () => void;
  currentUser?: SystemUser | null;
}

export default function MemberForm({
  onSubmit,
  isPublic = false,
  initialData,
  onCancel,
  currentUser,
}: FormProps) {
  const [done, setDone] = useState(false);
  // Inicializa já com Geral para garantir visualização imediata
  const [data, setData] = useState({
    nomeCompleto: '',
    cargo: 'Membro',
    departamentos: ['Geral'],
    telefone: '',
    dataNascimento: '',
    dataBatismo: '',
  });

  const isLeader = currentUser?.role === 'lider';

  // --- REGRA DE TRAVAMENTO (CORE LOGIC) ---
  const isDeptoFixed = (dept: string) => {
    // 1. Geral é fixo para TODOS (Admin, Líder, Público)
    if (dept === 'Geral') return true;

    // 2. Departamento do Líder é fixo para o Líder
    if (isLeader && currentUser?.allowedDeptos.includes(dept)) {
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (initialData) {
      // MODO EDIÇÃO: Garante que Geral esteja presente
      const depts = new Set(initialData.departamentos || []);
      depts.add('Geral');

      // Se for líder, garante que o departamento dele também esteja presente (correção de integridade)
      if (isLeader && currentUser?.allowedDeptos) {
        currentUser.allowedDeptos.forEach((d) => {
          if (d !== 'TODOS') depts.add(d);
        });
      }

      setData({
        nomeCompleto: initialData.nomeCompleto,
        cargo: initialData.cargo,
        departamentos: Array.from(depts),
        telefone: initialData.telefone || '',
        dataNascimento: initialData.dataNascimento || '',
        dataBatismo: initialData.dataBatismo || '',
      });
    } else {
      // MODO NOVO: Configura padrões obrigatórios
      const defaultDeptos = new Set<string>();
      defaultDeptos.add('Geral'); // Obrigatório para todos

      if (isLeader && currentUser?.allowedDeptos) {
        currentUser.allowedDeptos.forEach((d) => {
          if (d !== 'TODOS') defaultDeptos.add(d);
        });
      }

      setData({
        nomeCompleto: '',
        cargo: 'Membro',
        departamentos: Array.from(defaultDeptos),
        telefone: '',
        dataNascimento: '',
        dataBatismo: '',
      });
    }
  }, [initialData, currentUser]);

  const toggleDepto = (depto: string) => {
    // BLOQUEIO GRANULAR: Se for fixo, não permite alterar
    if (isDeptoFixed(depto)) return;

    if (data.departamentos.includes(depto)) {
      setData({
        ...data,
        departamentos: data.departamentos.filter((d) => d !== depto),
      });
    } else {
      setData({ ...data, departamentos: [...data.departamentos, depto] });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // GARANTIA FINAL DE INTEGRIDADE ANTES DO ENVIO
    const deptosFinais = new Set(data.departamentos);
    deptosFinais.add('Geral'); // Rede de segurança

    if (isLeader && currentUser?.allowedDeptos) {
      currentUser.allowedDeptos.forEach((d) => {
        if (d !== 'TODOS') deptosFinais.add(d);
      });
    }

    const finalData = {
      ...data,
      id: initialData?.id,
      departamentos: Array.from(deptosFinais),
    };

    onSubmit(finalData);
    setDone(true);

    // Mantém o comportamento original de reset e feedback
    if (!isPublic) {
      setTimeout(() => {
        setDone(false);
        if (!initialData) {
          // Reset inteligente mantendo os fixos
          const resetSet = new Set<string>();
          resetSet.add('Geral');
          if (isLeader && currentUser?.allowedDeptos) {
            currentUser.allowedDeptos.forEach((d) => {
              if (d !== 'TODOS') resetSet.add(d);
            });
          }

          setData({
            nomeCompleto: '',
            cargo: 'Membro',
            departamentos: Array.from(resetSet),
            telefone: '',
            dataNascimento: '',
            dataBatismo: '',
          });
        }
      }, 2000);
    }
  };

  if (isPublic && done)
    return (
      <Card className="max-w-md mx-auto mt-10 p-8 text-center border-t-4 border-green-600">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="text-green-600 w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-blue-900">Sucesso!</h2>
        <p className="text-gray-500 mt-2">Os dados foram enviados.</p>
        <Button
          variant="outline"
          className="mt-6 w-full"
          onClick={() => setDone(false)}
        >
          Novo Envio
        </Button>
      </Card>
    );

  return (
    <Card
      className={`max-w-2xl mx-auto p-6 ${
        isPublic ? 'mt-4 border-t-4 border-yellow-400' : ''
      }`}
    >
      <div className="mb-6 flex items-center gap-3 border-b pb-4 justify-between">
        <div className="flex items-center gap-3">
          {isPublic && <Church className="text-yellow-500 w-8 h-8" />}
          <div>
            <h2 className="text-xl font-bold text-blue-900">
              {initialData
                ? 'Editando Membro'
                : isPublic
                ? 'Ficha Online'
                : 'Novo Cadastro'}
            </h2>
            {isPublic && (
              <p className="text-sm text-gray-400">Preencha os dados abaixo.</p>
            )}
          </div>
        </div>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            <ArrowLeft size={16} /> Voltar
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* AVISO VISUAL PARA O LÍDER */}
        {isLeader && !initialData && (
          <div className="bg-blue-50 border border-blue-200 rounded p-3 flex items-center gap-2 text-sm text-blue-800">
            <ShieldAlert size={16} />
            <span>
              Cadastro vinculado obrigatóriamente a:{' '}
              <strong>Geral, {currentUser.allowedDeptos.join(', ')}</strong>
            </span>
          </div>
        )}

        <Input
          label="Nome Completo"
          required
          value={data.nomeCompleto}
          onChange={(e: any) =>
            setData({ ...data, nomeCompleto: e.target.value })
          }
          disabled={!!initialData}
        />
        {initialData && (
          <p className="text-[10px] text-red-400 -mt-4 font-bold">
            * O nome é o identificador e não pode ser alterado.
          </p>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <Select
            label="Cargo"
            options={CARGOS}
            value={data.cargo}
            onChange={(e: any) => setData({ ...data, cargo: e.target.value })}
          />
          <Input
            label="WhatsApp"
            placeholder="(00) 00000-0000"
            value={data.telefone}
            onChange={(e: any) =>
              setData({ ...data, telefone: e.target.value })
            }
          />
        </div>

        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border dark:border-gray-700">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-2">
            Departamentos
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {DEPARTAMENTOS.map((dept) => {
              // Verifica se este checkbox específico deve ser travado
              const isFixed = isDeptoFixed(dept);

              return (
                <div
                  key={dept}
                  className={
                    isFixed
                      ? 'opacity-80' // Visual indicando que está fixo mas ativo
                      : ''
                  }
                >
                  <Checkbox
                    label={dept + (isFixed ? ' (Fixo)' : '')}
                    checked={data.departamentos.includes(dept)}
                    onChange={() => toggleDepto(dept)}
                    disabled={isFixed} // Bloqueia o clique nativo do input
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Input
            label="Nascimento"
            type="date"
            value={data.dataNascimento}
            onChange={(e: any) =>
              setData({ ...data, dataNascimento: e.target.value })
            }
          />
          <Input
            label="Batismo"
            type="date"
            value={data.dataBatismo}
            onChange={(e: any) =>
              setData({ ...data, dataBatismo: e.target.value })
            }
          />
        </div>

        <Button className="w-full py-3 text-lg">
          <Save size={18} />{' '}
          {initialData ? 'SALVAR ALTERAÇÕES' : 'CADASTRAR MEMBRO'}
        </Button>
      </form>
    </Card>
  );
}
