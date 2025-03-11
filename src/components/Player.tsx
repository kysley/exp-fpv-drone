import { useRef, useEffect, useState } from "react";
import { RigidBody, RigidBodyApi, vec3 } from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { useGameStore } from "../store/gameStore";
import { Quaternion, Vector3, Euler, MathUtils } from "three";
import { DroneModel } from "./DroneModel";

// Physics constants tuned for realistic drone flight
const DRONE_MASS = 0.5; // Typical FPV drone mass in kg
const MAX_THRUST = 1; // Maximum thrust force in Newtons
const TORQUE_MULTIPLIER = {
	pitch: 0.003, // Pitch torque multiplier
	roll: 0.003, // Roll torque multiplier
	yaw: 0.002, // Yaw torque multiplier
};
const DRAG_COEFFICIENT = 0.01; // Air resistance coefficient
const ANGULAR_DAMPING = {
	acro: 0.5, // Lower damping in acro mode
	angle: 1.0, // Higher damping in angle mode
};

// PID Controller constants for angle mode
const PID = {
	P: 0.1, // Proportional gain
	I: 0.001, // Integral gain
	D: 0.01, // Derivative gain
};

// Gamepad constants
const GAMEPAD_DEADZONE = 0.1;
const GAMEPAD_MAPPING = {
	LEFT_STICK_X: 0, // Yaw
	LEFT_STICK_Y: 1, // Throttle
	RIGHT_STICK_X: 2, // Roll
	RIGHT_STICK_Y: 3, // Pitch
	RIGHT_TRIGGER: 7, // Boost
	A_BUTTON: 0, // Toggle view
	B_BUTTON: 1, // Toggle flight mode
};

