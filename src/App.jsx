import { Navigate, Route, Routes } from 'react-router-dom';
import { ArenaStart } from './arena/ArenaStart.jsx';
import { ArenaShell } from './arena/ArenaShell.jsx';
import { SpatialExplorationLab } from './explorations/spatial/SpatialExplorationLab.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<ArenaStart />} />
      <Route path="/arena" element={<ArenaStart />} />
      <Route path="/arena/local" element={<ArenaShell mode="local" />} />
      <Route path="/explore/spatial" element={<SpatialExplorationLab />} />
      <Route path="/arena/:arenaInstanceId" element={<ArenaShell mode="remote" />} />
      <Route path="*" element={<Navigate to="/arena" replace />} />
    </Routes>
  );
}

export default App;
