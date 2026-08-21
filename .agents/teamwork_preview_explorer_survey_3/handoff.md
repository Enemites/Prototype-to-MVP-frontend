# Cyberpunk / Sci-Fi Strategy Game HUD — Visual Interaction & UX Specification Report

> **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_explorer_survey_3`  
> **Target Project**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`  
> **Author**: Explorer Survey Agent 3 (Teamwork Explorer)  
> **Status**: Completed Specification & Handoff  

---

## Executive Summary & Design Read

> **Design Read**: Reading this as a **Cyberpunk / Sci-Fi Strategy Game HUD** for an EdTech Spatial Interaction Simulation. A high-tech dark mode aesthetic (`#0b0f19` obsidian canvas), ultra-saturated neon accents (Cyan `#00f0ff`, Magenta `#ff0055`, Bio-Green `#39ff14`, Tactical Amber `#ffe600`), chamfered sci-fi panel frames, vector spatial node graph, procedural Web Audio sound feedback, and real-time state telemetry.

This report delivers the complete visual design system, UI/UX architecture, component hierarchy, Web Audio synthesis rules, and screen-by-screen happy-path interaction flow for the **Spatial Interaction** module prototype.

---

## 1. Observation

### 1.1 Direct Requirements & Target Scope
- **Source Context**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Key Deliverables**:
  1. Complete Cyberpunk/Sci-Fi strategy game HUD design system.
  2. Dark mode palette, scanlines, grid overlays, glow effects, futuristic chamfered borders/corner brackets, tactical node icons, vector path lines with animated packet flow.
  3. Synthesized sound and visual feedback mechanisms (zero external asset dependency).
  4. Action panel layout (`build_plan`, `nav_node`, `deploy_node`, `execute_operation`) and node stat panels.
  5. Detailed screen-by-screen user interaction flow for happy-path (`Player Node` -> `build_plan` -> `Destination Node` -> `Path Line` -> `execute_operation` -> `Animations & Stat Updates`).

---

## 2. Cyberpunk / Sci-Fi Strategy HUD Visual Design System

### 2.1 Color Palette & Token Architecture

The design system relies on high-contrast neon tokens against a deep space obsidian background to establish immediate tactical hierarchy.

| Token Name | Hex Code | RGB / RGBA Equivalent | Purpose / Semantic Use |
| :--- | :--- | :--- | :--- |
| **Canvas Obsidian** | `#0b0f19` | `rgb(11, 15, 25)` | Deep background canvas, spatial grid floor |
| **Panel Surface Dark** | `#121829` | `rgb(18, 24, 41)` | HUD panel background fill, modal surfaces |
| **Panel Surface Border**| `#1e2b48` | `rgb(30, 43, 72)` | Inactive frame borders, structural grid lines |
| **Neon Cyan Primary** | `#00f0ff` | `rgb(0, 240, 255)` | Player nodes, active selections, primary paths |
| **Neon Pink / Threat** | `#ff0055` | `rgb(255, 0, 85)` | Enemy nodes, hostile locks, critical alerts |
| **Bio Green / Resource**| `#39ff14` | `rgb(57, 255, 20)` | Resource nodes, execution success, energy |
| **Tactical Amber** | `#ffe600` | `rgb(255, 230, 0)` | Planning mode, active target lock, warnings |
| **Text Primary White** | `#f0f6fc` | `rgb(240, 246, 252)` | Main headers, telemetry data values |
| **Text Muted Blue** | `#8b9bb4` | `rgb(139, 155, 180)`| Labels, secondary metadata, unit dimensions |

#### Glow & Elevation Tokens
- **Cyan Glow Primary**: `box-shadow: 0 0 12px rgba(0, 240, 255, 0.5), inset 0 0 8px rgba(0, 240, 255, 0.2)`
- **Amber Planning Glow**: `box-shadow: 0 0 12px rgba(255, 230, 0, 0.6), inset 0 0 6px rgba(255, 230, 0, 0.25)`
- **Green Execute Glow**: `box-shadow: 0 0 16px rgba(57, 255, 20, 0.7), 0 0 32px rgba(57, 255, 20, 0.3)`
- **Threat Pink Glow**: `box-shadow: 0 0 12px rgba(255, 0, 85, 0.6)`

