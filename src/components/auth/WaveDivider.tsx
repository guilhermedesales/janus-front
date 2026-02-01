import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface WaveDividerProps {
  side?: "left" | "right";
}

interface Blob {
  id: number;
  startY: number;
  size: number;
  duration: number;
  delay: number;
  type: "fast" | "slow" | "drip" | "giant" | "tiny" | "explosion";
}

export default function WaveDivider({ side = "right" }: WaveDividerProps) {
  const isRight = side === "right";
  const [blobs, setBlobs] = useState<Blob[]>([]);

  useEffect(() => {
    const spawnBlob = () => {
      const types: Blob["type"][] = ["fast", "slow", "drip", "giant", "tiny", "explosion"];
      const randomType = types[Math.floor(Math.random() * types.length)];

      let size, duration;
      
      switch (randomType) {
        case "fast":
          size = 70 + Math.random() * 60;
          duration = 2.5 + Math.random() * 2;
          break;
        case "slow":
          size = 90 + Math.random() * 80;
          duration = 12 + Math.random() * 10;
          break;
        case "drip":
          size = 50 + Math.random() * 50;
          duration = 6 + Math.random() * 4;
          break;
        case "giant":
          size = 150 + Math.random() * 130;
          duration = 7 + Math.random() * 5;
          break;
        case "tiny":
          size = 25 + Math.random() * 25;
          duration = 3 + Math.random() * 2;
          break;
        case "explosion":
          size = 80 + Math.random() * 80;
          duration = 4 + Math.random() * 3;
          break;
      }

      const newBlob: Blob = {
        id: Date.now() + Math.random(),
        startY: 0.02 + Math.random() * 0.96,
        size,
        duration,
        delay: Math.random() * 1,
        type: randomType,
      };

      setBlobs((prev) => [...prev, newBlob]);

      setTimeout(() => {
        setBlobs((prev) => prev.filter((b) => b.id !== newBlob.id));
      }, (newBlob.duration + newBlob.delay) * 1000);
    };

    for (let i = 0; i < 6; i++) {
      setTimeout(() => spawnBlob(), i * 600);
    }

    const interval = setInterval(() => {
      if (Math.random() > 0.1) spawnBlob();
    }, 1200 + Math.random() * 2000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  const initialPath = isRight
    ? "M 0,0 L 0.97,0 L 0.97,0.1 C 0.96,0.25 0.98,0.4 0.97,0.55 C 0.98,0.7 0.96,0.85 0.97,1 L 0,1 Z"
    : "M 0.03,0 L 1,0 L 1,1 L 0.03,1 C 0.02,0.85 0.04,0.7 0.03,0.55 C 0.02,0.4 0.04,0.25 0.03,0.1 Z";

  const animatePaths = isRight
    ? [
        "M 0,0 L 0.97,0 L 0.97,0.1 C 0.96,0.25 0.98,0.4 0.97,0.55 C 0.98,0.7 0.96,0.85 0.97,1 L 0,1 Z",
        "M 0,0 L 0.95,0 L 0.95,0 C 0.99,0.15 0.94,0.3 0.97,0.5 C 0.94,0.7 0.99,0.85 0.95,1 L 0,1 Z",
        "M 0,0 L 0.97,0 L 0.97,0.1 C 0.96,0.25 0.98,0.4 0.97,0.55 C 0.98,0.7 0.96,0.85 0.97,1 L 0,1 Z",
      ]
    : [
        "M 0.03,0 L 1,0 L 1,1 L 0.03,1 C 0.02,0.85 0.04,0.7 0.03,0.55 C 0.02,0.4 0.04,0.25 0.03,0.1 Z",
        "M 0.05,0 L 1,0 L 1,1 L 0.05,1 C 0.01,0.7 0.06,0.5 0.03,0.3 C 0.01,0.15 0.05,0 0.05,0 Z",
        "M 0.03,0 L 1,0 L 1,1 L 0.03,1 C 0.02,0.85 0.04,0.7 0.03,0.55 C 0.02,0.4 0.04,0.25 0.03,0.1 Z",
      ];

  return (
    <>
      <svg width="0" height="0">
        <defs>
          <clipPath id={`wave-clip-${side}`} clipPathUnits="objectBoundingBox">
            <motion.path
              d={initialPath}
              animate={{ d: animatePaths }}
              transition={{
                duration: 28,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          </clipPath>
        </defs>
      </svg>

      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 50,
          filter: "blur(22px) contrast(32)",
          clipPath: `url(#wave-clip-${side})`,
        }}
      >
        {blobs.map((blob) => {
          let xMovement, yMovement, scalePattern, easingCurve;

          switch (blob.type) {
            case "fast":
              xMovement = isRight
                ? [0, -150, -80, -220, -120]
                : [0, -150, -80, -220, -120];
              yMovement = [0, -80, 40, -60, 80];
              scalePattern = [0, 1.5, 1.6, 1.4, 0];
              easingCurve = [0.87, 0, 0.13, 1];
              break;

            case "slow":
              xMovement = isRight
                ? [0, -50, -45, -75, -60]
                : [0, -50, -45, -75, -60];
              yMovement = [0, -25, 12, -18, 28];
              scalePattern = [0, 0.8, 1.2, 1.15, 0];
              easingCurve = [0.16, 0.08, 0.16, 1];
              break;

            case "drip":
              xMovement = isRight
                ? [0, -180, -320, -480, -420]
                : [0, -180, -320, -480, -420];
              yMovement = [0, 60, 150, 240, 310];
              scalePattern = [0, 0.6, 1.4, 1.9, 0.4];
              easingCurve = [0.17, 0.89, 0.32, 1.28];
              break;

            case "giant":
              xMovement = isRight
                ? [0, -100, -160, -250, -200]
                : [0, -100, -160, -250, -200];
              yMovement = [0, -50, -25, 30, 60];
              scalePattern = [0, 1.1, 1.35, 1.45, 0];
              easingCurve = [0.37, 0.07, 0.17, 0.93];
              break;

            case "tiny":
              xMovement = isRight
                ? [0, -110, -70, -180, -130]
                : [0, -110, -70, -180, -130];
              yMovement = [0, -90, 30, -60, 70];
              scalePattern = [0, 1.4, 1.5, 1.2, 0];
              easingCurve = [0.9, -0.7, 0.2, 1.7];
              break;

            case "explosion":
              xMovement = isRight
                ? [0, -200, -100, -280, -140]
                : [0, -200, -100, -280, -140];
              yMovement = [0, -100, 50, -40, 90];
              scalePattern = [0, 1.8, 2.2, 1.5, 0];
              easingCurve = [0.68, -0.55, 0.27, 1.55];
              break;

            default:
              xMovement = isRight ? [0, -80, -40, -140, -70] : [0, -80, -40, -140, -70];
              yMovement = [0, -40, 20, -30, 50];
              scalePattern = [0, 1.2, 1.3, 1.1, 0];
              easingCurve = [0.5, 0.1, 0.3, 0.95];
          }

          const borderRadius =
            blob.type === "drip"
              ? [
                  "50% 50% 50% 50%",
                  "45% 55% 40% 60%",
                  "40% 60% 35% 65%",
                  "38% 62% 32% 68%",
                  "35% 65% 28% 72%",
                ]
              : blob.type === "explosion"
              ? [
                  "50% 50% 50% 50%",
                  "30% 70% 70% 30%",
                  "70% 30% 30% 70%",
                  "40% 60% 60% 40%",
                ]
              : [
                  `${35 + Math.random() * 30}% ${45 + Math.random() * 30}% ${45 + Math.random() * 30}% ${35 + Math.random() * 30}%`,
                  `${45 + Math.random() * 30}% ${35 + Math.random() * 30}% ${55 + Math.random() * 20}% ${45 + Math.random() * 20}%`,
                  `${40 + Math.random() * 25}% ${50 + Math.random() * 25}% ${35 + Math.random() * 30}% ${55 + Math.random() * 20}%`,
                  `${45 + Math.random() * 20}% ${45 + Math.random() * 20}% ${45 + Math.random() * 20}% ${45 + Math.random() * 20}%`,
                ];

          return (
            <motion.div
              key={blob.id}
              className="absolute"
              style={{
                width: blob.size,
                height: blob.type === "drip" ? blob.size * 2.2 : blob.type === "explosion" ? blob.size * 0.8 : blob.size,
                top: `${blob.startY * 100}vh`,
                left: isRight ? "95%" : "5%",
                background: `
                  radial-gradient(
                    ${blob.type === "drip" ? "ellipse" : "circle"} at ${30 + Math.random() * 20}% ${blob.type === "drip" ? "12" : 30 + Math.random() * 20}%,
                    rgba(236,72,153,${0.92 + Math.random() * 0.08}) 0%,
                    rgba(167,139,250,${0.7 + Math.random() * 0.25}) 38%,
                    rgba(96,165,250,${0.3 + Math.random() * 0.3}) 60%,
                    transparent 100%
                  )
                `,
              }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{
                scale: scalePattern,
                opacity: [0, 1, 1, 0.88 + Math.random() * 0.12, 0],
                x: xMovement,
                y: yMovement,
                rotate:
                  blob.type === "drip"
                    ? [0, -12, -22, -32, -40]
                    : blob.type === "explosion"
                    ? [0, -45, 30, -60, 0]
                    : [0, -(Math.random() * 25 - 12.5), -(Math.random() * 35 - 17.5), 0],
                borderRadius,
              }}
              transition={{
                duration: blob.duration,
                delay: blob.delay,
                ease: easingCurve,
              }}
            />
          );
        })}
      </div>
    </>
  );
}