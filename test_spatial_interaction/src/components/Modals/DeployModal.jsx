import React from 'react';
import soundEngine from '../../audio/soundEngine';
import {
  PlusCircle,
  Shield,
  Radio,
  Eye,
  Zap,
  X,
  CheckCircle,
  Crosshair
} from 'lucide-react';

export const SUPPORT_UNITS = [
  {
    id: 'unit-drone',
    name: 'Drone Relay Alpha',
    subType: 'Support Relay',
    typeClass: 'Support',
    costAp: 2,
    hp: 50,
    maxHp: 50,
    range: 2,
    defense: 10,
    attack: 15,
    color: '#4ae0c0',
    icon: Radio,
    description: 'Tactical drone relay unit extending signal mesh networks and providing localized field recon.'
  },
  {
    id: 'unit-shield',
    name: 'Firewall Shield Node',
    subType: 'Defense Barrier',
    typeClass: 'Defense',
    costAp: 2,
    hp: 80,
    maxHp: 80,
    range: 1,
    defense: 30,
    attack: 5,
    color: '#4287f5',
    icon: Shield,
    description: 'Reinforced physical/cyber defense barrier designed to absorb incoming threat vector attacks.'
  },
  {
    id: 'unit-probe',
    name: 'Intel Probe Unit',
    subType: 'Recon Scanner',
    typeClass: 'Recon',
    costAp: 2,
    hp: 40,
    maxHp: 40,
    range: 3,
    defense: 5,
    attack: 10,
    color: '#e5b539',
    icon: Eye,
    description: 'Deep-range sensor probe capable of scanning stealth threat nodes and decrypting remote intel.'
  }
];

