import { motion } from "framer-motion";

interface AnimatedLogoProps {
  size?: number;
}

export default function AnimatedLogo({ size = 120 }: AnimatedLogoProps) {
  const circleSize = size * 1.5;

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: circleSize, height: circleSize }}
    >
      {/* Círculo tracejado rotativo */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute inset-0 rounded-full border-3 border-dashed border-purple-300/40"
        style={{
          width: circleSize,
          height: circleSize,
        }}
      />

      {/* Logo central */}
      <div className="absolute inset-0 flex items-center justify-center">
        <motion.img
          src="/logo.png"
          alt="Janus Logo"
          className="object-contain drop-shadow-lg"
          style={{ width: size, height: size }}
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>
    </div>
  );
}