---

### 2.2 Typography & Stencil Aesthetics

- **Primary Font Stack**: `'Orbitron', 'Rajdhani', 'JetBrains Mono', monospace`
- **Header Formatting**: Uppercase, tracking `0.15em` (`tracking-widest`), font weight `700`.
- **Telemetry & Numbers**: Tabular figures (`font-variant-numeric: tabular-nums`) with `font-mono`.
- **Text Drop Shadow Effect**:
  ```css
  .neon-text-cyan {
    color: #00f0ff;
    text-shadow: 0 0 8px rgba(0, 240, 255, 0.7), 0 0 16px rgba(0, 240, 255, 0.4);
  }
  ```

---

### 2.3 Canvas Scanlines & Dual-Layer Grid Overlays

#### 2.3.1 Scanline Overlay
An absolute fixed pseudo-element layer sitting over the entire spatial canvas:
```css
.hud-scanlines {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: repeating-linear-gradient(
    0deg,
    rgba(0, 0, 0, 0.25),
    rgba(0, 0, 0, 0.25) 1px,
    transparent 1px,
    transparent 3px
  );
  z-index: 10;
  opacity: 0.7;
}
```

#### 2.3.2 Dual-Layer Tactical Spatial Grid
The spatial canvas uses an SVG or CSS background combining fine 20px sub-grid lines with major 100px tactical cell markers and intersecting crosshairs (`+` marks).
```css
.hud-grid-background {
  background-color: #0b0f19;
  background-image: 
    linear-gradient(rgba(0, 240, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 240, 255, 0.05) 1px, transparent 1px),
    linear-gradient(rgba(0, 240, 255, 0.15) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 240, 255, 0.15) 1px, transparent 1px);
  background-size: 20px 20px, 20px 20px, 100px 100px, 100px 100px;
}
```

---

### 2.4 Sci-Fi Frame Geometry & Corner Brackets

All HUD elements, panels, and buttons use **chamfered corners** (cut 45-degree angles) and explicit pseudo-element corner brackets rather than standard rounded corners.

#### CSS Chamfer Clip-Path Signature
```css
.sci-fi-panel {
  background: rgba(18, 24, 41, 0.85);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(0, 240, 255, 0.3);
  clip-path: polygon(
    0 12px,
    12px 0,
    calc(100% - 12px) 0,
    100% 12px,
    100% calc(100% - 12px),
    calc(100% - 12px) 100%,
    12px 100%,
    0 calc(100% - 12px)
  );
}
```

#### Corner Bracket Overlay Component (`CornerBrackets.tsx`)
Four L-shaped 2px brackets rendered at panel corners:
```tsx
export function CornerBrackets({ color = '#00f0ff' }: { color?: string }) {
  return (
    <>
      <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2" style={{ borderColor: color }} />
      <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2" style={{ borderColor: color }} />
      <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2" style={{ borderColor: color }} />
      <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2" style={{ borderColor: color }} />
    </>
  );
}
```

---

### 2.5 Tactical Node System Visual Specification

Each node on the spatial canvas represents an entity with distinct visual characteristics, glyphs, and animated aura rings.