export default function DeployModal({
  isOpen = false,
  ap = 4,
  selectedUnitName = 'Drone Relay Alpha',
  onSelectUnit,
  onConfirmDeploy,
  onClose
}) {
  if (!isOpen) return null;

  const activeUnit = SUPPORT_UNITS.find(u => u.name === selectedUnitName) || SUPPORT_UNITS[0];

  const handleCardSelect = (unit) => {
    soundEngine.playClick();
    if (onSelectUnit) onSelectUnit(unit.name);
  };

  const handleConfirm = () => {
    soundEngine.playTargetLock();
    if (onConfirmDeploy) onConfirmDeploy(activeUnit.name);
  };

  const handleClose = () => {
    soundEngine.playClick();
    if (onClose) onClose();
  };

  const isApSufficient = ap >= 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(10,12,16,0.6)] backdrop-blur-sm animate-fade-in font-mono select-none"
      data-testid="deploy-modal-dialog"
    >
      <div className="tactical-panel w-full max-w-2xl p-5 flex flex-col space-y-4 border border-[rgba(66,135,245,0.3)] shadow-[0_0_20px_rgba(66,135,245,0.1)]">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.1)] pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-sm bg-[rgba(66,135,245,0.1)] border border-[rgba(66,135,245,0.3)] flex items-center justify-center text-[#4287f5]">
              <PlusCircle className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#c9d1d9] tracking-widest uppercase">
                UNIT DEPLOYMENT
              </h2>
              <p className="text-[9px] text-[#8b949e] tracking-widest uppercase mt-0.5">
                ASSET INSTANTIATION // 2 AP COST
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="p-1 rounded-sm text-[#8b949e] hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Instruction Guidance */}
        <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm text-micro space-y-1">
          <div className="flex items-center space-x-2 text-[#4287f5] font-bold tracking-widest uppercase">
            <Crosshair className="w-3 h-3" />
            <span>DEPLOYMENT PROCEDURE</span>
          </div>
          <p className="text-[#8b949e] leading-relaxed">
            Select an asset blueprint below. Confirm to instantiate via targeting protocol.
          </p>
        </div>

        {/* Unit Blueprint Choice Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SUPPORT_UNITS.map((unit) => {
            const isSelected = unit.name === activeUnit.name;
            const IconComp = unit.icon;

            return (
              <div
                key={unit.id}
                onClick={() => handleCardSelect(unit)}
                onMouseEnter={() => soundEngine.playHoverTick()}
                className={`relative p-3 rounded-sm border cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-3 ${
                  isSelected
                    ? 'bg-[rgba(255,255,255,0.05)]'
                    : 'bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.05)]'
                }`}
                style={{
                  borderColor: isSelected ? unit.color : undefined,
                }}
              >
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-6 h-6 rounded-sm border flex items-center justify-center bg-[rgba(0,0,0,0.3)]"
                      style={{ borderColor: `${unit.color}60`, color: unit.color }}
                    >
                      <IconComp className="w-3 h-3" />
                    </div>
                    <div>
                      <h3 className="text-micro font-bold text-[#c9d1d9] uppercase tracking-wide leading-tight">{unit.name}</h3>
                      <span
                        className="text-[8px] font-bold uppercase tracking-widest"
                        style={{ color: unit.color }}
                      >
                        {unit.subType}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <p className="text-[9px] text-[#8b949e] font-mono leading-relaxed line-clamp-3">
                  {unit.description}
                </p>

                {/* Stats Matrix */}
                <div className="grid grid-cols-3 gap-1 pt-2 text-[8px] font-bold text-center tracking-widest">
                  <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] p-1 rounded-sm">
                    <div className="text-[#8b949e]">HP</div>
                    <div className="text-[#c9d1d9] font-mono">{unit.hp}</div>
                  </div>
                  <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] p-1 rounded-sm">
                    <div className="text-[#8b949e]">RNG</div>
                    <div className="text-[#e5b539] font-mono">{unit.range}</div>
                  </div>
                  <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] p-1 rounded-sm">
                    <div className="text-[#8b949e]">DEF</div>
                    <div className="text-[#4ae0c0] font-mono">{unit.defense}</div>
                  </div>
                </div>

                {/* Selection Checkmark */}
                {isSelected && (
                  <div className="absolute top-2 right-2">
                    <CheckCircle className="w-3 h-3" style={{ color: unit.color }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* AP Check */}
        <div className="p-2 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] rounded-sm flex items-center justify-between">
          <div className="flex items-center space-x-2 text-micro">
            <Zap className="w-3 h-3 text-[#4287f5]" />
            <span className="text-[#8b949e] font-bold tracking-widest">COST:</span>
            <span className="text-[#c9d1d9] font-mono font-bold">2 AP</span>
            <span className="text-[rgba(255,255,255,0.2)]">|</span>
            <span className="text-[#8b949e] tracking-widest">AVAIL:</span>
            <span className={`font-mono font-bold ${isApSufficient ? 'text-[#4ae0c0]' : 'text-[#f85149]'}`}>
              {ap} AP
            </span>
          </div>

          <div className="text-micro font-bold tracking-widest">
            {isApSufficient ? (
              <span className="text-[#4ae0c0]">READY</span>
            ) : (
              <span className="text-[#f85149]">INSUFFICIENT AP</span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[rgba(255,255,255,0.1)]">
          <button
            onClick={handleClose}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="px-4 py-1.5 rounded-sm border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.1)] text-micro font-bold tracking-widest transition-all"
          >
            CANCEL
          </button>

          <button
            onClick={handleConfirm}
            onMouseEnter={() => soundEngine.playHoverTick()}
            disabled={!isApSufficient}
            className={`px-5 py-1.5 rounded-sm border text-micro font-bold tracking-widest flex items-center space-x-2 transition-all ${
              isApSufficient
                ? 'bg-[rgba(66,135,245,0.15)] text-[#4287f5] border-[#4287f5] hover:bg-[rgba(66,135,245,0.25)]'
                : 'bg-transparent border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
            }`}
          >
            <PlusCircle className="w-3 h-3 fill-current" />
            <span>CONFIRM DEPLOYMENT</span>
          </button>
        </div>

      </div>
    </div>
  );
}
