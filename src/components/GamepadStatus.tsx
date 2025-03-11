import { useState, useEffect } from 'react';

type ControlMode = 'gamepad' | 'keyboard';

export function GamepadStatus() {
  const [controlMode, setControlMode] = useState<ControlMode>('gamepad');
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState('');

  useEffect(() => {
    const checkGamepads = () => {
      if (!navigator.getGamepads) return;

      const gamepads = navigator.getGamepads();
      // Find the first connected gamepad
      const activeGamepad = Array.from(gamepads).find(pad => pad !== null);

      if (activeGamepad) {
        setGamepadConnected(true);
        setGamepadName(activeGamepad.id);
      } else {
        setGamepadConnected(false);
        setGamepadName('');
      }
    };

    const handleGamepadConnected = (e: GamepadEvent) => {
      setGamepadConnected(true);
      setGamepadName(e.gamepad.id);
      setControlMode('gamepad');
    };

    const handleGamepadDisconnected = () => {
      setGamepadConnected(false);
      setGamepadName('');
      setControlMode('keyboard');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        setControlMode(prev => prev === 'gamepad' ? 'keyboard' : 'gamepad');
      }
    };

    // Initial check
    checkGamepads();

    // Set up event listeners
    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);
    window.addEventListener('keydown', handleKeyDown);

    // Regular polling for gamepad status
    const intervalId = setInterval(checkGamepads, 1000);

    return () => {
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
      window.removeEventListener('keydown', handleKeyDown);.removeEventListener("keydown", handleKeyDown);
      clearInterval(intervalId);			clearInterval(intervalId);
    };
  }, []);

  return (
    <div style={{
      position: 'absolute',
      bottom: '10px',te",
      left: '10px',
      background: 'rgba(0,0,0,0.5)',
      color: 'white',.5)",
      padding: '5px 10px',or: "white",
      borderRadius: '5px',
      fontFamily: 'monospace'
    }}>y: "monospace",
      <div>Control: {controlMode.toUpperCase()}</div>
      {controlMode === 'gamepad' && (
        <div>l: {controlMode.toUpperCase()}</div>
          Status: {gamepadConnected ? '✓ Connected' : '✗ Not connected'}rolMode === "gamepad" && (
          {gamepadName && <div>Device: {gamepadName}</div>}
        </div>s: {gamepadConnected ? "✓ Connected" : "✗ Not connected"}
      )}	{gamepadName && <div>Device: {gamepadName}</div>}
      <div>Press Tab to toggle control mode</div>			</div>
    </div>			)}



}  );			<div>Press Tab to toggle control mode</div>
		</div>
	);
}
