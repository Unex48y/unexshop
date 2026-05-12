import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Cpu, User, Zap, Minimize2, Maximize2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { getAIChatResponse } from '../services/aiService';
import { db } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { Product } from '../types';
import Markdown from 'react-markdown';

interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export function AIChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const location = useLocation();

  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      content: "Protocol initiated. I am UNEX. How can I assist your search through our latest drops today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Detect current product from URL
  const currentProduct = useMemo(() => {
    const match = location.pathname.match(/\/product\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      return products.find(p => p.id === match[1]);
    }
    return null;
  }, [location.pathname, products]);

  useEffect(() => {
    const fetchProducts = async () => {
      const snap = await getDocs(collection(db, 'products'));
      setProducts(snap.docs.map(d => ({ ...d.data(), id: d.id } as Product)));
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    const response = await getAIChatResponse(input, history, products, currentProduct);

    setMessages(prev => [...prev, { role: 'model', content: response || "System error. Signal lost.", timestamp: new Date() }]);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100] font-sans">
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 90 }}
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center justify-center w-16 h-16 bg-black text-white border-2 border-black shadow-[8px_8px_0px_0px_rgba(79,70,229,1)] hover:shadow-none hover:translate-x-1 hover:translate-y-1 transition-all"
            id="ai-trigger"
          >
            <Cpu className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <span className="absolute -top-2 -right-2 bg-indigo-600 text-white text-[8px] font-black px-2 py-0.5 animate-pulse">LIVE AI</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: 1,
              height: isMinimized ? '80px' : '600px',
              width: '400px'
            }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className="bg-white border-4 border-black flex flex-col shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] overflow-hidden max-w-[calc(100vw-2rem)]"
          >
            {/* Header */}
            <div className="bg-black text-white p-4 flex items-center justify-between border-b-4 border-black">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-3 h-3 bg-indigo-500 rounded-full animate-ping" />
                  <div className="absolute inset-0 w-3 h-3 bg-indigo-600 rounded-full" />
                </div>
                <div className="flex flex-col">
                  <span className="font-black uppercase tracking-widest text-[10px]">UNEX</span>
                  {currentProduct && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="text-[7px] text-indigo-400 font-bold uppercase tracking-[0.2em] flex items-center gap-1"
                    >
                      <Zap className="w-2 h-2" /> Target Lock: {currentProduct.name}
                    </motion.span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1 hover:bg-neutral-800 transition-colors"
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Chat Area */}
                <div 
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto p-6 space-y-6 bg-neutral-50 scrollbar-hide"
                >
                  <div className="bg-indigo-50 border border-indigo-200 p-4 mb-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-2">
                      <Zap className="w-3 h-3" /> Security Protocol
                    </p>
                    <p className="text-[10px] text-indigo-400 mt-1 uppercase font-bold">End-to-end signal encryption verified.</p>
                  </div>

                  {messages.map((msg, i) => (
                    <motion.div 
                      initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={i} 
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] space-y-1`}>
                        <div className={`flex items-center gap-2 mb-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                          {msg.role === 'model' ? <Cpu className="w-3 h-3" /> : <User className="w-3 h-3" />}
                          <span className="text-[8px] font-black uppercase tracking-widest text-neutral-400">
                            {msg.role === 'model' ? 'UNEX' : 'Operator'}
                          </span>
                        </div>
                        <div className={`px-4 py-3 border-2 border-black ${
                          msg.role === 'user' 
                          ? 'bg-black text-white shadow-[4px_4px_0px_0px_rgba(79,70,229,1)]' 
                          : 'bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]'
                        }`}>
                          <div className="prose prose-xs prose-invert max-w-none prose-p:leading-relaxed prose-p:m-0 text-sm font-medium">
                            <Markdown>{msg.content}</Markdown>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border-2 border-black px-4 py-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-2">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce [animation-delay:-0.3s]" />
                          <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce [animation-delay:-0.15s]" />
                          <span className="w-1.5 h-1.5 bg-black rounded-full animate-bounce" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] italic">Decrypting...</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <form onSubmit={handleSend} className="p-4 border-t-4 border-black bg-white flex gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Enter query..."
                    className="flex-1 bg-neutral-100 border-2 border-black px-4 py-2 font-black uppercase text-xs tracking-tight outline-none focus:bg-white transition-colors"
                  />
                  <button 
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className="bg-black text-white p-3 border-2 border-black hover:bg-indigo-600 disabled:opacity-50 disabled:bg-neutral-400 transition-all active:translate-y-1 block"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