```
       [ PLAYER NODE ]              [ ENEMY NODE ]             [ RESOURCE NODE ]           [ DATA RELAY NODE ]
     (#00f0ff Cyan Glow)          (#ff0055 Crimson Glow)      (#39ff14 Bio-Green Glow)      (#ffe600 Amber Glow)
   ┌──────────────────────┐    ┌──────────────────────┐    ┌──────────────────────┐    ┌──────────────────────┐
   │ (◎) Concentric Rings │    │  <◇> Hostile Diamond │    │   Hex Core Crystal   │    │  (((📡))) Radar Pulse │
   │ Shield Arc: 100%     │    │ Threat Rating: 8.5   │    │ Energy Yield: +50/s  │    │ Bandwidth: 1 Gbps    │
   │ Status: ONLINE       │    │ Status: HOSTILE      │    │ Status: HARVESTING   │    │ Status: UNLINKED     │
   └──────────────────────┘    └──────────────────────┘    └──────────────────────┘    └──────────────────────┘
```

1. **Player Core Node** (`NODE_ALPHA_01`):
   - **Color**: `#00f0ff` Cyan.
   - **Visual Layers**: Outer pulsing ring (`scale 1.0 -> 1.2` loop), inner rotating tick mark ring (`rotate 360deg 12s`), center core icon (Command Citadel Shield), neon cyan status ping.
   - **Coordinates**: `(X: 150, Y: 320)`.

2. **Enemy / Rogue Node** (`NODE_OMEGA_99`):
   - **Color**: `#ff0055` Crimson Pink.
   - **Visual Layers**: Jagged polygon diamond glyph, red warning pulsing perimeter, crosshair threat markers.
   - **Coordinates**: `(X: 750, Y: 180)`.

3. **Resource / Energy Core** (`NODE_POWER_02`):
   - **Color**: `#39ff14` Bio Green.
   - **Visual Layers**: Octagonal core crystal icon, floating mineral particles (`translateY` pulse), green energy capacity ring (`80%`).
   - **Coordinates**: `(X: 420, Y: 120)`.

4. **Data Relay / NPC Node** (`NODE_RELAY_04`):
   - **Color**: `#ffe600` Tactical Amber / `#00f0ff` Cyan.
   - **Visual Layers**: Concentric radar wave emission rings, signal frequency bars icon, neutral state badge.
   - **Coordinates**: `(X: 520, Y: 450)`.

---

### 2.6 Vector Path & Energy Flow Specification

Paths are dynamic SVG connections between selected nodes.

#### Path Visual Design
- **Path Render**: Curved Bezier curve `d="M x1 y1 C cx1 cy1, cx2 cy2, x2 y2"` or segmented right-angle vector line.
- **Stroke Width**: `3px` primary line with `8px` glowing blur underlay.
- **Flow Dash Animation**:
  ```css
  .vector-path-animated {
    stroke: #00f0ff;
    stroke-dasharray: 8 8;
    animation: pathDashFlow 1.2s linear infinite;
    filter: drop-shadow(0 0 6px #00f0ff);
  }
  @keyframes pathDashFlow {
    from { stroke-dashoffset: 32; }
    to { stroke-dashoffset: 0; }
  }
  ```
- **Packet Traversal (Execute Phase)**:
  An SVG glowing particle circle `<circle r="6" fill="#39ff14">` animated along the path using `<animateMotion path="..." dur="1.5s" repeatCount="1" />` or React Framer Motion / Motion path interpolation.

---

### 2.7 Synthesized Sound & Visual Feedback Engine (Web Audio API)

To eliminate external MP3 audio asset load failures, all HUD sound feedback is generated procedurally using the Web Audio API (`AudioContext`).

#### Synthesizer Sound Profiles Table

| Action Event | Oscillator Waveform | Frequency Ramp (Hz) | Duration | Sound Effect Character |
| :--- | :--- | :--- | :--- | :--- |
| `UI_HOVER` | Sine | `1200Hz -> 1500Hz` | 35ms | High-tech subtle UI tick |
| `UI_SELECT` | Sine / Triangle | `800Hz -> 1200Hz` | 65ms | Crisp node selection chirp |
| `BUILD_PLAN` | Square | `440Hz -> 880Hz` | 100ms | Tactical mode arming sound |
| `TARGET_LOCK` | Sawtooth | `350Hz -> 750Hz` | 120ms | Lock-on target double pulse |
| `EXECUTE_PULSE` | Sawtooth + Noise | `250Hz -> 60Hz` (Exponential drop) | 450ms | Heavy energy discharge rumble |
| `OPERATION_COMPLETE` | Sine Harmonic | Chords (`C5 523Hz`, `E5 659Hz`, `G5 784Hz`) | 300ms | Mission success synth chord |

