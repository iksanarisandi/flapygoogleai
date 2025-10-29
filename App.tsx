
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, type Bird, type Pipe } from './types';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  BIRD_SIZE,
  BIRD_LEFT_POSITION,
  GRAVITY,
  JUMP_STRENGTH,
  PIPE_WIDTH,
  PIPE_GAP,
  PIPE_SPEED,
  PIPE_SPACING,
  MAX_ROTATION,
  MIN_ROTATION
} from './constants';

const BirdComponent: React.FC<{ bird: Bird }> = ({ bird }) => {
  const rotation = Math.max(MIN_ROTATION, Math.min(MAX_ROTATION, bird.velocity * 6));
  return (
    <div
      className="absolute bg-yellow-400 rounded-full border-2 border-black transition-transform duration-100 ease-linear"
      style={{
        width: `${BIRD_SIZE}px`,
        height: `${BIRD_SIZE}px`,
        top: `${bird.y}px`,
        left: `${BIRD_LEFT_POSITION}px`,
        transform: `rotate(${rotation}deg)`,
      }}
    >
        <div className="absolute w-3 h-3 bg-white rounded-full top-3 left-6 border border-black">
             <div className="absolute w-1.5 h-1.5 bg-black rounded-full top-1 left-1"></div>
        </div>
        <div className="absolute w-6 h-3 bg-yellow-300 rounded-full -right-2 top-5 transform -rotate-45 border-t-2 border-l-2 border-black"></div>

    </div>
  );
};

const PipeComponent: React.FC<{ pipe: Pipe }> = ({ pipe }) => (
  <>
    {/* Top Pipe */}
    <div
      className="absolute bg-green-500 border-2 border-black rounded-b-md"
      style={{
        left: pipe.x,
        top: 0,
        width: PIPE_WIDTH,
        height: pipe.topHeight,
      }}
    />
    <div
      className="absolute bg-green-600 border-2 border-black -mt-1 rounded-sm"
      style={{
          left: pipe.x - 5,
          top: pipe.topHeight - 20,
          width: PIPE_WIDTH + 10,
          height: 20
      }}
    />

    {/* Bottom Pipe */}
    <div
      className="absolute bg-green-500 border-2 border-black rounded-t-md"
      style={{
        left: pipe.x,
        top: pipe.topHeight + PIPE_GAP,
        width: PIPE_WIDTH,
        height: GAME_HEIGHT - pipe.topHeight - PIPE_GAP,
      }}
    />
    <div
      className="absolute bg-green-600 border-2 border-black -mt-1 rounded-sm"
      style={{
          left: pipe.x - 5,
          top: pipe.topHeight + PIPE_GAP,
          width: PIPE_WIDTH + 10,
          height: 20
      }}
    />
  </>
);


