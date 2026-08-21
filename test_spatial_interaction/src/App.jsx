import React, { useReducer, useState } from 'react';
import HeaderHUD from './components/HUD/HeaderHUD';
import TerminalLog from './components/HUD/TerminalLog';
import SpatialCanvas from './components/Canvas/SpatialCanvas';
import NodeInspector from './components/HUD/NodeInspector';
import ActionPanel from './components/HUD/ActionPanel';
import PlanOverlay from './components/Modals/PlanOverlay';
import DeployModal from './components/Modals/DeployModal';
import { INITIAL_STATE, spatialReducer } from './types/spatial';
import soundEngine from './audio/soundEngine';

export default function App() {
  const [state, dispatch] = useReducer(spatialReducer, INITIAL_STATE);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [selectedDeployUnit, setSelectedDeployUnit] = useState('Drone Relay Alpha');
  const [laserBeam, setLaserBeam] = useState(null);

  const playerNode = state.nodes.find(n => n.id === (state.selectedNodeId || 'node-player-1')) || state.nodes[0];
  const selectedNode = state.nodes.find(n => n.id === state.selectedNodeId) || null;

  const handleSelectNode = (nodeId) => {
    dispatch({ type: 'SELECT_NODE', payload: nodeId });
  };

  const handleSetActionMode = (mode) => {
    dispatch({ type: 'SET_ACTION_MODE', payload: mode });
    if (mode === 'build_plan') {
      setIsPlanModalOpen(true);
    } else if (mode === 'deploy_node') {
      setIsDeployModalOpen(true);
    }
  };

  const handleCellClick = (pos) => {
    if (state.activeActionMode === 'nav_node') {
      dispatch({
        type: 'NAV_NODE',
        payload: { nodeId: state.selectedNodeId || 'node-player-1', targetPos: pos }
      });
      soundEngine.playClick();
    } else if (state.activeActionMode === 'build_plan') {
      dispatch({
        type: 'ADD_PLAN_WAYPOINT',
        payload: { nodeOrPos: pos }
      });
      soundEngine.playHoverTick();
    } else if (state.activeActionMode === 'deploy_node') {
      dispatch({
        type: 'DEPLOY_NODE',
        payload: { unitType: selectedDeployUnit, targetPos: pos }
      });
      soundEngine.playSuccessChord();
      setIsDeployModalOpen(false);
    } else if (state.activeActionMode === 'execute_operation') {
      const targetNode = state.nodes.find(n => n.gridPos.x === pos.x && n.gridPos.y === pos.y);
      if (targetNode) {
        dispatch({
          type: 'EXECUTE_OPERATION',
          payload: {
            sourceNodeId: state.selectedNodeId || 'node-player-1',
            targetNodeId: targetNode.id
          }
        });
        soundEngine.playTargetLock();

        // Trigger visual laser beam animation overlay
        const srcNode = state.nodes.find(n => n.id === (state.selectedNodeId || 'node-player-1'));
        if (srcNode) {
          setLaserBeam({
            fromPos: srcNode.gridPos,
            toPos: targetNode.gridPos,
            color: targetNode.type === 'enemy' ? '#ff0055' : '#39ff14'
          });
          setTimeout(() => setLaserBeam(null), 850);
        }
      }
    } else {
      // Clear node selection or select empty
      dispatch({ type: 'SELECT_NODE', payload: null });
    }
  };

  const handleExecutePlan = () => {
    dispatch({ type: 'EXECUTE_PLAN' });
    soundEngine.playSuccessChord();
    setIsPlanModalOpen(false);
  };

  const handleClearPlan = () => {
    dispatch({ type: 'CLEAR_PLAN' });
    soundEngine.playClick();
  };

  const handleConfirmDeploy = (unitName) => {
    setSelectedDeployUnit(unitName);
    dispatch({ type: 'SET_ACTION_MODE', payload: 'deploy_node' });
    soundEngine.playTargetLock();
    setIsDeployModalOpen(false);
  };

  const handleEndTurn = () => {
    dispatch({ type: 'END_TURN' });
    soundEngine.playSuccessChord();
  };

  const handleClearLogs = () => {
    dispatch({ type: 'CLEAR_TERMINAL' });
  };

  const handleToggleCrt = () => {
    dispatch({ type: 'TOGGLE_SCANLINES' });
  };

  const handleToggleAudio = () => {
    dispatch({ type: 'TOGGLE_AUDIO' });
  };

  const handleDeselectNode = () => {
    dispatch({ type: 'SELECT_NODE', payload: null });
  };

  return (
    <div className="relative w-screen h-screen bg-tactical-grid text-[#c9d1d9] flex flex-col overflow-hidden select-none">
      
      {/* Full-bleed Spatial Canvas Background */}
      <div className="absolute inset-0 z-0 pointer-events-auto">
        <SpatialCanvas
          nodes={state.nodes}
          paths={state.paths}
          planQueue={state.planQueue}
          selectedNodeId={state.selectedNodeId}
          activeActionMode={state.activeActionMode}
          laserBeam={laserBeam}
          onSelectNode={handleSelectNode}
          onCellClick={handleCellClick}
          onSelectEmpty={handleDeselectNode}
        />
      </div>

      {/* Floating UI Layer */}
      <div className="relative z-10 w-full h-full pointer-events-none flex flex-col">
        
        {/* Header HUD - Top */}
        <div className="pointer-events-auto w-full">
          <HeaderHUD
            scenarioTitle={`OP-CENTER: ${state.currentScenario.toUpperCase().replace('_', ' ')} // SECTOR 7`}
            ap={state.ap}
            maxAp={state.maxAp}
            crtEnabled={state.scanlinesEnabled}
            onToggleCrt={handleToggleCrt}
            onToggleAudio={handleToggleAudio}
          />
        </div>

        {/* Main Interface Area */}
        <div className="flex-1 w-full p-4 flex justify-between overflow-hidden">
          
          {/* Left Side: Empty/Reserved or minimal controls */}
          <div className="w-1/4 h-full flex flex-col justify-end pointer-events-none">
             <div className="pointer-events-auto mb-4">
                <ActionPanel
                  activeActionMode={state.activeActionMode}
                  ap={state.ap}
                  maxAp={state.maxAp}
                  planQueue={state.planQueue}
                  selectedNode={selectedNode}
                  onSetActionMode={handleSetActionMode}
                  onEndTurn={handleEndTurn}
                  onOpenPlanModal={() => setIsPlanModalOpen(true)}
                  onOpenDeployModal={() => setIsDeployModalOpen(true)}
                />
             </div>
          </div>

          {/* Right Side: Data Panels */}
          <div className="w-80 md:w-96 h-full flex flex-col space-y-4 pointer-events-none">
            {/* Node Inspector Side Panel */}
            <div className="flex-1 overflow-hidden pointer-events-auto flex flex-col">
              <NodeInspector
                selectedNode={selectedNode}
                ap={state.ap}
                activeActionMode={state.activeActionMode}
                onSetActionMode={handleSetActionMode}
                onClose={handleDeselectNode}
              />
            </div>

            {/* System Terminal Console */}
            <div className="h-64 pointer-events-auto">
              <TerminalLog logs={state.terminalLogs} onClearLogs={handleClearLogs} />
            </div>
          </div>
          
        </div>
      </div>

      {/* Multi-Screen Tactical Route Plan Overlay Modal */}
      <PlanOverlay
        isOpen={isPlanModalOpen}
        planQueue={state.planQueue}
        playerNode={playerNode}
        ap={state.ap}
        onExecutePlan={handleExecutePlan}
        onClearPlan={handleClearPlan}
        onClose={() => setIsPlanModalOpen(false)}
      />

      {/* Support Unit Deployment Matrix Modal */}
      <DeployModal
        isOpen={isDeployModalOpen}
        ap={state.ap}
        selectedUnitName={selectedDeployUnit}
        onSelectUnit={(unitName) => setSelectedDeployUnit(unitName)}
        onConfirmDeploy={handleConfirmDeploy}
        onClose={() => setIsDeployModalOpen(false)}
      />
    </div>
  );
}
