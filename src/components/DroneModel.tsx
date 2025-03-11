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
				// rotation={[0, 1.5, 0]}
			>
				<meshStandardMaterial color="#444444" />
			</mesh>
		</group>
	);

	return (
		<group>
			{/* Drone body */}
			<mesh castShadow>
				<boxGeometry args={[0.8, 0.2, 0.8]} />
				<meshStandardMaterial color="#222222" />
			</mesh>

			{/* Camera/front indicator */}
			<mesh position={[0, 0, -0.5]} castShadow>
				<boxGeometry args={[0.2, 0.2, 0.2]} />
				<meshStandardMaterial color="#ff4444" />
			</mesh>

			{/* Arms and motors */}
			<group>
				{/* Front Left Arm */}
				<mesh position={[-0.5, 0, -0.5]} castShadow>
					<boxGeometry args={[0.1, 0.1, 0.8]} />
					<meshStandardMaterial color="#444444" />
				</mesh>

				{/* Front Right Arm */}
				<mesh position={[0.5, 0, -0.5]} castShadow>
					<boxGeometry args={[0.1, 0.1, 0.8]} />
					<meshStandardMaterial color="#444444" />
				</mesh>

				{/* Back Left Arm */}
				<mesh position={[-0.5, 0, 0.5]} castShadow>
					<boxGeometry args={[0.1, 0.1, 0.8]} />
					<meshStandardMaterial color="#444444" />
				</mesh>

				{/* Back Right Arm */}
				<mesh position={[0.5, 0, 0.5]} castShadow>
					<boxGeometry args={[0.1, 0.1, 0.8]} />
					<meshStandardMaterial color="#444444" />
				</mesh>

				{/* Motors and props */}
				<group>
					{/* Front Left Motor & Prop */}
					<mesh position={[-0.5, 0.1, -0.9]} castShadow>
						<cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
						<meshStandardMaterial color="#333333" />
					</mesh>
					<mesh
						ref={propFL}
						position={[-0.5, 0.16, -0.9]}
						rotation={[0, 0, 0]}
						castShadow
					>
						<boxGeometry args={[0.6, 0.02, 0.05]} />
						<meshStandardMaterial color="#999999" />
					</mesh>

					{/* Front Right Motor & Prop */}
					<mesh position={[0.5, 0.1, -0.9]} castShadow>
						<cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
						<meshStandardMaterial color="#333333" />
					</mesh>
					<mesh
						ref={propFR}
						position={[0.5, 0.16, -0.9]}
						rotation={[0, 0, 0]}
						castShadow
					>
						<boxGeometry args={[0.6, 0.02, 0.05]} />
						<meshStandardMaterial color="#999999" />
					</mesh>

					{/* Back Left Motor & Prop */}
					<mesh position={[-0.5, 0.1, 0.9]} castShadow>
						<cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
						<meshStandardMaterial color="#333333" />
					</mesh>
					<mesh
						ref={propBL}
						position={[-0.5, 0.16, 0.9]}
						rotation={[0, 0, 0]}
						castShadow
					>
						<boxGeometry args={[0.6, 0.02, 0.05]} />
						<meshStandardMaterial color="#999999" />
					</mesh>

					{/* Back Right Motor & Prop */}
					<mesh position={[0.5, 0.1, 0.9]} castShadow>
						<cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
						<meshStandardMaterial color="#333333" />
					</mesh>
					<mesh
						ref={propBR}
						position={[0.5, 0.16, 0.9]}
						rotation={[0, 0, 0]}
						castShadow
					>
						<boxGeometry args={[0.6, 0.02, 0.05]} />
						<meshStandardMaterial color="#999999" />
					</mesh>
				</group>
			</group>
		</group>
	);
}
