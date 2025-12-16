import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Sparkles, Send, Zap, BrainCircuit, Loader2, Bot, Volume2, Loader2 as AudioLoader } from 'lucide-react';
import { useVehicle } from '../context/VehicleContext';
import { AIService } from '../services/aiService';
import { TTSService } from '../services/ttsService';
import ReactMarkdown from 'react-markdown';

interface AIAssistantModalProps {
  onClose: () => void;
}

type Message = {
  id: string;
  role: 'user' | 'ai';
  content: string;
  type?: 'quick' | 'deep';
};

const SESSION_STORAGE_KEY = 'gatekeeper_ai_chat_history';

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const savedHistory = sessionStorage.getItem(SESSION_STORAGE_KEY);
      return savedHistory ? JSON.parse(savedHistory) : [
        { id: 'initial-msg', role: 'ai', content: 'Hello! I am your AI Security Assistant. Use "Fast Response" for quick lookups or "Deep Thinking" for complex analysis.', type: 'quick' }
      ];
    } catch {
      return [{ id: 'initial-msg', role: 'ai', content: 'Hello! I am your AI Security Assistant.', type: 'quick' }];
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'quick' | 'deep'>('quick');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { vehicles } = useVehicle();
  
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus Management
  useEffect(() => {
    const previousActiveElement = document.activeElement as HTMLElement;

    // Focus input on open
    if (inputRef.current) {
        inputRef.current.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      // Restore focus
      if (previousActiveElement) {
          previousActiveElement.focus();
      }
    };
  }, [onClose]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages));
    } catch (error) {
      console.warn('Could not save chat history to session storage.', error);
    }
  }, [messages, isLoading, scrollToBottom]);

  const handlePlayAudio = async (messageId: string, text: string) => {
    if (playingAudioId) return;
    setPlayingAudioId(messageId);
    try {
      await TTSService.generateAndPlaySpeech(text);
    } catch (error) {
      console.error("Audio playback failed", error);
      alert("Sorry, audio playback failed.");
    } finally {
      setPlayingAudioId(null);
    }
  };
  
  const handleStreamResponse = async (userText: string, auditMode: boolean) => {
    const aiMessageId = `msg-${Date.now()}-ai`;
    let accumulatedContent = "";

    setMessages(prev => [...prev, { id: aiMessageId, role: 'ai', content: "", type: auditMode ? 'deep' : 'quick' }]);

    const stream = auditMode
      ? AIService.deepAuditStream(vehicles, userText)
      : AIService.quickQueryStream(vehicles, userText);
    
    for await (const chunk of stream) {
        accumulatedContent += chunk;
        setMessages(prev => prev.map(m => m.id === aiMessageId ? { ...m, content: accumulatedContent } : m));
    }
  };

  const handleSend = async () => {
    if (!query.trim() || isLoading) return;
    const userText = query;
    const userMessage: Message = { id: `msg-${Date.now()}`, role: 'user', content: userText };
    setMessages(prev => [...prev, userMessage]);
    setQuery('');
    setIsLoading(true);

    try {
      await handleStreamResponse(userText, mode === 'deep');
    } catch (error) {
      const errorMessage: Message = { id: `msg-${Date.now()}-err`, role: 'ai', content: "Sorry, I encountered an error.", type: mode };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Re-focus input after sending
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const triggerAudit = async () => {
      setMode('deep');
      const auditPrompt = "Run a full security audit on the database summary.";
      const userMessage: Message = { id: `msg-${Date.now()}`, role: 'user', content: auditPrompt };
      setMessages(prev => [...prev, userMessage]);
      setIsLoading(true);
      try {
        await handleStreamResponse(auditPrompt, true);
      } catch (error) {
        const errorMessage: Message = { id: `msg-${Date.now()}-err`, role: 'ai', content: "Audit failed.", type: 'deep' };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-slate-900 bg-opacity-75 transition-opacity" onClick={onClose}></div>
        <section className="absolute inset-y-0 right-0 pl-10 max-w-full flex sm:pl-16">
          <div 
            ref={modalRef}
            className="w-screen max-w-lg transform transition-all ease-in-out duration-500 sm:duration-700 h-full flex flex-col bg-white shadow-2xl"
            tabIndex={-1}
          >
            <div className="px-4 py-6 bg-slate-900 sm:px-6 flex justify-between items-center"><div className="flex items-center gap-3"><div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-lg"><Sparkles className="w-6 h-6 text-white" /></div><div><h2 className="text-lg font-bold text-white">AI Security Assistant</h2><p className="text-xs text-slate-400">Powered by Gemini</p></div></div><button onClick={onClose} className="text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 rounded p-1"><X className="w-6 h-6" /></button></div>
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto items-center"><button onClick={() => setMode('quick')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 ${mode === 'quick' ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'}`}><Zap className="w-3 h-3" />Fast Response</button><button onClick={() => setMode('deep')} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border focus:ring-2 focus:ring-offset-1 focus:ring-purple-500 ${mode === 'deep' ? 'bg-purple-600 text-white border-purple-600 shadow-md' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'}`}><BrainCircuit className="w-3 h-3" />Deep Thinking</button></div>
            <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50 ai-scroll">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                   {msg.role === 'ai' && (<div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 flex-shrink-0 mt-1 ${msg.type === 'deep' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>{msg.type === 'deep' ? <BrainCircuit className="w-4 h-4" /> : <Bot className="w-4 h-4" />}</div>)}
                   <div className={`relative max-w-[85%] rounded-2xl px-5 py-4 text-sm leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-slate-800 text-white rounded-br-none' : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'}`}>
                      <div className="whitespace-pre-wrap font-sans prose prose-sm max-w-none"><ReactMarkdown>{msg.content}</ReactMarkdown></div>
                      {msg.role === 'ai' && msg.type === 'deep' && (<div className="mt-3 pt-2 border-t border-slate-100 text-[10px] uppercase tracking-wider font-bold text-purple-500 flex items-center gap-1"><BrainCircuit className="w-3 h-3" /> Generated with Deep Thinking</div>)}
                      {msg.role === 'ai' && msg.content && (<div className="absolute -bottom-3 -right-3"><button onClick={() => handlePlayAudio(msg.id, msg.content)} disabled={!!playingAudioId} className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-wait transition-colors shadow focus:ring-2 focus:ring-blue-500" title="Read aloud">{playingAudioId === msg.id ? (<AudioLoader className="w-4 h-4 animate-spin" />) : (<Volume2 className="w-4 h-4" />)}</button></div>)}
                   </div>
                </div>
              ))}
              {isLoading && (<div className="flex justify-start"><div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center mr-3 animate-pulse"><Bot className="w-4 h-4 text-slate-500" /></div><div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none px-5 py-4 flex items-center gap-3 text-slate-500 text-sm shadow-sm"><Loader2 className={`w-4 h-4 animate-spin ${mode === 'deep' ? 'text-purple-600' : 'text-blue-600'}`} /><span className="font-medium">{mode === 'deep' ? 'Analyzing...' : 'Processing...'}</span></div></div>)}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-4 bg-white border-t border-slate-200">
              <div className="mb-2 flex justify-center">{mode === 'deep' && (<button onClick={triggerAudit} disabled={isLoading} className="text-xs text-purple-600 hover:text-purple-800 underline font-medium flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-purple-500 rounded"><Sparkles className="w-3 h-3" /> Run Full Security Audit</button>)}</div>
              <div className="relative"><input ref={inputRef} type="text" className={`w-full pl-4 pr-14 py-4 bg-slate-50 border rounded-xl focus:ring-2 focus:outline-none transition-all ${mode === 'deep' ? 'border-purple-200 focus:ring-purple-500 focus:border-purple-500' : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'}`} placeholder={mode === 'deep' ? "Ask a complex question..." : "Enter plate, name, or question..."} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} disabled={isLoading} /><button onClick={handleSend} disabled={!query.trim() || isLoading} className={`absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-lg text-white transition-colors ${mode === 'deep' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-blue-600 hover:bg-blue-700'} disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-offset-1 focus:ring-blue-500`}><Send className="w-4 h-4" /></button></div>
              <div className="mt-2 text-center"><p className="text-[10px] text-slate-400">AI responses can be inaccurate. Verify critical info.</p></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};