const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.Start);
  const [bird, setBird] = useState<Bird>({ y: GAME_HEIGHT / 2 - BIRD_SIZE / 2, velocity: 0 });
  const [pipes, setPipes] = useState<Pipe[]>([]);
  const [score, setScore] = useState<number>(0);
  const gameLoopRef = useRef<number | null>(null);

  const resetGame = useCallback(() => {
    setGameState(GameState.Start);
    setBird({ y: GAME_HEIGHT / 2 - BIRD_SIZE / 2, velocity: 0 });
    setPipes([]);
    setScore(0);
  }, []);

  const generatePipes = () => {
      const topHeight = Math.random() * (GAME_HEIGHT - PIPE_GAP - 200) + 100;
      return { x: GAME_WIDTH, topHeight };
  }

  const handleJump = useCallback(() => {
    if (gameState === GameState.Playing) {
      setBird((prevBird) => ({ ...prevBird, velocity: JUMP_STRENGTH }));
    } else if (gameState === GameState.Start) {
      setGameState(GameState.Playing);
      setBird((prevBird) => ({ ...prevBird, velocity: JUMP_STRENGTH }));
    }
  }, [gameState]);

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (e.code === 'Space') {
      handleJump();
      if(gameState === GameState.GameOver) {
        resetGame();
      }
    }
  }, [handleJump, gameState, resetGame]);

  const handleTouch = useCallback(() => {
    handleJump();
    if(gameState === GameState.GameOver) {
      resetGame();
    }
  }, [handleJump, gameState, resetGame]);


  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress);
    document.addEventListener('mousedown', handleTouch);
    document.addEventListener('touchstart', handleTouch);
    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      document.removeEventListener('mousedown', handleTouch);
      document.removeEventListener('touchstart', handleTouch);
    };
  }, [handleKeyPress, handleTouch]);


  const gameLoop = useCallback(() => {
    if (gameState !== GameState.Playing) return;

    // Bird physics
    setBird((prevBird) => {
      const newVelocity = prevBird.velocity + GRAVITY;
      const newY = prevBird.y + newVelocity;
      return { y: newY, velocity: newVelocity };
    });

    // Pipe logic
    setPipes((prevPipes) => {
      let passedPipe = false;
      const newPipes = prevPipes
        .map((pipe) => {
            if (pipe.x + PIPE_WIDTH < BIRD_LEFT_POSITION && !passedPipe && pipe.x + PIPE_WIDTH + PIPE_SPEED >= BIRD_LEFT_POSITION) {
              passedPipe = true;
            }
            return { ...pipe, x: pipe.x - PIPE_SPEED };
        })
        .filter((pipe) => pipe.x > -PIPE_WIDTH);
      
      if (passedPipe) {
        setScore(s => s + 1);
      }

      if (newPipes.length === 0 || newPipes[newPipes.length - 1].x < GAME_WIDTH - PIPE_SPACING) {
        newPipes.push(generatePipes());
      }
      return newPipes;
    });

    // Collision detection
    const birdBottom = bird.y + BIRD_SIZE;
    if (birdBottom > GAME_HEIGHT || bird.y < 0) {
      setGameState(GameState.GameOver);
      return;
    }

    const currentPipe = pipes.find(pipe => 
      pipe.x < BIRD_LEFT_POSITION + BIRD_SIZE && 
      pipe.x + PIPE_WIDTH > BIRD_LEFT_POSITION
    );

    if (currentPipe) {
      const isCollidingTop = bird.y < currentPipe.topHeight;
      const isCollidingBottom = birdBottom > currentPipe.topHeight + PIPE_GAP;
      if (isCollidingTop || isCollidingBottom) {
        setGameState(GameState.GameOver);
        return;
      }
    }

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, bird.y, pipes]);

  useEffect(() => {
    if (gameState === GameState.Playing) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    } else {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    }

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameState, gameLoop]);


  return (
    <div className="flex justify-center items-center h-screen bg-gray-800">
      <div
        className="relative overflow-hidden bg-cyan-300 border-4 border-gray-700 rounded-lg shadow-2xl"
        style={{ width: GAME_WIDTH, height: GAME_HEIGHT }}
      >
        <div 
          className="absolute bottom-0 left-0 w-full h-28 bg-green-800 z-20"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,.2) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.2) 2px, transparent 2px)',
            backgroundSize: '30px 30px',
          }}
        ></div>
        <div className="absolute bottom-24 left-0 w-full h-4 bg-lime-400 z-20"></div>

        <BirdComponent bird={bird} />
        {pipes.map((pipe, index) => (
          <PipeComponent key={index} pipe={pipe} />
        ))}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 text-5xl font-bold text-white z-30"
          style={{ textShadow: '2px 2px 4px #000000' }}>
            {score}
        </div>
        {gameState === GameState.Start && (
          <div className="absolute inset-0 flex flex-col justify-center items-center bg-black bg-opacity-40 z-40">
            <h2 className="text-4xl font-bold text-white mb-4">Flappy Bird</h2>
            <p className="text-xl text-white">Click or Press Space to Start</p>
          </div>
        )}
        {gameState === GameState.GameOver && (
          <div className="absolute inset-0 flex flex-col justify-center items-center bg-black bg-opacity-40 z-40">
            <h2 className="text-5xl font-bold text-white mb-2" style={{ textShadow: '3px 3px 6px #000000' }}>Game Over</h2>
            <p className="text-2xl text-white mb-4">Your Score: {score}</p>
            <button
              onClick={resetGame}
              className="px-6 py-2 bg-blue-500 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 transition duration-300"
            >
              Restart
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