#### Audio Synthesizer Hook Code (`useSoundFX.ts`)
```ts
export function useSoundFX() {
  const playSound = (type: 'hover' | 'select' | 'lock' | 'execute' | 'success') => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'hover') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(1500, now + 0.035);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.start(now);
      osc.stop(now + 0.035);
    } else if (type === 'select') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.065);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (type === 'lock') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(350, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'execute') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.45);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'success') {
      // Harmonic chord
      [523.25, 659.25, 783.99].forEach((freq) => {
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(freq, now);
        subGain.gain.setValueAtTime(0.08, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        subOsc.connect(subGain);
        subGain.connect(ctx.destination);
        subOsc.start(now);
        subOsc.stop(now + 0.3);
      });
    }
  };
  return { playSound };
}
```

---

### 2.8 Action Panel Layout Specification

The Action Panel is a fixed bottom HUD console containing the 4 spatial command buttons, state indicators, keybindings, and operation trigger.

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│  [MODE: IDLE / PLANNING / EXECUTING]                          [STATUS: TARGET LOCK ESTABLISHED] │
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────────────┐ │
│ │  [1] BUILD_PLAN  │ │   [2] NAV_NODE   │ │  [3] DEPLOY_NODE │ │   [SPACE] EXECUTE_OPERATION  │ │
│ │   Plan Route     │ │    Navigate      │ │   Deploy Core    │ │   Execute Vector Transfer    │ │
│ └──────────────────┘ └──────────────────┘ └──────────────────┘ └──────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Button Visual States
1. **Disabled**: Opacity `0.3`, grayscale border `#2a3859`, cursor `not-allowed`.
2. **Idle**: Opacity `0.85`, border `#1e2b48`, text `#8b9bb4`. Hover: border `#00f0ff`, cyan text, scale `1.02`.
3. **Active Mode (`build_plan`)**: Background `rgba(255, 230, 0, 0.15)`, border `#ffe600`, amber text, pulsing box-shadow.
4. **Ready to Execute (`execute_operation`)**: Background `rgba(57, 255, 20, 0.2)`, border `#39ff14`, bio-green neon text, pulsing execution glow.

---

### 2.9 Node Stat & Telemetry Panels

The Node Stat Panel floats in the top-right corner of the HUD when a node is selected, displaying real-time telemetry metrics.

#### Panel Field Specifications
- **Header**: Node Identifier (e.g. `NODE // ALPHA-01`), Faction Ownership Tag (`[PLAYER_DIRECTIVE]`, `[NEUTRAL]`, `[HOSTILE_ROGUE]`).
- **Telemetry Bars**:
  - **Shield Integrator**: Animated fill bar (`0 - 100%`) with color `#00f0ff`.
  - **Energy Core**: Animated fill bar (`0 - 100%`) with color `#39ff14`.
  - **Bandwidth Link**: Numerical value (e.g. `1,250 Mbps`).
- **Spatial Coordinates**: `X: 150.00 | Y: 320.00 | Z: 0.00`.
- **Active Modifiers**: Tactical badges (`+15% DATA FLOW`, `SHIELD GENERATOR ACTIVE`).

---

## 3. Screen-by-Screen Happy-Path User Interaction Flow Design

Below is the detailed state transition matrix and sequence flow for the happy path.

