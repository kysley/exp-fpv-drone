import { useState, useEffect } from "react";
import { useGameStore } from "../store/gameStore";

export function usePointerLock() {
	const [isLocked, setIsLocked] = useState(false);
	const { setMouseMovement } = useGameStore();

	useEffect(() => {
		const canvas = document.querySelector("canvas");
		if (!canvas) return;

		const handleMouseDown = () => {
			canvas.requestPointerLock();
		};

		const handlePointerLockChange = () => {
			setIsLocked(document.pointerLockElement === canvas);
		};

		const handleMouseMove = (event: MouseEvent) => {
			if (document.pointerLockElement === canvas) {
				// Apply sensitivity adjustment and convert to radians
				const sensitivity = 0.002;
				const movementX = event.movementX * sensitivity;
				const movementY = event.movementY * sensitivity;

				setMouseMovement({
					x: movementX,
					y: -movementY,
					z: 0,
				});
			}
		};

		canvas.addEventListener("mousedown", handleMouseDown);
		document.addEventListener("pointerlockchange", handlePointerLockChange);
		document.addEventListener("mousemove", handleMouseMove);

		return () => {
			canvas.removeEventListener("mousedown", handleMouseDown);
			document.removeEventListener(
				"pointerlockchange",
				handlePointerLockChange,
			);
			document.removeEventListener("mousemove", handleMouseMove);
		};
	}, [setMouseMovement]);

	return isLocked;
}
