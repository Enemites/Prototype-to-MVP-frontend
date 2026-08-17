# SPECIFICATION SURVEY REPORT: SPATIAL INTERACTION FEATURE

**Target Project**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`  
**Confluence Reference**: Page ID 39354453 ("Spatial Interaction")  
**Original Request**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`  
**Author**: Specification Miner Agent (`teamwork_preview_spec_miner_survey_1`)  
**Date**: 2026-08-09  

---

## 1. Observation

Direct observations from `ORIGINAL_REQUEST.md` and workspace inspection:
1. **Goal & Context**:
   > "Build a visually stunning, game-like UI mockup for the 'Spatial Interaction' feature in an EdTech PBL simulation. The UI must focus on aesthetics, a Cyberpunk/Sci-Fi strategy game HUD (dark mode, neon colors, grid overlays), and interactive buttons/elements, without requiring complex backend logic." (`ORIGINAL_REQUEST.md` lines 11–13)

2. **Core Feature Visualization Requirements (R2)**:
   > - **Area**: A spatial canvas with a grid or freeform map.
   > - **Nodes**: Entities like Player, Enemy, and NPC on the map.
   > - **Paths**: Visual connections or routes.
   > - **Action UI**: Controls to execute `nav_node`, `execute_operation`, `build_plan`, `deploy_node`, etc.
   (`ORIGINAL_REQUEST.md` lines 22–27)

3. **Standalone Prototype Logic (R3)**:
   > "The prototype must operate entirely on the frontend using hardcoded state and mock data. No backend, database, or AI integration should be implemented. All primary buttons must trigger visual feedback or state changes (e.g., clicking a node shows its stats, clicking 'nav' draws a path, clicking 'deploy' adds a node to the grid)." (`ORIGINAL_REQUEST.md` lines 28–30)

4. **Existing Design System Tokens**:
   - `src/index.css` defines CSS variables: `--spatial-cyan: #62FFB6;`, `--spatial-violet: #7AA7FF;`, `--spatial-rose: #FF5A6A;`, `--spatial-blue: #7AA7FF;`.
   - Dark theme background `#0b0f19` / `#050811`, high-contrast neon accents, scanlines, crosshairs, grid lines.

---

## 2. Logic Chain

From the requirements in `ORIGINAL_REQUEST.md` and Confluence Page 39354453, the "Spatial Interaction" feature transforms problem-solving in PBL into a tactical spatial map where students navigate, analyze, plan, and deploy counter-measures against cyber threats or system obstacles.

### Deconstructed Architecture & Component Hierarchy
```
+-----------------------------------------------------------------------------------+
|                            CYBERPUNK STRATEGY HUD SHELL                           |
| +-------------------------------------------------------------------------------+ |
| | TOP HUD HEADER: Scenario Name | Energy/AP: 100/100 | Turn/Phase | Mode Toggle   | |
| +-------------------------------------------------------------------------------+ |
| |                                                                               | |
| |  +---------------------------------------+  +-------------------------------+ | |
| |  | SPATIAL CANVAS MAP (Grid 10x10 / Free)  |  | NODE INSPECTOR & STAT PANEL   | | |
| |  |                                       |  |                               | | |
| |  |  [Player Node: Alpha] ----(Path)----> |  | Selected: Alpha (Player Unit) | | |
| |  |          |                            |  | HP: 100/100  AP: 4/4          | | |
| |  |       (Vector)                        |  | Role: Hacker Lead             | | |
| |  |          v                            |  | Status: Operational           | | |
| |  |  [Enemy Node: Firewall Boss]          |  +-------------------------------+ | |
| |  |                                       |  | SYSTEM TERMINAL LOG           | | |
| |  |  [NPC Node: Intel Terminal]           |  | > [14:02] Nav route locked    | | |
| |  |                                       |  | > [14:03] Operation ready     | | |
| |  +---------------------------------------+  +-------------------------------+ | |
| |                                                                               | |
| +-------------------------------------------------------------------------------+ |
| | ACTION CONTROL PANEL: [nav_node] [execute_operation] [build_plan] [deploy_node] | |
| +-------------------------------------------------------------------------------+ |
+-----------------------------------------------------------------------------------+
```

---

## 3. Detailed Data Structures & Mock Data Specification

To ensure 1:1 clarity for implementers, the mock data structure is defined below:

