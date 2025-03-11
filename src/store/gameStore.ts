import { create } from "zustand";

interface Vector3 {
	x: number;
	y: number;
	z: number;
}

type FlightMode = "angle" | "acro";

interface GameState {
	position: Vector3;
	velocity: Vector3;
	rotation: Vector3;
	mouseMovement: Vector3;
	throttleLevel: number;
	thirdPerson: boolean;
	flightMode: FlightMode;

	// Actions
	setPosition: (position: Vector3) => void;
	setVelocity: (velocity: Vector3) => void;
	setRotation: (rotation: Vector3) => void;
	setMouseMovement: (movement: Vector3) => void;
	setThrottleLevel: (level: number) => void;
	toggleView: () => void;
	toggleFlightMode: () => void;
}

export const useGameStore = create<GameState>((set) => ({
	position: { x: 0, y: 5, z: 0 },
	velocity: { x: 0, y: 0, z: 0 },
	rotation: { x: 0, y: 0, z: 0 },
	mouseMovement: { x: 0, y: 0, z: 0 },
	throttleLevel: 0.0,
	thirdPerson: true,
	flightMode: "angle",

	setPosition: (position) => set({ position }),
	setVelocity: (velocity) => set({ velocity }),
	setRotation: (rotation) => set({ rotation }),
	setMouseMovement: (mouseMovement) => set({ mouseMovement }),
	setThrottleLevel: (level) =>
		set({ throttleLevel: Math.max(0, Math.min(1, level)) }),
	toggleView: () => set((state) => ({ thirdPerson: !state.thirdPerson })),
	toggleFlightMode: () =>
		set((state) => ({
			flightMode: state.flightMode === "angle" ? "acro" : "angle",
		})),
}));
