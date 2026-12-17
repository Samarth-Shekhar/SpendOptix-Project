import React, { useState } from 'react';
import { ArrowRight, Bot, Send, Sparkles, X } from 'lucide-react';
import type {
  DataQualityReport,
  FilteredInventoryProperty,
  InventoryFilterState,
} from '../../types';
import { optixAiProvider, type OptixAiMessage } from '../../services/optixAiEngine';
import { PropertyLogo } from '../brand/PropertyLogo';
import { Button } from '../ui/primitives';

interface OptixAiAssistantProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appliedFilters: InventoryFilterState;
  allLiveProperties: FilteredInventoryProperty[];
  currentMatches: FilteredInventoryProperty[];
  dqReport: DataQualityReport | null;
  onApplySuggestedFilters: (filters: InventoryFilterState) => void;
  onOpenPropertyById: (id: string) => void;
}

const SUGGESTED_PROMPTS = [
  'Find premium video inventory under ₹250 CPM.',
  'Find women aged 25–34 in metro cities.',
  'Compare JioHotstar and ZEE5.',
  'Explain why a property matches my campaign.',
  'Estimate impressions for a ₹10 lakh campaign.',
];

export const OptixAiAssistant: React.FC<OptixAiAssistantProps> = ({
  open,
  onOpenChange,
  appliedFilters,
  allLiveProperties,
  currentMatches,
  dqReport,
  onApplySuggestedFilters,
  onOpenPropertyById,
}) => {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<OptixAiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm Optix AI. I can help you discover inventory, understand audience reach and build media plans.",
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || busy) return;

    const userMsg: OptixAiMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    try {
      const reply = await optixAiProvider.respond(trimmed, {
        appliedFilters,
        allLiveProperties,
        currentMatches,
        dqReport,
      });
      setMessages((prev) => [...prev, reply]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open Optix AI Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 h-11 px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg border border-blue-500 transition-transform hover:scale-[1.02]"
        >
          <Sparkles className="w-4 h-4" />
          <span>Optix AI</span>
        </button>
      )}

      {/* Floating Chat Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Optix AI Media Planning Assistant"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[410px] h-[540px] max-h-[80vh] bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-[#262E3D] bg-slate-50/80 dark:bg-[#1A202C] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Optix AI
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Media Planning Assistant
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 dark:hover:bg-[#252D3C] dark:hover:text-slate-200"
              aria-label="Close Optix AI"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3 py-2.5 whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-800 dark:bg-[#1E2430] dark:text-slate-200 border border-slate-200/60 dark:border-[#2D3648]'
                  }`}
                >
                  {m.content}

                  {/* Structured Property Comparison Card */}
                  {m.comparisonRows && m.comparisonRows.length > 0 && (
                    <div className="mt-2.5 space-y-1.5">
                      {m.comparisonRows.map((row) => (
                        <div
                          key={row.id}
                          className="p-2 rounded-lg bg-white dark:bg-[#161B24] border border-slate-200 dark:border-[#2D3648] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                              <PropertyLogo propertyId={row.id} name={row.name} size="sm" />
                              <span>{row.name}</span>
                            </div>
                            <span className="text-[10px] text-slate-500">{row.confidence}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                            <span>CPM / Floor: {row.cpm} / {row.floorCpm}</span>
                            <span>India MAU: {row.indiaReach}</span>
                            <span>Metros: {row.metroShare}</span>
                            <span>F: {row.femalePct} · 25–34: {row.age25_34}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Apply Filters CTA */}
                  {m.suggestedFilters && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-[#2D3648] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {m.filterLabels?.join(' · ')}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => onApplySuggestedFilters(m.suggestedFilters!)}
                        className="h-7 text-[11px]"
                      >
                        Apply Filters
                        <ArrowRight className="w-3 h-3" />
                      </Button>
                    </div>
                  )}

                  {/* Open Property Detail CTA */}
                  {m.propertyIdToInspect && (
                    <div className="mt-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenPropertyById(m.propertyIdToInspect!)}
                        className="h-7 text-[11px]"
                      >
                        Open Property Drawer
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="text-[11px] text-slate-400 italic">Querying live inventory...</div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="px-3 py-2 border-t border-slate-100 dark:border-[#232A38] bg-slate-50/50 dark:bg-[#131720]">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendPrompt(p)}
                  className="shrink-0 px-2.5 py-1 text-[11px] rounded-lg bg-white dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] text-slate-700 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPrompt(input);
              }}
              className="flex items-center gap-2 mt-1.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Optix AI about reach, CPMs, briefs..."
                className="flex-1 h-8 px-3 text-xs bg-white dark:bg-[#1E2430] border border-slate-200 dark:border-[#2D3648] dark:text-slate-100 rounded-lg focus:outline-none focus:border-blue-500"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!input.trim() || busy}
                className="h-8 px-2.5"
                aria-label="Send message to Optix AI"
              >
                <Send className="w-3.5 h-3.5" />
              </Button>
            </form>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 text-center">
              {optixAiProvider.modeLabel}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
