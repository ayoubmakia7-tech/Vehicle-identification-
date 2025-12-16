

import React, { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (val: string) => void;
  onClear: () => void;
}

export const SearchInput: React.FC<SearchInputProps> = ({ value, onChange, onClear }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="w-full max-w-md mx-auto">
      {/* License Plate Container */}
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 transform transition-all hover:scale-[1.01] duration-300">
        
        {/* Red Header */}
        <div className="bg-red-700 px-6 py-3 flex justify-between items-center relative overflow-hidden">
          {/* Shine effect */}
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-white/10 to-transparent pointer-events-none"></div>
          
          <span className="text-white font-black text-2xl tracking-widest drop-shadow-md" style={{ fontFamily: 'Impact, sans-serif' }}>
            ROYAL
          </span>
          <span className="text-white font-black text-2xl tracking-widest drop-shadow-md" style={{ fontFamily: 'Impact, sans-serif' }}>
            UAE
          </span>
        </div>

        {/* Main White Body */}
        <div className="p-6 bg-slate-50 flex flex-col gap-4 items-center">
          
          {/* Search Field Wrapper */}
          <div className="relative w-full group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className={`w-5 h-5 transition-colors duration-200 ${value ? 'text-red-600' : 'text-slate-300 group-hover:text-slate-400'}`} />
            </div>
            <input
              ref={inputRef}
              type="text"
              className="block w-full pl-10 pr-10 py-3 bg-white border-2 border-slate-200 rounded-lg text-center text-xl font-bold text-slate-800 placeholder-slate-300 focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10 shadow-inner transition-all uppercase tracking-wider"
              placeholder="Enter Vehicle Number..."
              value={value}
              onChange={(e) => onChange(e.target.value)}
              spellCheck={false}
            />
            {value && (
              <button
                onClick={() => {
                  onClear();
                  inputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
              >
                <div className="p-1 rounded-full hover:bg-slate-100 text-slate-300 hover:text-red-500 transition-colors">
                  <X className="w-4 h-4" />
                </div>
              </button>
            )}
          </div>

          {/* Search Button */}
          <button 
             className="w-full bg-gradient-to-b from-red-600 to-red-700 text-white font-bold text-lg py-2 rounded-lg shadow-md hover:from-red-500 hover:to-red-600 active:scale-95 transition-all duration-200 border-b-4 border-red-800 active:border-b-0 active:translate-y-1"
             onClick={() => inputRef.current?.focus()}
          >
            Search
          </button>

        </div>
      </div>

      {/* Signature */}
      <div className="text-center mt-4">
        <p className="text-[10px] text-slate-400 font-medium tracking-[0.2em] uppercase opacity-60">
          AYOUB MAQIA
        </p>
      </div>
    </div>
  );
};
