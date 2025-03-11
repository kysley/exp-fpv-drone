import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Scene } from "./components/Scene";
import { CameraRig } from "./components/CameraRig";
import { Suspense } from "react";
import { useGameStore } from "./store/gameStore";

function App() {
	const { flightMode, throttleLevel } = useGameStore();

	return (
		<div className="w-full h-screen">
			<Canvas
				shadows
				// camera={{ position: [0, 5, 10], fov: 75 }}
				gl={{
					antialias: true,
					toneMapping: 3, // ACESFilmicToneMapping
					outputColorSpace: "srgb",
				}}
			>
				<Suspense fallback={null}>
					<Physics debug={false}>
						<Scene />
						<CameraRig />
					</Physics>
				</Suspense>
			</Canvas>

			{/* HUD overlay */}
			<div className="fixed top-0 left-0 p-4 text-white text-sm bg-black bg-opacity-50">
				<h2 className="font-bold mb-2">Controls:</h2>
				<ul>
					<li>LS Up - Increase dhrottle</li>
					<li>LS Down - Decrease throttle</li>
					<li>LS Left - Yaw left</li>
					<li>LS Right - Yaw right</li>
					<li>RS Up - Pitch up</li>
					<li>RS Down - Pitch down</li>
					<li>RS Left - Roll left</li>
					<li>RS Right - Pitch right</li>
					<li>B - Swap acro/angle</li>
				</ul>
				<div className="mt-4">
					<h3 className="font-bold">Flight Mode: {flightMode}</h3>
					<h3 className="font-bold">Throttle Level: {throttleLevel}</h3>
				</div>
			</div>
		</div>
	);
}

export default App;