export function Player() {
	const rigidBody = useRef<RigidBodyApi>(null);
	const {
		setVelocity,
		setPosition,
		rotation,
		setRotation,
		throttleLevel,
		setThrottleLevel,
		toggleView,
		flightMode,
		toggleFlightMode,
	} = useGameStore();

	// Gamepad reference
	const gamepadRef = useRef<Gamepad | null>(null);
	// Previous button states for edge detection
	const prevButtonStates = useRef<boolean[]>([]);

	// Error integration for PID controller
	const pitchIntegral = useRef(0);
	const rollIntegral = useRef(0);
	const lastPitchError = useRef(0);
	const lastRollError = useRef(0);

	useEffect(() => {
		// Initialize gamepad detection
		const handleGamepadConnected = (e: GamepadEvent) => {
			console.log(`Gamepad connected: ${e.gamepad.id}`);
			gamepadRef.current = e.gamepad;
		};

		const handleGamepadDisconnected = (e: GamepadEvent) => {
			console.log(`Gamepad disconnected: ${e.gamepad.id}`);
			if (gamepadRef.current && gamepadRef.current.index === e.gamepad.index) {
				gamepadRef.current = null;
			}
		};

		window.addEventListener("gamepadconnected", handleGamepadConnected);
		window.addEventListener("gamepaddisconnected", handleGamepadDisconnected);

		return () => {
			window.removeEventListener("gamepadconnected", handleGamepadConnected);
			window.removeEventListener(
				"gamepaddisconnected",
				handleGamepadDisconnected,
			);
		};
	}, []);

	useFrame((_, delta) => {
		if (!rigidBody.current) return;

		// Update gamepad reference
		if (navigator.getGamepads) {
			const gamepads = navigator.getGamepads();
			if (gamepads[0]) {
				gamepadRef.current = gamepads[0];
			}
		}

		// Default control inputs
		let controlInputs = {
			throttleChange: 0,
			yaw: 0,
			pitch: 0,
			roll: 0,
			boost: false,
		};

		if (gamepadRef.current) {
			const gamepad = gamepadRef.current;

			// Process analog inputs with deadzone
			const applyDeadzone = (value: number) =>
				Math.abs(value) > GAMEPAD_DEADZONE ? value : 0;

			// Safely get axis values with fallbacks to prevent NaN
			const getAxisValue = (index: number): number => {
				if (
					gamepad &&
					gamepad.axes &&
					typeof gamepad.axes[index] === "number" &&
					!isNaN(gamepad.axes[index])
				) {
					return gamepad.axes[index];
				}
				return 0; // Default to 0 if axis doesn't exist or is invalid
			};

			// Left stick (throttle and yaw)
			const leftX = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.LEFT_STICK_X));
			const leftY = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.LEFT_STICK_Y));

			// Right stick (roll and pitch)
			const rightX = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.RIGHT_STICK_X));
			const rightY = applyDeadzone(getAxisValue(GAMEPAD_MAPPING.RIGHT_STICK_Y));

			// Map analog inputs to control values
			controlInputs.yaw = leftX; // Left stick X: left/right = yaw left/right
			controlInputs.throttleChange = -leftY * 0.01; // Left stick Y: up/down = throttle up/down
			controlInputs.roll = rightX; // Right stick X: left/right = roll left/right
			controlInputs.pitch = rightY; // Right stick Y: up = pitch down, down = pitch up

			// Boost with right trigger
			if (gamepad.buttons && gamepad.buttons[GAMEPAD_MAPPING.RIGHT_TRIGGER]) {
				controlInputs.boost =
					gamepad.buttons[GAMEPAD_MAPPING.RIGHT_TRIGGER].pressed;
			}

			// Handle button presses for view and flight mode toggles
			if (gamepad.buttons) {
				// Using edge detection to prevent multiple toggles
				const buttonA = gamepad.buttons[GAMEPAD_MAPPING.A_BUTTON];
				const buttonB = gamepad.buttons[GAMEPAD_MAPPING.B_BUTTON];

				if (
					buttonA &&
					buttonA.pressed &&
					!prevButtonStates.current[GAMEPAD_MAPPING.A_BUTTON]
				) {
					toggleView();
				}

				if (
					buttonB &&
					buttonB.pressed &&
					!prevButtonStates.current[GAMEPAD_MAPPING.B_BUTTON]
				) {
					toggleFlightMode();
				}

				// Update button states for next frame
				prevButtonStates.current = Array.isArray(gamepad.buttons)
					? gamepad.buttons.map((b) => (b && b.pressed) || false)
					: [];
			}
		}

		// Update throttle level based on gamepad input
		if (controlInputs.throttleChange !== 0) {
			let newThrottle = MathUtils.clamp(
				throttleLevel + controlInputs.throttleChange,
				0,
				1,
			);
			if (newThrottle !== throttleLevel) {
				setThrottleLevel(newThrottle);
			}
		}

		// Calculate effective throttle
		let effectiveThrottle = throttleLevel;

		// Apply boost if active
		if (controlInputs.boost) effectiveThrottle *= 1.3;

		// Get current state
		const worldPosition = rigidBody.current.translation();
		const worldRotation = rigidBody.current.rotation();
		const linearVelocity = rigidBody.current.linvel();
		const angularVelocity = rigidBody.current.angvel();

		// Create quaternion from current rotation
		const currentRotation = new Quaternion(
			worldRotation.x,
			worldRotation.y,
			worldRotation.z,
			worldRotation.w,
		);

		// Extract euler angles
		const euler = new Euler().setFromQuaternion(currentRotation, "XYZ");

		// Apply torque for rotation control
		applyRotationControls(delta, euler, controlInputs);

		// Apply stability control in angle mode
		if (flightMode === "angle") {
			applyStabilization(euler, angularVelocity, delta);
		}

		// Apply thrust in the drone's local up direction
		applyThrust(effectiveThrottle, currentRotation);

		// Apply drag force
		applyDrag(linearVelocity);

		// Update state for UI and camera
		updateGameState(worldPosition, linearVelocity, euler);

		// Set angle-appropriate angular damping
		rigidBody.current.setAngularDamping(
			flightMode === "angle" ? ANGULAR_DAMPING.angle : ANGULAR_DAMPING.acro,
		);
	});

	const applyRotationControls = (
		delta: number,
		euler: Euler,
		controlInputs: { yaw: number; pitch: number; roll: number },
	) => {
		if (!rigidBody.current) return;

		const torque = { x: 0, y: 0, z: 0 };

		// Apply analog controls for smoother movement
		// Pitch control (forward/backward tilt)
		torque.x = -controlInputs.pitch * TORQUE_MULTIPLIER.pitch;

		// Roll control (left/right tilt)
		torque.z = -controlInputs.roll * TORQUE_MULTIPLIER.roll;

		// Yaw control (rotation around vertical axis)
		torque.y = controlInputs.yaw * TORQUE_MULTIPLIER.yaw;

		// Apply the calculated torque
		rigidBody.current.applyTorqueImpulse(vec3(torque));
	};

	const applyStabilization = (
		euler: Euler,
		angularVelocity: any,
		delta: number,
	) => {
		if (!rigidBody.current) return;

		// Target is level flight (0 pitch and roll)
		const pitchError = -euler.x;
		const rollError = -euler.z;

		// PID calculation for pitch
		pitchIntegral.current += pitchError * delta;
		const pitchDerivative = (pitchError - lastPitchError.current) / delta;
		lastPitchError.current = pitchError;

		// PID calculation for roll
		rollIntegral.current += rollError * delta;
		const rollDerivative = (rollError - lastRollError.current) / delta;
		lastRollError.current = rollError;

		// Calculate stabilization torques
		const stabilizeTorque = {
			x:
				PID.P * pitchError +
				PID.I * pitchIntegral.current +
				PID.D * pitchDerivative,
			y: 0, // We don't auto-stabilize yaw
			z:
				PID.P * rollError +
				PID.I * rollIntegral.current +
				PID.D * rollDerivative,
		};

		// Apply stabilization torque
		rigidBody.current.applyTorqueImpulse(vec3(stabilizeTorque));
	};

	const applyThrust = (effectiveThrottle: number, rotation: Quaternion) => {
		if (!rigidBody.current) return;

		// Direction vector pointing up in drone's local space
		const localUp = new Vector3(0, 1, 0);

		// Transform to get the up vector in world space
		localUp.applyQuaternion(rotation);

		// Calculate thrust magnitude
		const thrustMagnitude = effectiveThrottle * MAX_THRUST;

		// Apply thrust force
		const thrustForce = {
			x: localUp.x * thrustMagnitude,
			y: localUp.y * thrustMagnitude,
			z: localUp.z * thrustMagnitude,
		};

		rigidBody.current.applyImpulse(vec3(thrustForce), true);
	};

	const applyDrag = (velocity: any) => {
		if (!rigidBody.current) return;

		const dragForce = {
			x: -velocity.x * DRAG_COEFFICIENT,
			y: -velocity.y * DRAG_COEFFICIENT,
			z: -velocity.z * DRAG_COEFFICIENT,
		};

		rigidBody.current.applyImpulse(vec3(dragForce), true);
	};

	const updateGameState = (position: any, velocity: any, euler: Euler) => {
		setVelocity({
			x: velocity.x,
			y: velocity.y,
			z: velocity.z,
		});

		setPosition({
			x: position.x,
			y: position.y,
			z: position.z,
		});

		setRotation({
			x: euler.x,
			y: euler.y,
			z: euler.z,
		});
	};

	return (
		<RigidBody
			ref={rigidBody}
			mass={DRONE_MASS}
			type="dynamic"
			enabledRotations={[true, true, true]}
			linearDamping={0.05}
			angularDamping={
				flightMode === "angle" ? ANGULAR_DAMPING.angle : ANGULAR_DAMPING.acro
			}
			position={[0, 5, 0]}
			colliders="cuboid"
		>
			<DroneModel throttleInput={throttleLevel} />
		</RigidBody>
	);
}
