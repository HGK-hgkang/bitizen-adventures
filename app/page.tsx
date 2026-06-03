// @ts-nocheck
"use client";
import "regenerator-runtime/runtime";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { GameEngine } from "react-game-engine";
import Matter from "matter-js";
import "./globals.css";

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;

const touchInput = { left: false, right: false, jump: false };

// --- 1. 게임 렌더링 컴포넌트 ---
const Bitizen = (props: any) => {
  const width = props.size[0];
  const height = props.size[1];
  const x = props.body.position.x - width / 2;
  const y = props.body.position.y - height / 2;
  const isPowerful = props.isPowerful;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundImage: `url('${props.image}')`,
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        border: isPowerful ? "4px solid gold" : "none",
        borderRadius: "50%",
        transition: "width 0.2s, height 0.2s",
      }}
    />
  );
};

const Box = (props: any) => {
  const width = props.size[0];
  const height = props.size[1];
  const x = props.body.position.x - width / 2;
  const y = props.body.position.y - height / 2;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundColor: props.color || "transparent",
        backgroundImage: props.image ? `url('${props.image}')` : "none",
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        color: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "10px",
        fontWeight: "bold",
        textAlign: "center",
      }}
    >
      {props.label}
    </div>
  );
};

const Coin = (props: any) => {
  const width = props.size[0];
  const height = props.size[1];
  const x = props.body.position.x - width / 2;
  const y = props.body.position.y - height / 2;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        borderRadius: "50%",
        backgroundColor: "#ffd700",
        backgroundImage: `url('${props.image}')`,
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        boxShadow: "0 0 8px rgba(255, 215, 0, 0.8)",
      }}
    />
  );
};

// --- 2. 게임 물리 및 로직 엔진 시스템 ---
const GameSystems = (entities: any, { input }: any) => {
  const engine = entities.physics.engine;
  const bitizen = entities.bitizen.body;

  const { payload } = input.find((x: any) => x.name === "onKeyDown") || {};
  if (payload) {
    const key = payload.key;
    if (key === "ArrowLeft") {
      Matter.Body.setVelocity(bitizen, { x: -5, y: bitizen.velocity.y });
    }
    if (key === "ArrowRight") {
      Matter.Body.setVelocity(bitizen, { x: 5, y: bitizen.velocity.y });
    }
    if (key === " " && Math.abs(bitizen.velocity.y) < 0.1) {
      Matter.Body.applyForce(bitizen, bitizen.position, { x: 0, y: -0.08 });
    }
  }

  if (touchInput.left) {
    Matter.Body.setVelocity(bitizen, { x: -5, y: bitizen.velocity.y });
  }
  if (touchInput.right) {
    Matter.Body.setVelocity(bitizen, { x: 5, y: bitizen.velocity.y });
  }
  if (touchInput.jump && Math.abs(bitizen.velocity.y) < 0.1) {
    Matter.Body.applyForce(bitizen, bitizen.position, { x: 0, y: -0.08 });
    touchInput.jump = false;
  }

  Matter.Engine.update(engine);
  return entities;
};