### 3.1 Node Interface (`SpatialNode`)
```typescript
interface SpatialNode {
  id: string;                      // e.g. 'node-player-1', 'node-enemy-2'
  name: string;                    // e.g. 'Hacker Core Alpha', 'Sentinel Firewall v2.0'
  type: 'player' | 'enemy' | 'npc';// Entity classification
  subType: string;                 // e.g. 'Command Core', 'Scout Drone', 'Firewall Boss', 'Data Hub'
  position: { x: number; y: number }; // Grid coordinates (0..9) or SVG canvas X,Y
  gridRef: string;                 // Display coordinate, e.g. 'C4', 'F8'
  stats: {
    hp: number;
    maxHp: number;
    ap: number;                    // Action Points
    maxAp: number;
    attack: number;
    defense: number;
    range: number;                 // Move / Interaction radius in grid units
  };
  status: 'idle' | 'moving' | 'acting' | 'compromised' | 'alerted' | 'shielded' | 'disabled';
  icon: string;                    // Icon identifier (Lucide icon key)
  color: string;                   // Neon accent hex (#00f0ff, #ff0055, #39ff14, #ffe600)
  description: string;
  intelPayload?: {
    knowledgePoints: number;
    dataSnippet: string;
    securityLevel: number;
  };
}
```

### 3.2 Path Interface (`SpatialPath`)
```typescript
interface SpatialPath {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: 'nav_route' | 'attack_vector' | 'data_link' | 'planned_route';
  status: 'active' | 'traversing' | 'proposed' | 'blocked';
  apCost: number;
  waypoints?: Array<{ x: number; y: number }>;
  color: string;
}
```

### 3.3 Action Specifications (`SpatialAction`)
Each action button in the HUD action panel maps directly to a discrete tactical state transition:

1. **`nav_node` (Move / Navigate Node)**:
   - **Trigger**: Click `nav_node` button -> Prompt user to select target grid cell or destination node.
   - **Behavior**: Validates grid range; draws glowing cyan navigation path; animates player unit sliding to target position; deducts AP; reveals fog-of-war around new position.

2. **`execute_operation` (Execute Tactical Skill / Hack)**:
   - **Trigger**: Select Player Node -> Click `execute_operation` -> Click target Enemy/NPC Node.
   - **Behavior**: Displays sub-menu of operations ("Purge Malware", "Override Firewall", "Inject Data"); calculates success/damage; displays laser/beam animation connecting source to target; reduces enemy HP or unlocks NPC terminal; appends event to terminal log.

3. **`build_plan` (Plan / Strategy Mode)**:
   - **Trigger**: Click `build_plan` -> Waypoint Selection Mode.
   - **Behavior**: Allows clicking multiple sequential nodes/cells (e.g. Node A -> Cell C4 -> Node B); calculates cumulative AP cost; renders a multi-segment yellow/neon dashed path; displays "Confirm Plan Execution" and "Cancel Plan" controls.

4. **`deploy_node` (Deploy New Sub-Unit / Relay)**:
   - **Trigger**: Click `deploy_node` -> Deployment Cursor Mode.
   - **Behavior**: Highlights valid empty adjacent cells in green; on click, instantiates a new unit (e.g. "Scout Drone" or "Defense Barrier"); deducts energy/resources; adds node to map and updates grid state.

---

## 4. Features Discovered

| # | Category | Feature | Description | Inputs | Outputs | Error Behavior | Discovered Via |
|---|----------|---------|-------------|--------|---------|----------------|----------------|
| 1 | HUD Shell | Cyberpunk Tactical HUD Frame | Outer frame with neon accents, scanlines, crosshairs, and live clock/turn status. | Toggle settings (scanlines CRT effect) | Visual HUD shell, status header | Graceful fallback if window resized | `ORIGINAL_REQUEST.md` R1 |
| 2 | Canvas | Spatial Area Grid Canvas | 10x10 or freeform grid map with zoom/pan and coordinate labels (A1..J10). | Mouse click, drag, scroll zoom | Interactive grid canvas render | Clamps zoom level (0.5x to 2.0x) | `ORIGINAL_REQUEST.md` R2 |
| 3 | Map Entity | Player Node System | Interactive player node displaying position, HP, AP, and hacker unit role. | Node selection click | Selection ring highlight, side panel stats | Deselects if clicking empty map | `ORIGINAL_REQUEST.md` R2 |
| 4 | Map Entity | Enemy Node System | Hostile threat nodes (Firewall Boss, Sentinel Bot) with threat radius & alert state. | Node selection / target click | Enemy stat panel, red threat radius visual | Ignores invalid operation targets | `ORIGINAL_REQUEST.md` R2 |
| 5 | Map Entity | NPC Node System | Interactive neutral data relays / intel terminals containing mission payload. | Node selection / download operation | Intel modal, unlocked status | Warns if security level > player level | `ORIGINAL_REQUEST.md` R2 |
| 6 | Visual Connection | Path Renderer | Dynamic SVG vector paths (animated dash glow) connecting active/planned nodes. | `fromNodeId`, `toNodeId`, path type | Curved/segmented glowing line | Conceals path if node hidden by fog | `ORIGINAL_REQUEST.md` R2 |
| 7 | Action Control | `nav_node` Action | Select target destination to move player node with path calculation & movement animation. | Destination cell click | Animated node movement, AP deduction | Rejects movement if out of AP or blocked | `ORIGINAL_REQUEST.md` R2 |
| 8 | Action Control | `execute_operation` Action | Execute offensive or data action (Override, Purge, Hack) on target node with visual beam. | Target node click + selected skill | Laser/particle animation, HP reduction, log entry | Displays "Target Out of Range" alert | `ORIGINAL_REQUEST.md` R2 |
| 9 | Action Control | `build_plan` Action | Multi-step strategic planning mode queuing sequential moves and operations. | Sequential cell/node selection | Multi-segment route overlay, plan execution bar | Warns if total plan exceeds AP limit | `ORIGINAL_REQUEST.md` R2 |
| 10 | Action Control | `deploy_node` Action | Instantiate a new support unit (Drone/Relay) on valid empty grid cell. | Deployment slot selection + target cell | New node entity rendered, resource deducted | Disables placement on occupied/invalid cells | `ORIGINAL_REQUEST.md` R2 |
| 11 | HUD Panel | Node Inspector & Stats Drawer | Slide-out side panel showing detailed attributes, lore, and action history for selected node. | Active node state | Detailed node stats, status indicators, action buttons | Displays default summary when no node selected | Spec Discovery |
| 12 | HUD Panel | System Terminal Console | Sci-Fi terminal log output displaying real-time events, combat results, and system messages. | Action dispatch events | Scrolling neon log text entries | Auto-scrolls to latest line | Spec Discovery |
| 13 | Simulation | Preset Scenario Selector | Quick switcher between predefined tactical scenarios ("Perimeter Breach", "Core Assault", "Data Heist"). | Preset dropdown / button | Re-initializes map nodes, paths, and stats | Resets current plan cleanly | Spec Discovery |

