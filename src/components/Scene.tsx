import {
	OrbitControls,
	Grid,
	Environment,
	SoftShadows,
} from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { RigidBody } from "@react-three/rapier";
import { Player } from "./Player";

export function Scene() {
	const { camera } = useThree();

	useEffect(() => {
		// Set initial camera position
		camera.position.set(0, 5, 10);
		camera.lookAt(0, 0, 0);
	}, [camera]);

	return (
		<>
			{/* Improved Lighting */}
			<ambientLight intensity={0.3} />{" "}
			{/* Reduced to enhance shadow contrast */}
			<directionalLight
				position={[10, 10, 5]}
				intensity={1.5}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-bias={-0.0001}
				shadow-camera-left={-20}
				shadow-camera-right={20}
				shadow-camera-top={20}
				shadow-camera-bottom={-20}
				shadow-camera-near={0.1}
				shadow-camera-far={50}
			/>
			{/* Additional light for better global illumination */}
			<hemisphereLight intensity={0.4} color="#ffffff" groundColor="#444444" />
			{/* Environment and helpers */}
			<Environment preset="sunset" />
			<OrbitControls makeDefault />
			<SoftShadows size={25} focus={0.5} samples={16} />
			{/* Player */}
			<Player />
			{/* Grid to help with depth perception */}
			<Grid
				args={[1000, 1000]}
				cellSize={2}
				cellThickness={0.6}
				cellColor="#666666"
				sectionSize={20}
				sectionThickness={1.2}
				sectionColor="#888888"
				position={[0, 0.01, 0]}
				fadeDistance={100}
				fadeStrength={1}
			/>
			{/* Ground plane with physics */}
			<RigidBody
				type="fixed"
				position={[0, 0, 0]}
				restitution={0.2}
				friction={1}
			>
				<mesh rotation-x={-Math.PI / 2} receiveShadow>
					<planeGeometry args={[1000, 1000]} />
					<meshStandardMaterial
						color="#3a7d44"
						roughness={0.8}
						metalness={0.2}
						transparent
						opacity={0.9}
					/>
				</mesh>
			</RigidBody>
		</>
	);
}
