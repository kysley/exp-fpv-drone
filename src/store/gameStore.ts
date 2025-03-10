import { create } from 'zustand';

interface GameState {
  isFlying: boolean;
  velocity: { x: number; y: number; z: number };
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  mouseMovement: { x: number; y: number };
  thrustPower: number;
  thirdPerson: boolean;
  setIsFlying: (flying: boolean) => void;
  setVelocity: (velocity: { x: number; y: number; z: number }) => void;
  setPosition: (position: { x: number; y: number; z: number }) => void;
  setRotation: (rotation: { x: number; y: number; z: number }) => void;
  setMouseMovement: (movement: { x: number; y: number }) => void;
  setThrustPower: (power: number) => void;
  toggleView: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  isFlying: false,
  velocity: { x: 0, y: 0, z: 0 },
  position: { x: 0, y: 5, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  mouseMovement: { x: 0, y: 0 },
  thrustPower: 1.0,
  thirdPerson: false,
  setIsFlying: (flying) => set({ isFlying: flying }),
  setVelocity: (velocity) => set({ velocity }),
  setPosition: (position) => set({ position }),
  setRotation: (rotation) => set({ rotation }),
  setMouseMovement: (movement) => set({ mouseMovement: movement }),
  setThrustPower: (power) => set({ thrustPower: Math.max(0.2, Math.min(2.0, power)) }),
  toggleView: () => set((state) => ({ thirdPerson: !state.thirdPerson })),
}));