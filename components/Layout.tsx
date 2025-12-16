
import React from 'react';
import { ShieldCheck, LayoutDashboard, Search as SearchIcon, Sparkles } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentView: 'home' | 'settings';
  onViewChange: (view: 'home' | 'settings') => void;
  onOpenAI: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, currentView, onViewChange, onOpenAI }) => {
  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-900 bg-slate-50">
      <header className="bg-slate-900 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onViewChange('home')}>
            <div className="bg-blue-600 p-2 rounded-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">GateKeeper</h1>
              <p className="text-xs text-slate-400 font-medium tracking-wider uppercase">Security & Identification</p>
            </div>
          </div>
          
          <nav className="flex items-center space-x-2 md:space-x-4">
             <button 
               onClick={() => onViewChange('home')}
               className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                 currentView === 'home' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
               }`}
             >
               <SearchIcon className="w-4 h-4" />
               <span className="hidden md:inline">Search</span>
             </button>

             <button 
               onClick={() => onViewChange('settings')}
               className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                 currentView === 'settings' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
               }`}
             >
               <LayoutDashboard className="w-4 h-4" />
               <span className="hidden md:inline">Database & Stats</span>
             </button>

             <div className="h-6 w-px bg-slate-700 mx-1"></div>

             <button 
               onClick={onOpenAI}
               className="flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-bold bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-500 hover:to-blue-500 shadow-lg transform transition-all hover:scale-105"
             >
               <Sparkles className="w-4 h-4" />
               <span className="hidden md:inline">AI Assistant</span>
             </button>
          </nav>
        </div>
      </header>

      <main className="flex-grow flex flex-col relative">
        {/* Background decorative elements */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
           <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
           <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        </div>
        
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow flex flex-col">
          {children}
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} GateKeeper Security Systems. Authorized Personnel Only.</p>
        </div>
      </footer>
    </div>
  );
};