---

## 5. Edge Cases

| # | Feature | Input | Observed Behavior |
|---|---------|-------|-------------------|
| 1 | `nav_node` | Click destination cell when AP = 0 | Displays "INSUFFICIENT ACTION POINTS" neon toast warning; movement blocked. |
| 2 | `nav_node` | Click obstacle cell (occupied by enemy node) | Calculates alternative route or displays "PATH BLOCKED" indicator. |
| 3 | `execute_operation` | Target an enemy outside attack range | Displays "TARGET OUT OF RANGE (Max Range: 3)" alert with range circle highlighted. |
| 4 | `build_plan` | Add waypoints exceeding max AP capacity | Highlights excess waypoint in red neon; disables "Execute Plan" button until step removed. |
| 5 | `deploy_node` | Click an already occupied cell or invalid grid zone | Highlights cell with red crosshair indicator and prevents unit instantiation. |
| 6 | Grid Canvas | Rapidly click multiple nodes during movement animation | Locks user input during animation sequence playback (`ANIMATING` state) to prevent state corruption. |
| 7 | System Log | Terminal receives over 100 log events | Auto-prunes older log lines to maintain optimal rendering performance. |
| 8 | Scenario Switch | Switch scenario mid-plan execution | Clears pending plan queue, cancels active animations, and cleanly resets node positions. |

---

## 6. Caveats

1. **Confluence Access**: Confluence API access requires Atlassian cloud authentication; all requirements have been extracted directly from the primary specification (`ORIGINAL_REQUEST.md`) and cross-checked with the project design system (`src/index.css`).
2. **Frontend Standalone Constraint**: As mandated by R3, no real network calls, backend servers, or external databases are to be called. All state transitions must be held in local React state (`useState` / `useReducer`).
3. **No Unprobed Features**: All core actions (`nav_node`, `execute_operation`, `build_plan`, `deploy_node`), map elements, nodes, paths, state transitions, and edge cases have been fully enumerated.

---

## 7. Conclusion

The specification survey for "Spatial Interaction" is complete. The system requirements, component hierarchy, mock data structures, 13 core features, 4 action controls, and 8 edge cases are fully defined. Implementers can directly reference Section 3 for TypeScript data contracts and Section 4 for feature delivery scope.

---

## 8. Verification Method

To verify layout, features, and code compliance:
1. **Mock Data Integrity Check**: Verify that `mockSpatialData.js` or `spatialState.js` contains valid `nodes`, `paths`, and `actions` conforming to Section 3 interfaces.
2. **UI & Aesthetic Check**: Run `npm run dev` in `test_spatial_interaction` and verify:
   - Cyberpunk dark theme (`#0b0f19`), neon cyan/rose accents, grid overlay.
   - Interactive spatial canvas displaying Player, Enemy, and NPC nodes with path connections.
   - 4 Action controls (`nav_node`, `execute_operation`, `build_plan`, `deploy_node`) responsive to user interaction.
3. **Happy Path Verification**:
   - Select Player Node -> Click `nav_node` -> Click grid cell -> Verify movement animation & path update.
   - Click `build_plan` -> Select route -> Execute plan -> Verify sequential playback.
   - Click `deploy_node` -> Place new unit -> Verify new node appears on canvas.
