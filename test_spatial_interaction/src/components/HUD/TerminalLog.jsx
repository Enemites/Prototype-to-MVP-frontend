import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Trash2, Filter, ChevronRight } from 'lucide-react';
import soundEngine from '../../audio/soundEngine';

const SEVERITY_COLORS = {
  INFO: 'text-[#4ae0c0] border-[rgba(74,224,192,0.3)] bg-[rgba(74,224,192,0.1)]',
  WARN: 'text-[#e5b539] border-[rgba(229,181,57,0.3)] bg-[rgba(229,181,57,0.1)]',
  ALERT: 'text-[#f85149] border-[rgba(248,81,73,0.3)] bg-[rgba(248,81,73,0.1)]',
  SUCCESS: 'text-[#4287f5] border-[rgba(66,135,245,0.3)] bg-[rgba(66,135,245,0.1)]',
  EXEC: 'text-[#c9d1d9] border-[rgba(255,255,255,0.3)] bg-[rgba(255,255,255,0.1)]',
};

export default function TerminalLog({ logs = [], onClearLogs }) {
  const [activeFilter, setActiveFilter] = useState('ALL');
  const scrollRef = useRef(null);

  const filteredLogs = logs.filter(log => {
    if (activeFilter === 'ALL') return true;
    return log.type === activeFilter;
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filteredLogs]);

  const handleFilterClick = (filter) => {
    soundEngine.playHoverTick();
    setActiveFilter(filter);
  };

  const handleClear = () => {
    soundEngine.playClick();
    if (onClearLogs) onClearLogs();
  };

  return (
    <div className="tactical-panel flex flex-col w-full h-full min-h-[220px] rounded-sm overflow-hidden" data-testid="terminal-log">
      
      {/* Terminal Bar */}
      <div className="bg-[rgba(0,0,0,0.3)] border-b border-[rgba(255,255,255,0.1)] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <Terminal className="w-3 h-3 text-[#c9d1d9]" />
          <span className="text-micro font-bold text-[#c9d1d9]">
            SYS.CONSOLE
          </span>
          <span className="text-[9px] text-[#8b949e] font-mono">({filteredLogs.length})</span>
        </div>

        {/* Filters & Clear */}
        <div className="flex items-center space-x-1.5">
          <Filter className="w-3 h-3 text-[#8b949e] mr-1" />
          {['ALL', 'INFO', 'EXEC', 'WARN', 'ALERT', 'SUCCESS'].map((filter) => (
            <button
              key={filter}
              onClick={() => handleFilterClick(filter)}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className={`px-1.5 py-0.5 text-[9px] font-mono border rounded-sm transition-colors ${
                activeFilter === filter
                  ? 'bg-[rgba(255,255,255,0.15)] border-[rgba(255,255,255,0.3)] text-[#c9d1d9]'
                  : 'bg-transparent border-[rgba(255,255,255,0.05)] text-[#8b949e] hover:border-[rgba(255,255,255,0.2)]'
              }`}
            >
              {filter}
            </button>
          ))}

          <button
            onClick={handleClear}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="ml-2 px-1.5 py-0.5 text-[9px] font-mono border border-[rgba(248,81,73,0.3)] bg-[rgba(248,81,73,0.1)] text-[#f85149] hover:bg-[rgba(248,81,73,0.2)] rounded-sm flex items-center space-x-1 transition-all"
            title="Clear Console Logs"
          >
            <Trash2 className="w-2.5 h-2.5" />
            <span className="hidden sm:inline">CLR</span>
          </button>
        </div>
      </div>

      {/* Log Output Area */}
      <div
        ref={scrollRef}
        className="flex-1 p-2 font-mono text-[10px] overflow-y-auto space-y-1 bg-transparent scrollbar-thin"
      >
        {filteredLogs.length === 0 ? (
          <div className="text-[#8b949e] text-[10px] py-4 text-center uppercase tracking-widest">
            Awaiting telemetry data...
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-start space-x-2 leading-relaxed hover:bg-[rgba(255,255,255,0.05)] px-1 py-0.5 rounded-sm transition-colors"
            >
              <ChevronRight className="w-2.5 h-2.5 text-[#4ae0c0] shrink-0 mt-0.5" />
              <span className="text-[#8b949e] font-mono text-[9px] shrink-0">
                [{log.timestamp}]
              </span>
              <span
                className={`text-[8px] font-bold px-1 py-px border rounded-sm shrink-0 ${
                  SEVERITY_COLORS[log.type] || SEVERITY_COLORS.INFO
                }`}
              >
                {log.type}
              </span>
              <span className="text-[#c9d1d9] break-words flex-1 leading-tight">{log.message}</span>
            </div>
          ))
        )}

        {/* Blinking Cursor */}
        <div className="flex items-center space-x-1 text-[#4ae0c0] pt-1">
          <ChevronRight className="w-2.5 h-2.5 text-[#4ae0c0]" />
          <span className="animate-pulse font-bold text-xs">_</span>
        </div>
      </div>
    </div>
  );
}
