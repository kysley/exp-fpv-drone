import { useLoader } from "@react-three/fiber";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";

interface DroneModelProps {}

export function DroneModel({}: DroneModelProps) {
	const geometry = useLoader(STLLoader, "Quadcopter.stl");
	// References for propeller animation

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
