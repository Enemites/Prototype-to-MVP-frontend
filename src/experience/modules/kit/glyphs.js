// PLATFORM · the approved glyph set.
// Content packs name a glyph by key; they can never ship their own artwork,
// colours or frame shapes. Shape = side (engine), glyph = type (content).

import {
  Factory, Zap, Sun, Droplets, Waves, Building2, Server, Home, Warehouse, Truck, Store, ShoppingBag, Plane, Radar, Shield,
  Crosshair, Radio, Satellite, Users, Briefcase, Landmark, Database, Filter, Cpu, ShieldCheck, FileCheck, Gauge, BatteryCharging,
  Anchor, Ship, MapPin, Flag, Target, CircleDot, Boxes, Coins, Scale, Eye, Flame, Wind, Tent, Castle, TowerControl, Megaphone,
  Package, Building, Network, Smartphone, Fuel, HeartPulse, Banknote, ScanSearch, Router, Container, Mountain, Wifi, Antenna,
  Siren, Rocket, UserCheck, FileText, BadgeCheck, Activity, Workflow, Brain, Layers, Hexagon, Diamond, Square, Circle, Triangle, Octagon,
  Wheat, Droplet, Pill,
} from 'lucide-react';

export const GLYPHS = {
  wheat: Wheat, droplet: Droplet, pill: Pill,
  factory: Factory, zap: Zap, sun: Sun, droplets: Droplets, waves: Waves, building2: Building2, server: Server, home: Home,
  warehouse: Warehouse, truck: Truck, store: Store, bag: ShoppingBag, plane: Plane, radar: Radar, shield: Shield, crosshair: Crosshair,
  radio: Radio, satellite: Satellite, users: Users, briefcase: Briefcase, landmark: Landmark, database: Database, filter: Filter,
  cpu: Cpu, shieldcheck: ShieldCheck, filecheck: FileCheck, gauge: Gauge, battery: BatteryCharging, anchor: Anchor, ship: Ship,
  pin: MapPin, flag: Flag, target: Target, dot: CircleDot, boxes: Boxes, coins: Coins, scale: Scale, eye: Eye, flame: Flame,
  wind: Wind, tent: Tent, castle: Castle, tower: TowerControl, megaphone: Megaphone, package: Package, building: Building,
  network: Network, phone: Smartphone, fuel: Fuel, health: HeartPulse, cash: Banknote, scan: ScanSearch, router: Router,
  container: Container, mountain: Mountain, wifi: Wifi, antenna: Antenna, siren: Siren, rocket: Rocket, usercheck: UserCheck,
  file: FileText, badge: BadgeCheck, activity: Activity, workflow: Workflow, brain: Brain, layers: Layers,
  hexagon: Hexagon, diamond: Diamond, square: Square, circle: Circle, triangle: Triangle, octagon: Octagon,
};

export const glyph = (key) => GLYPHS[key] ?? Circle;