// --- 3. 메인 게임 컨테이너 ---
export default function Home() {
  const [isMounted, setIsMounted] = useState(false);
  const [score, setScore] = useState(0);
  const [isPowerful, setIsPowerful] = useState(false);
  const [gameState, setGameState] = useState<"playing" | "gameover" | "won">(
    "playing"
  );
  const [entities, setEntities] = useState<any>(null);
  const [scale, setScale] = useState(1);

  const isPowerfulRef = useRef(false);
  const gameStateRef = useRef<"playing" | "gameover" | "won">("playing");
  const collectedCoinsRef = useRef<Set<number>>(new Set());

  const bitizenImage = "/logo.png.jpg";

  useEffect(() => {
    isPowerfulRef.current = isPowerful;
  }, [isPowerful]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const updateScale = useCallback(() => {
    const padding = 16;
    const controlsHeight = 100;
    const availableW = window.innerWidth - padding;
    const availableH = window.innerHeight - controlsHeight - padding;
    const next = Math.min(availableW / GAME_WIDTH, availableH / GAME_HEIGHT, 1);
    setScale(next);
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    updateScale();
    window.addEventListener("resize", updateScale);
    window.addEventListener("orientationchange", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      window.removeEventListener("orientationchange", updateScale);
    };
  }, [isMounted, updateScale]);

  const removeCoinEntity = useCallback(
    (world: Matter.World, coinBody: Matter.Body, entityKey: string) => {
      if (collectedCoinsRef.current.has(coinBody.id)) return;
      collectedCoinsRef.current.add(coinBody.id);
      Matter.World.remove(world, coinBody);

      setScore((s) => s + 1);
      setIsPowerful(true);
      isPowerfulRef.current = true;
      setTimeout(() => {
        setIsPowerful(false);
        isPowerfulRef.current = false;
      }, 3000);

      setEntities((prev: any) => {
        if (!prev) return prev;
        const next = { ...prev };
        delete next[entityKey];
        next.bitizen = { ...next.bitizen, isPowerful: true };
        return next;
      });

      setTimeout(() => {
        setEntities((prev: any) => {
          if (!prev?.bitizen) return prev;
          return {
            ...prev,
            bitizen: { ...prev.bitizen, isPowerful: false },
          };
        });
      }, 3000);
    },
    []
  );

  const buildWorld = useCallback(() => {
    collectedCoinsRef.current = new Set();

    const engine = Matter.Engine.create({ enableSleeping: false });
    const world = engine.world;
    world.gravity.y = 1.0;

    const floor = Matter.Bodies.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT - 20,
      GAME_WIDTH,
      40,
      { isStatic: true, label: "floor" }
    );
    const bitizen = Matter.Bodies.circle(100, 500, 20, {
      restitution: 0.5,
      label: "bitizen",
      friction: 0.01,
    });

    const coinDefs = [
      { key: "coin1", x: 250, y: 480 },
      { key: "coin2", x: 400, y: 400 },
      { key: "coin3", x: 550, y: 320 },
    ];

    const coins = coinDefs.map(({ key, x, y }) => ({
      key,
      body: Matter.Bodies.circle(x, y, 18, {
        isStatic: true,
        isSensor: true,
        label: "coin",
      }),
    }));

    const regulators = [
      Matter.Bodies.rectangle(400, 540, 50, 50, {
        isStatic: true,
        label: "regulator",
      }),
      Matter.Bodies.rectangle(600, 540, 50, 50, {
        isStatic: true,
        label: "regulator",
      }),
    ];

    const helper = Matter.Bodies.rectangle(700, 540, 60, 80, {
      isStatic: true,
      isSensor: true,
      label: "helper",
    });
    const boss = Matter.Bodies.rectangle(750, 200, 80, 80, {
      isStatic: true,
      label: "boss",
    });

    Matter.World.add(world, [
      floor,
      bitizen,
      ...coins.map((c) => c.body),
      ...regulators,
      helper,
      boss,
    ]);

    Matter.Events.on(engine, "collisionStart", (event) => {
      if (gameStateRef.current !== "playing") return;

      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;

        const isBitizenCoin =
          (bodyA.label === "bitizen" && bodyB.label === "coin") ||
          (bodyA.label === "coin" && bodyB.label === "bitizen");
        if (isBitizenCoin) {
          const coinBody = bodyA.label === "coin" ? bodyA : bodyB;
          const match = coins.find((c) => c.body.id === coinBody.id);
          if (match) {
            removeCoinEntity(world, coinBody, match.key);
          }
        }

        const isBitizenRegulator =
          (bodyA.label === "bitizen" && bodyB.label === "regulator") ||
          (bodyA.label === "regulator" && bodyB.label === "bitizen");
        if (isBitizenRegulator && !isPowerfulRef.current) {
          setGameState("gameover");
        }

        const isBitizenBoss =
          bodyA.label === "bitizen" && bodyB.label === "boss";
        if (isBitizenBoss && bitizen.velocity.y > 0 && isPowerfulRef.current) {
          setGameState("won");
        }
      });
    });

    const entityMap: Record<string, unknown> = {
      physics: { engine, world },
      bitizen: {
        body: bitizen,
        size: [40, 40],
        image: bitizenImage,
        isPowerful: false,
        renderer: Bitizen,
      },
      floor: {
        body: floor,
        size: [GAME_WIDTH, 40],
        color: "#88540b",
        renderer: Box,
      },
      regulator1: {
        body: regulators[0],
        size: [60, 60],
        image: "/MFDS.png",
        renderer: Box,
      },
      regulator2: {
        body: regulators[1],
        size: [60, 60],
        image: "/EMA.png",
        renderer: Box,
      },
      helper: {
        body: helper,
        size: [60, 80],
        image: "/donga.png",
        renderer: Box,
      },
      boss: {
        body: boss,
        size: [90, 90],
        image: "/FDA.png",
        renderer: Box,
      },
    };

    coins.forEach(({ key, body }) => {
      entityMap[key] = {
        body,
        size: [36, 36],
        image: "/coin.png",
        renderer: Coin,
      };
    });

    return entityMap;
  }, [bitizenImage, removeCoinEntity]);

  useEffect(() => {
    if (!isMounted || gameState !== "playing") return;
    setEntities(buildWorld());
  }, [isMounted, gameState, buildWorld]);

  const handleRestart = () => {
    touchInput.left = false;
    touchInput.right = false;
    touchInput.jump = false;
    setScore(0);
    setIsPowerful(false);
    isPowerfulRef.current = false;
    setGameState("playing");
  };

  const bindTouch =
    (key: "left" | "right" | "jump", active: boolean) => (e: React.TouchEvent | React.MouseEvent) => {
      e.preventDefault();
      touchInput[key] = active;
      if (key === "jump" && active) {
        touchInput.jump = true;
      }
    };

  if (!isMounted) {
    return (
      <div className="screen-center loading-screen">
        <h2>Loading Bitizen Adventures...</h2>
      </div>
    );
  }

  if (gameState !== "playing") {
    return (
      <div
        className={`screen-center end-screen ${gameState === "gameover" ? "end-screen--lose" : "end-screen--win"}`}
      >
        <h1>{gameState === "gameover" ? "GAME OVER" : "YOU WIN!"}</h1>
        <p>Score: {score}</p>
        <button type="button" className="restart-btn" onClick={handleRestart}>
          RESTART
        </button>
      </div>
    );
  }

  return (
    <div className="game-page">
      <div
        className="game-scaler"
        style={{
          width: GAME_WIDTH * scale,
          height: GAME_HEIGHT * scale,
        }}
      >
        <div
          className="game-viewport"
          style={{
            width: GAME_WIDTH,
            height: GAME_HEIGHT,
            transform: `scale(${scale})`,
          }}
        >
          <div className="hud">
            <div>Score: {score}</div>
            <div className={isPowerful ? "hud--powerful" : ""}>
              {isPowerful ? "POWERFUL!" : "Normal"}
            </div>
          </div>
          {entities && (
            <GameEngine
              style={{ width: "100%", height: "100%" }}
              systems={[GameSystems]}
              entities={entities}
            />
          )}
        </div>
      </div>

      <div className="touch-controls" aria-label="게임 조작">
        <div className="touch-controls__row">
          <button
            type="button"
            className="touch-btn"
            onTouchStart={bindTouch("left", true)}
            onTouchEnd={bindTouch("left", false)}
            onMouseDown={bindTouch("left", true)}
            onMouseUp={bindTouch("left", false)}
            onMouseLeave={bindTouch("left", false)}
          >
            ◀
          </button>
          <button
            type="button"
            className="touch-btn touch-btn--jump"
            onTouchStart={bindTouch("jump", true)}
            onTouchEnd={bindTouch("jump", false)}
            onMouseDown={bindTouch("jump", true)}
            onMouseUp={bindTouch("jump", false)}
            onMouseLeave={bindTouch("jump", false)}
          >
            JUMP
          </button>
          <button
            type="button"
            className="touch-btn"
            onTouchStart={bindTouch("right", true)}
            onTouchEnd={bindTouch("right", false)}
            onMouseDown={bindTouch("right", true)}
            onMouseUp={bindTouch("right", false)}
            onMouseLeave={bindTouch("right", false)}
          >
            ▶
          </button>
        </div>
        <p className="touch-hint">키보드: ← → 스페이스 | 터치: 버튼 사용</p>
      </div>
    </div>
  );
}
