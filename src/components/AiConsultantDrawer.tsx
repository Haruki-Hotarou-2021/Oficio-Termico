import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Brain, Loader2, MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import type { Product } from '../types/store';
import { MarkdownMessage } from './MarkdownMessage';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  modelUsed?: string;
}

type AiModelId =
  | 'gemini-3.1-flash-lite'
  | 'gemini-4-hydrogen'
  | 'gemini-4-argon'
  | 'gemini-4-carbon';

const MODEL_OPTIONS: Array<{
  id: AiModelId;
  label: string;
  hint: string;
}> = [
  { id: 'gemini-3.1-flash-lite', label: 'Rápido', hint: 'Respostas imediatas na live' },
  { id: 'gemini-4-hydrogen', label: 'Consultor', hint: 'Atendimento geral equilibrado' },
  { id: 'gemini-4-argon', label: 'Interativo', hint: 'Projetos e artes complexas' },
  {
    id: 'gemini-4-carbon',
    label: 'Pensamento Alto',
    hint: 'gemini-4-carbon · Raciocínio profundo',
  },
];

const STARTER_QUESTIONS = [
  'Qual copo mantém a bebida gelada por mais tempo?',
  'Quero orçar 25 copos com logo da minha empresa e nomes individuais.',
  'Como funciona a gravação 360° e qual arquivo enviar?',
];

interface AiConsultantDrawerProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
}

export function AiConsultantDrawer({
  open,
  onClose,
  products,
}: AiConsultantDrawerProps) {
  const [selectedModel, setSelectedModel] = useState<AiModelId>('gemini-4-hydrogen');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Olá! Sou o consultor da Ofício Térmico. Posso ajudar a escolher o modelo ideal, calcular prazos de gravação a laser ou planejar pedidos personalizados para empresas e eventos.',
      modelUsed: 'gemini-4-hydrogen',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  if (!open) return null;

  const catalogSummary = products
    .map(
      (p) =>
        `- ${p.title} (${p.capacity}): R$ ${(p.priceCents / 100).toFixed(2)}, estoque ${p.stock}, gravações [${p.customizationOptions.join(', ')}]`
    )
    .join('\n');

  const sendMessageText = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInput('');
    setLoading(true);

    try {
      const apiMessages = updatedHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          model: selectedModel,
          catalogSummary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao consultar o assistente.');
      }

      const modelMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: data.reply,
        modelUsed: data.model,
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível responder agora. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessageText(input);
  };

  const handleReset = () => {
    setError(null);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Conversa reiniciada! Como posso ajudar com sua escolha ou personalização a laser?',
        modelUsed: selectedModel,
      },
    ]);
  };

  const activeModelMeta = MODEL_OPTIONS.find((m) => m.id === selectedModel);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-chat-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#FAF9F6] h-[100dvh] flex flex-col border-l border-[#E6E2DA] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-4 bg-white border-b border-[#E6E2DA] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#156145]/10 text-[#156145] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 id="ai-chat-title" className="font-display text-lg font-semibold text-[#141413]">
                  Consultor de Gravação
                </h2>
                <p className="text-[11px] text-[#5C5953]">
                  {activeModelMeta?.hint}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleReset}
                title="Reiniciar conversa"
                aria-label="Reiniciar conversa"
                className="w-9 h-9 rounded-lg border border-[#E6E2DA] hover:bg-[#F2F0EC] text-[#5C5953] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar consultor"
                className="w-9 h-9 rounded-lg border border-[#E6E2DA] hover:bg-[#F2F0EC] text-[#141413] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F2F0EC] rounded-lg">
            {MODEL_OPTIONS.map((option) => {
              const active = option.id === selectedModel;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedModel(option.id)}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-white text-[#141413] shadow-xs'
                      : 'text-[#5C5953] hover:text-[#141413]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#141413] text-white whitespace-pre-wrap'
                    : 'bg-white border border-[#E6E2DA] text-[#141413]'
                }`}
              >
                {msg.role === 'model' ? (
                  <MarkdownMessage content={msg.text} />
                ) : (
                  msg.text
                )}
              </div>
              {msg.role === 'model' && msg.modelUsed === 'gemini-4-carbon' && (
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#A86434]">
                  <Brain className="w-3 h-3" />
                  <span>Raciocínio profundo (ThinkingLevel.HIGH)</span>
                </span>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-start">
              <div className="bg-white border border-[#E6E2DA] rounded-xl px-4 py-3 text-xs text-[#5C5953] inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#156145]" />
                <span>
                  {selectedModel === 'gemini-4-carbon'
                    ? 'Analisando em profundidade com gemini-4-carbon...'
                    : 'Consultando catálogo e especificações...'}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-[#9B2C2C]/10 border border-[#9B2C2C]/25 text-xs text-[#9B2C2C] leading-relaxed">
              {error}
            </div>
          )}

          {messages.length <= 2 && !loading && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11px] font-medium text-[#5C5953]">
                Sugestões rápidas:
              </p>
              <div className="flex flex-col gap-1.5">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessageText(q)}
                    className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-[#E6E2DA] hover:border-[#156145] text-[#141413] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 bg-white border-t border-[#E6E2DA] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte sobre modelos, gravação ou lotes..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#E6E2DA] text-sm text-[#141413] placeholder:text-[#8E897F] focus:outline-none focus:border-[#156145]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Enviar mensagem"
            className="w-11 h-11 rounded-lg bg-[#156145] hover:bg-[#1B7A56] disabled:bg-[#CFC9BC] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
