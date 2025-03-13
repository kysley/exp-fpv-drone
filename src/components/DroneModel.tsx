import { useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { useGameStore } from "../store/gameStore";
import { RigidBody } from "@react-three/rapier";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";
import { useGLTF } from "@react-three/drei";

interface DroneModelProps {
	throttleInput: number;
}

export function DroneModel({ throttleInput }: DroneModelProps) {
	const geometry = useLoader(STLLoader, "Quadcopter.stl");
	// References for propeller animation
	const propFL = useRef<THREE.Mesh>(null);
	const propFR = useRef<THREE.Mesh>(null);
	const propBL = useRef<THREE.Mesh>(null);
	const propBR = useRef<THREE.Mesh>(null);

	// Animate propellers based on throttle input
	useFrame((_, delta) => {
		if (propFL.current && propFR.current && propBL.current && propBR.current) {
			const rotationSpeed = 20 * throttleInput;

			// Counter-rotating propellers (front-left and back-right rotate one direction,
			// front-right and back-left rotate the opposite direction)
			propFL.current.rotation.y += rotationSpeed * delta;
			propBR.current.rotation.y += rotationSpeed * delta;
			propFR.current.rotation.y -= rotationSpeed * delta;
			propBL.current.rotation.y -= rotationSpeed * delta;
		}
	});

	return (
		<group>
			<mesh
				castShadow
				geometry={geometry}
				scale={0.005}
				// rotate drone by 90deg to get the correct side facing forward
				rotation={[0, Math.PI / 2, 0]}
			>
				<meshStandardMaterial color="#444444" />
			</mesh>
		</group>
	);
}
