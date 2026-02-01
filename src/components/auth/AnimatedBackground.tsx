import { motion } from "framer-motion";

export default function AnimatedBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Gradiente animado de fundo */}
      <motion.div
        className="absolute inset-0 bg-linear-to-br from-blue-50 via-purple-50 to-pink-50"
        animate={{
          background: [
            "linear-gradient(to bottom right, #eff6ff, #faf5ff, #fdf2f8)",
            "linear-gradient(to bottom right, #dbeafe, #f3e8ff, #fce7f3)",
            "linear-gradient(to bottom right, #eff6ff, #faf5ff, #fdf2f8)",
          ],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Círculo desfocado animado */}
      <motion.div
        className="absolute w-96 h-96 rounded-full blur-3xl opacity-30"
        style={{
          background: "radial-gradient(circle, #a78bfa 0%, #ec4899 100%)",
        }}
        animate={{
          x: ["20%", "60%", "20%"],
          y: ["20%", "60%", "20%"],
          scale: [1, 1.3, 1],
          background: [
            "radial-gradient(circle, #a78bfa 0%, #ec4899 100%)",
            "radial-gradient(circle, #60a5fa 0%, #a78bfa 100%)",
            "radial-gradient(circle, #a78bfa 0%, #ec4899 100%)",
          ],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Segundo círculo desfocado */}
      <motion.div
        className="absolute w-72 h-72 rounded-full blur-3xl opacity-20"
        style={{
          background: "radial-gradient(circle, #60a5fa 0%, #34d399 100%)",
        }}
        animate={{
          x: ["60%", "20%", "60%"],
          y: ["60%", "30%", "60%"],
          scale: [1.2, 1, 1.2],
          background: [
            "radial-gradient(circle, #60a5fa 0%, #34d399 100%)",
            "radial-gradient(circle, #34d399 0%, #fbbf24 100%)",
            "radial-gradient(circle, #60a5fa 0%, #34d399 100%)",
          ],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  );
}