```
  ┌──────────────┐      Click Node      ┌──────────────┐    Click build_plan    ┌───────────────────┐
  │ 1. IDLE MAP  │ ───────────────────> │ 2. NODE      │ ─────────────────────> │ 3. PLANNING MODE  │
  │  (All nodes  │                      │    SELECTED  │                        │ (Select Target    │
  │   unlocked)  │                      │ (Stat panel) │                        │  Destination)     │
  └──────────────┘                      └──────────────┘                        └───────────────────┘
                                                                                          │
                                                                                          │ Click Target Node
                                                                                          v
  ┌──────────────┐   Arrival / Update   ┌──────────────┐   Click Execute        ┌───────────────────┐
  │ 6. NODE      │ <─────────────────── │ 5. EXECUTION │ <───────────────────── │ 4. PATH DRAWN     │
  │    CAPTURED  │                      │    ANIMATION │                        │ (Path line flow & │
  │ (Stats bump) │                      │ (Pulse run)  │                        │  Execute ready)   │
  └──────────────┘                      └──────────────┘                        └───────────────────┘
```

### Detailed Interaction Screens Matrix

| Screen | User Action | UI / Visual Animation Response | Sound Effect | State Update |
| :--- | :--- | :--- | :--- | :--- |
| **Screen 1** | User clicks on **Player Core Node** (`NODE_ALPHA_01`) | Node selection ring snaps onto node with rotating cyan tick marks. Camera smoothly pans to center node. Top-right Node Stat Panel slides in with typewriter scanning text. | `UI_SELECT` (Chirp blip) | `selectedNodeId = 'NODE_ALPHA_01'`, `hudMode = 'INSPECTING'` |
| **Screen 2** | User clicks **`build_plan`** button on Action Panel | Action Panel highlights `build_plan` in Tactical Amber (`#ffe600`). Canvas grid highlights valid targets with pulsing golden reticles. Instruction toast appears: `"SELECT DESTINATION NODE"`. Cursor changes to target crosshair. | `BUILD_PLAN` (Arming chirp) | `hudMode = 'PLANNING'`, `planSourceId = 'NODE_ALPHA_01'` |
| **Screen 3** | User clicks **Destination Node** (`NODE_RELAY_04`) | Target reticle locks onto `NODE_RELAY_04` with a double bracket pulse animation. Destination stat card popover appears showing energy requirement (`25 Energy`). | `TARGET_LOCK` (Lock sweep) | `planTargetId = 'NODE_RELAY_04'` |
| **Screen 4** | System draws dynamic **Vector Path Line** | An SVG neon Cyan curved path renders between `NODE_ALPHA_01` and `NODE_RELAY_04` with animated dashed flow (`stroke-dashoffset`). Telemetry panel shows transit time (`1.5s`). `execute_operation` button turns active Bio-Green (`#39ff14`) with glowing pulse. | `UI_SELECT` (Subtle click) | `pathActive = true`, `canExecute = true` |
| **Screen 5** | User clicks **`execute_operation`** button | A glowing green energy pulse particle (`<circle>`) travels along the SVG path line from source to target over 1.5 seconds. Progress indicator fills `0% -> 100%`. Action panel buttons temporarily disable during transit. | `EXECUTE_PULSE` (Low frequency rumble) | `hudMode = 'EXECUTING'`, `isTransmitting = true` |
| **Screen 6** | Packet arrives at `NODE_RELAY_04` | Destination node emits a radial green shockwave pulse (`scale 1.0 -> 2.5, opacity 1 -> 0`). Node color transitions from Neutral Gray/Amber to Synced Cyan/Green. Telemetry stats update (Energy +25, Network Link +500 Mbps). System event log prints: `"[14:58:40] OPERATION SUCCESS: NODE_RELAY_04 SYNCHRONIZED"`. | `OPERATION_COMPLETE` (Harmonic C-major chord) | `nodeStates['NODE_RELAY_04'].owner = 'PLAYER'`, `hudMode = 'IDLE'` |

---

## 4. Logical Implementation Architecture & Component Blueprint

To ensure modularity and zero-bug execution, the frontend should follow this component hierarchy inside `test_spatial_interaction/src`:

```
src/
├── components/
│   ├── SpatialCanvas.tsx        # Main SVG/Canvas interactive spatial grid
│   ├── TacticalNode.tsx         # Node entity rendering, aura, rings, glyphs
│   ├── VectorPath.tsx           # SVG animated vector path line & packet pulse
│   ├── ActionPanel.tsx          # Bottom HUD command bar with keybindings
│   ├── NodeStatPanel.tsx        # Top-right inspector panel & telemetry bars
│   ├── SystemConsoleLog.tsx     # Lower-left scrolling tactical event log
│   ├── CornerBrackets.tsx       # Reusable chamfered sci-fi frame overlay
│   └── ScanlineOverlay.tsx      # Fixed CRT scanline overlay
├── hooks/
│   └── useSoundFX.ts            # Web Audio API procedural synthesizer hook
├── store/
│   └── useSpatialStore.ts       # React state / Zustand store for spatial simulation
└── App.tsx                      # Main HUD layout container
```

---

## 5. Handoff Protocol 5-Component Report

### 1. Observation
- Verified original requirement file at `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`.
- Target project path is `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`.
- Identified necessary Cyberpunk/Sci-Fi HUD visual parameters: obsidian background `#0b0f19`, neon cyan `#00f0ff`, neon magenta `#ff0055`, bio-green `#39ff14`, tactical amber `#ffe600`.
- Specified chamfer clip-paths, SVG animated dash arrays, dual-layer spatial grids, Web Audio synthesis oscillators, action panel buttons (`build_plan`, `nav_node`, `deploy_node`, `execute_operation`), and node stat telemetry inspector.

### 2. Logic Chain
- **Why Procedural Web Audio Synthesis?** Relying on external sound files (`.mp3`/`.wav`) in frontend prototypes creates network dependency, CORS, or missing file asset errors. Procedural Web Audio API sound generation is 100% self-contained, instant, and customizable.
- **Why SVG Layers over Canvas/WebGL?** React state integration with SVG `<svg>` vectors allows crisp high-DPI scaling, CSS filters (`drop-shadow`), direct event handlers (`onClick`, `onMouseEnter`), and seamless SVG path dash animation (`stroke-dashoffset`).
- **Why Chamfer Clip-Path & Corner Brackets?** Standard rounded corners look modern consumer/SaaS. Chamfered 45-degree polygon cuts and corner brackets immediately deliver the retro-futuristic Cyberpunk strategy HUD atmosphere.

### 3. Caveats
- Browser Web Audio API policies require user gesture (first click on page) before audio context resumes (`AudioContext.resume()`). The implementation must resume audio context on the first user interaction.
- The survey is a read-only investigation and design specification. Actual code creation will be performed by implementer/builder agents in `test_spatial_interaction`.

### 4. Conclusion
The visual design system and happy-path UX specification are complete and fully documented. Implementation teams can construct `test_spatial_interaction` using Vite + React, Tailwind CSS v4, dynamic SVG pathing, and Web Audio synthesis following the exact component blueprint, color tokens, and state transition matrix provided in this report.

### 5. Verification Method
1. **Visual System Verification**: Verify that the project uses `#0b0f19` canvas, `#00f0ff` primary neon cyan, `#ffe600` tactical amber, and `#39ff14` bio-green accents. Inspect panel elements for 45-degree chamfered polygon clip-paths and corner brackets.
2. **Happy Path State Flow Verification**:
   - Select `Player Core Node` -> confirm `NodeStatPanel` opens and node ring rotates.
   - Click `build_plan` -> confirm action panel highlights amber and mode switches to `PLANNING`.
   - Click `Destination Node` -> confirm vector target lock and SVG dash-animated path line renders.
   - Click `execute_operation` -> confirm particle pulse travels down path line over 1.5s, execute sound triggers, target node transforms to player color, and system console log updates.

---
*Report compiled by Explorer Survey Agent 3 — Ready for implementation handoff.*
