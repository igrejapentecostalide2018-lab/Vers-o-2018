import { useState, useEffect } from 'react';
import {
  FileText,
  CalendarDays,
  Users,
  Plus,
  X,
  Save,
  FileDown,
  ExternalLink,
  Search,
  RefreshCcw,
  Briefcase,
  CalendarCheck,
  ShieldAlert,
  FileSignature,
  Clock,
} from 'lucide-react';
import { Card, Button, Input } from '../components/UiElements';
import {
  API_URL_REUNIOES,
  type Member,
  type AtaReuniao,
  type EventoAgendado,
} from '../types';

interface ReunioesProps {
  members: Member[];
}

export default function Reunioes({ members }: ReunioesProps) {
  const [view, setView] = useState<'list' | 'create'>('list');
  const [atas, setAtas] = useState<AtaReuniao[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados Base
  const [dataReuniao, setDataReuniao] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFim, setHoraFim] = useState('');
  const [topicos, setTopicos] = useState('');
  const [selectedObreiros, setSelectedObreiros] = useState<string[]>([]);
  const [eventos, setEventos] = useState<EventoAgendado[]>([]);

  // Campos Dinâmicos do Documento Oficial
  const [localReuniao, setLocalReuniao] = useState(
    'Igreja Pentecostal IDE – Sede Nacional'
  );
  const [presidencia, setPresidencia] = useState(
    'Pr. Francisco Richard Laércio Lembo'
  );
  const [secretaria, setSecretaria] = useState('Edson Rodrigues Cardoso');

  // Campos temporários de Eventos
  const [novoEventoNome, setNovoEventoNome] = useState('');
  const [novaDataUnica, setNovaDataUnica] = useState('');
  const [tempDatasEvento, setTempDatasEvento] = useState<string[]>([]);

  useEffect(() => {
    fetchAtas();
  }, []);

  // 🛡️ MOTOR GET: SIMPLE REQUEST + CACHE BUSTER
  const fetchAtas = async () => {
    setLoading(true);
    try {
      // O Timestamp impede que o WebContainer leia o cache corrompido de erros anteriores
      const urlLimpa = `${API_URL_REUNIOES}?t=${new Date().getTime()}`;

      const res = await fetch(urlLimpa); // Sem headers, sem options. Simple Request puro.
      if (!res.ok) throw new Error('Network response was not ok');

      const data = await res.json();
      if (Array.isArray(data)) setAtas(data);
    } catch (e) {
      console.error('Erro de Rede ao buscar Atas. CORS bypass falhou.', e);
    } finally {
      setLoading(false);
    }
  };

  const listaLideranca = members
    .filter(
      (m) =>
        m.departamentos.includes('Obreiros') ||
        [
          'Obreiro',
          'Diácono',
          'Presbítero',
          'Evangelista',
          'Pastor',
          'Missionário',
        ].includes(m.cargo)
    )
    .sort((a, b) => a.nomeCompleto.localeCompare(b.nomeCompleto));

  const filteredLideranca = listaLideranca.filter((m) =>
    m.nomeCompleto.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleObreiro = (nome: string) => {
    setSelectedObreiros((prev) =>
      prev.includes(nome) ? prev.filter((n) => n !== nome) : [...prev, nome]
    );
  };

  // Lógica de Múltiplas Datas
  const handleAddDataTemp = () => {
    if (!novaDataUnica) return;
    setTempDatasEvento((prev) => [...prev, novaDataUnica].sort());
    setNovaDataUnica('');
  };

  const removeDataTemp = (indexToRemove: number) => {
    setTempDatasEvento((prev) => prev.filter((_, i) => i !== indexToRemove));
  };

  const handleConfirmarEvento = () => {
    if (!novoEventoNome || tempDatasEvento.length === 0) {
      return alert(
        'Insira um nome e adicione pelo menos uma data para o evento.'
      );
    }
    const dataFormatada = tempDatasEvento
      .map((d) => d.split('-').reverse().join('/'))
      .join(' e ');
    setEventos([
      ...eventos,
      { nomeEvento: novoEventoNome, dataEvento: dataFormatada },
    ]);
    setNovoEventoNome('');
    setTempDatasEvento([]);
  };

  const removeEvento = (index: number) => {
    setEventos(eventos.filter((_, i) => i !== index));
  };

  // 🛡️ MOTOR POST: SIMPLE REQUEST + READABLE RESPONSE
  const handleSave = async () => {
    if (selectedObreiros.length === 0)
      return alert('⛔ Selecione pelo menos um Obreiro presente.');
    if (!topicos.trim())
      return alert('⛔ Insira os tópicos discutidos na reunião (Pauta).');
    if (!horaInicio || !horaFim)
      return alert('⛔ Insira o horário de Início e Fim da reunião.');

    setIsSaving(true);
    try {
      const payload = {
        action: 'saveAta',
        data: {
          dataReuniao,
          horaInicio,
          horaFim,
          localReuniao,
          presidencia,
          secretaria,
          obreiros: selectedObreiros,
          topicos,
          eventos,
        },
      };

      // Tática: Envio text/plain explícito para leitura imediata da resposta JSON (Sem no-cors).
      const response = await fetch(API_URL_REUNIOES, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });

      const json = await response.json(); // Se der erro aqui, é porque o CORS bloqueou o read.

      if (json.status === 'success') {
        alert(
          '✅ Reunião registrada! O Documento (Ata Oficial) foi gerado no Google Drive com sucesso.'
        );
        setView('list');
        setTopicos('');
        setSelectedObreiros([]);
        setEventos([]);
        setHoraInicio('');
        setHoraFim('');
        fetchAtas(); // Atualização Instantânea! A informação vai e VOLTA!
      } else {
        throw new Error(json.message);
      }
    } catch (e: any) {
      alert(`❌ Falha de Conexão. Verifique o console para detalhes.`);
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  if (view === 'create') {
    return (
      <div className="max-w-6xl mx-auto animate-in slide-in-from-right duration-300 pb-10">
        <div className="flex items-center justify-between mb-6 border-b border-gray-200 pb-4">
          <div>
            <h2 className="text-2xl font-black text-[#0C343D] flex items-center gap-2">
              <FileSignature className="text-purple-600" /> Nova Ata de Reunião
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Gere um documento formatado com campos de assinatura, horários e
              eventos de múltiplos dias.
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => setView('list')}
            disabled={isSaving}
          >
            <X size={18} /> Cancelar
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <Card className="p-5 border-l-4 border-blue-500 h-[750px] flex flex-col">
              <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-4 border-b pb-2">
                <Users size={16} className="text-blue-500" /> Obreiros Presentes
                <span className="ml-auto bg-blue-100 text-blue-800 font-black text-xs px-2 py-0.5 rounded-full">
                  {selectedObreiros.length}
                </span>
              </h3>

              <div className="relative mb-3">
                <Search
                  size={14}
                  className="absolute left-3 top-2.5 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Buscar obreiro..."
                  className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-400 bg-gray-50"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {filteredLideranca.length === 0 ? (
                  <div className="text-center text-xs text-gray-400 py-10">
                    Nenhum obreiro encontrado.
                  </div>
                ) : (
                  filteredLideranca.map((m) => (
                    <label
                      key={m.id}
                      className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                        selectedObreiros.includes(m.nomeCompleto)
                          ? 'bg-blue-50 border-blue-200 shadow-sm'
                          : 'bg-white border-gray-100 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        checked={selectedObreiros.includes(m.nomeCompleto)}
                        onChange={() => toggleObreiro(m.nomeCompleto)}
                      />
                      <div>
                        <p
                          className={`text-sm font-bold leading-none ${
                            selectedObreiros.includes(m.nomeCompleto)
                              ? 'text-blue-800'
                              : 'text-gray-700'
                          }`}
                        >
                          {m.nomeCompleto}
                        </p>
                        <p className="text-[10px] text-gray-500 uppercase mt-1">
                          {m.cargo}
                        </p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <Card className="p-5 border-t-4 border-purple-500">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1">
                  <FileText size={12} /> Configuração de Impressão (Metadados)
                </p>
                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <Input
                    type="date"
                    label="Data Oficial"
                    value={dataReuniao}
                    onChange={(e: any) => setDataReuniao(e.target.value)}
                  />
                  <Input
                    type="time"
                    label="Início da Reunião"
                    value={horaInicio}
                    onChange={(e: any) => setHoraInicio(e.target.value)}
                  />
                  <Input
                    type="time"
                    label="Fim da Reunião"
                    value={horaFim}
                    onChange={(e: any) => setHoraFim(e.target.value)}
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div className="md:col-span-2">
                    <Input
                      type="text"
                      label="Local"
                      value={localReuniao}
                      onChange={(e: any) => setLocalReuniao(e.target.value)}
                    />
                  </div>
                  <Input
                    type="text"
                    label="Presidente da Mesa"
                    value={presidencia}
                    onChange={(e: any) => setPresidencia(e.target.value)}
                  />
                  <Input
                    type="text"
                    label="Secretário da Reunião"
                    value={secretaria}
                    onChange={(e: any) => setSecretaria(e.target.value)}
                  />
                </div>
              </div>

              <div className="mb-6">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-2 flex items-center gap-2">
                  <FileText size={14} /> Pauta, Preâmbulo e Deliberações
                </label>
                <textarea
                  className="w-full p-4 border border-gray-200 rounded-xl bg-gray-50 text-gray-700 outline-none focus:ring-2 focus:ring-purple-200 resize-none min-h-[150px]"
                  placeholder="Escreva detalhadamente os assuntos abordados, as deliberações e diretrizes..."
                  value={topicos}
                  onChange={(e) => setTopicos(e.target.value)}
                ></textarea>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-2 flex items-center gap-2">
                  <CalendarCheck size={14} /> Calendário de Eventos (Suporta
                  múltiplos dias)
                </label>

                <div className="flex flex-col gap-3 mb-4 p-4 bg-white border border-purple-100 rounded-xl shadow-sm">
                  <input
                    type="text"
                    placeholder="Nome do Evento (Ex: Congresso da Mocidade)"
                    className="w-full p-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-purple-300"
                    value={novoEventoNome}
                    onChange={(e) => setNovoEventoNome(e.target.value)}
                  />

                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <input
                        type="date"
                        className="w-full p-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-purple-300"
                        value={novaDataUnica}
                        onChange={(e) => setNovaDataUnica(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      onClick={handleAddDataTemp}
                      className="bg-purple-100 text-purple-700 hover:bg-purple-200 border border-purple-200"
                    >
                      <Plus size={16} className="mr-1" /> Acumular Data
                    </Button>
                  </div>

                  {tempDatasEvento.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-1 p-2 bg-purple-50 rounded-lg">
                      <span className="text-[10px] text-purple-400 font-bold uppercase w-full">
                        Datas acumuladas para este evento:
                      </span>
                      {tempDatasEvento.map((d, i) => (
                        <span
                          key={i}
                          className="flex items-center gap-1 text-xs bg-white text-purple-700 px-2 py-1 rounded-md border border-purple-200 font-bold shadow-sm"
                        >
                          {d.split('-').reverse().join('/')}
                          <X
                            size={12}
                            className="cursor-pointer text-red-400 hover:text-red-600"
                            onClick={() => removeDataTemp(i)}
                          />
                        </span>
                      ))}
                    </div>
                  )}

                  <Button
                    type="button"
                    onClick={handleConfirmarEvento}
                    className="w-full bg-purple-600 text-white mt-1 shadow-sm hover:bg-purple-700"
                  >
                    Confirmar e Adicionar Evento à Ata
                  </Button>
                </div>

                <div className="space-y-2">
                  {eventos.length === 0 && (
                    <div className="text-xs text-gray-400 italic text-center py-2">
                      Nenhum evento oficializado nesta reunião.
                    </div>
                  )}
                  {eventos.map((ev, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center bg-purple-50 p-3 rounded-lg border border-purple-200 shadow-sm"
                    >
                      <div className="flex flex-col">
                        <span className="font-bold text-purple-900 text-sm">
                          {ev.nomeEvento}
                        </span>
                        <span className="text-xs text-purple-700 font-bold mt-1">
                          🗓️ {ev.dataEvento}
                        </span>
                      </div>
                      <button
                        onClick={() => removeEvento(idx)}
                        className="text-red-400 hover:text-red-600 transition-colors p-2 bg-white rounded-md shadow-sm border border-red-100"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                className="bg-[#0C343D] hover:bg-[#134F5C] text-white px-8 py-3 text-lg shadow-lg flex items-center gap-2 transition-all w-full md:w-auto justify-center"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <RefreshCcw className="animate-spin" size={20} />
                ) : (
                  <FileSignature size={20} />
                )}
                {isSaving
                  ? 'Gerando Documento e Assinaturas...'
                  : 'Salvar Reunião & Gerar Ata PDF'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Briefcase className="text-purple-600" /> Gestão de Reuniões e Atas
          </h1>
          <p className="text-sm text-gray-500">
            Histórico de Documentos oficiais gerados pela Liderança.
          </p>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <Button
            variant="outline"
            onClick={fetchAtas}
            className="flex items-center gap-2 flex-1 md:flex-none"
            disabled={loading}
          >
            <RefreshCcw size={16} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button
            onClick={() => setView('create')}
            className="bg-purple-600 hover:bg-purple-700 flex items-center justify-center gap-2 shadow-md flex-1 md:flex-none"
          >
            <Plus size={18} /> Registrar Reunião
          </Button>
        </div>
      </div>

      {loading && atas.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <RefreshCcw className="w-10 h-10 animate-spin mb-4 text-purple-300" />
          <p className="font-medium animate-pulse">
            Sincronizando Atas do Google Drive...
          </p>
        </div>
      ) : atas.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
          <ShieldAlert size={48} className="mx-auto mb-3 text-gray-300" />
          <h3 className="font-bold text-gray-600 mb-1">
            Nenhuma Ata Documentada
          </h3>
          <p className="text-gray-400 text-sm">
            As atas geradas no sistema aparecerão aqui disponíveis para consulta
            e download.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {atas.map((ata) => (
            <Card
              key={ata.id}
              className="p-5 border-t-4 border-t-purple-500 hover:shadow-lg transition-all flex flex-col h-full bg-white"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-black text-[#0C343D] text-lg flex items-center gap-2">
                    <CalendarDays size={16} className="text-purple-500" />
                    Ata:{' '}
                    {ata.dataReuniao
                      ? ata.dataReuniao.split('-').reverse().join('/')
                      : 'N/D'}
                  </h3>
                  <p className="text-[10px] font-bold text-blue-600 mt-1 flex items-center gap-1">
                    <Clock size={12} />{' '}
                    {ata.horaInicio && ata.horaFim
                      ? `${ata.horaInicio} às ${ata.horaFim}`
                      : 'Horário não registrado'}
                  </p>
                  <p className="text-[11px] font-bold text-gray-400 uppercase mt-1 flex items-center gap-1">
                    <Users size={12} />{' '}
                    {Array.isArray(ata.obreiros) ? ata.obreiros.length : 0}{' '}
                    Presentes
                  </p>
                </div>
                <div className="flex gap-1.5 bg-gray-50 p-1 rounded-lg border border-gray-100">
                  <a
                    href={ata.linkPdf}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 bg-white text-red-600 rounded-md hover:bg-red-50 border border-gray-200 transition-colors shadow-sm"
                    title="Baixar PDF para Impressão"
                  >
                    <FileDown size={16} />
                  </a>
                  <a
                    href={ata.linkDoc}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 bg-white text-blue-600 rounded-md hover:bg-blue-50 border border-gray-200 transition-colors shadow-sm"
                    title="Abrir Documento Original"
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 mb-4 flex-1">
                <p className="text-[10px] font-black text-gray-400 uppercase mb-1.5 tracking-wider">
                  Tópicos Discutidos:
                </p>
                <p className="text-sm text-gray-700 line-clamp-3 leading-relaxed">
                  {ata.topicos || (
                    <span className="italic text-gray-400">
                      Sem descrição textual registrada.
                    </span>
                  )}
                </p>
              </div>

              {Array.isArray(ata.eventos) && ata.eventos.length > 0 && (
                <div className="mt-auto pt-3 border-t border-gray-100">
                  <p className="text-[10px] font-black text-purple-400 uppercase mb-2 tracking-wider flex items-center gap-1">
                    <CalendarCheck size={12} /> {ata.eventos.length} Eventos
                    Agendados:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {ata.eventos.map((ev, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-purple-50 text-purple-800 px-2 py-1.5 rounded border border-purple-100 font-bold"
                      >
                        {ev.nomeEvento}{' '}
                        <span className="text-purple-500 font-normal">
                          ({ev.dataEvento})
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
