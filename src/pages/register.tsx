import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Target, Heart, Zap } from "lucide-react";
import { register } from "../service/auth.service";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import AnimatedLogo from "../components/auth/AnimatedLogo";
import AnimatedBackground from "../components/auth/AnimatedBackground";
import WaveDivider from "../components/auth/WaveDivider";

type Goal = "foco" | "relaxar" | "ambos" | null;

function Register() {
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [objetivo, setObjetivo] = useState<Goal>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const goals = [
    {
      id: "foco" as Goal,
      icon: Target,
      label: "Foco",
      description: "Maximizar produtividade",
    },
    {
      id: "relaxar" as Goal,
      icon: Heart,
      label: "Relaxar",
      description: "Reduzir stress",
    },
    {
      id: "ambos" as Goal,
      icon: Zap,
      label: "Ambos",
      description: "Equilíbrio completo",
    },
  ];

  async function registrar(event: React.FormEvent) {
    event.preventDefault();

    if (!objetivo) {
      setError("Por favor, selecione seu objetivo principal");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register({ nome, email, senha });
      navigate("/login");
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao registrar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Lado Esquerdo - Animação com Logo */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="hidden lg:flex flex-1 bg-linear-to-br from-gray-50 to-gray-100 flex-col items-center justify-center p-8 relative overflow-hidden"
        style={{ clipPath: "url(#wave-clip-right)" }}
      >
        {/* <WaveDivider side="right" /> */}
        {/* <AnimatedBackground /> */}
        <AnimatedLogo size={140} />
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="mt-12 text-center space-y-4 z-10"
        >
          <h3 className="text-3xl font-bold text-gray-900">Comece Sua Jornada</h3>
          <p className="text-gray-600 max-w-md">
            Crie sua conta e descubra como o Janus pode transformar sua produtividade e bem-estar.
          </p>
        </motion.div>
      </motion.div>

      {/* Lado Direito - Formulário */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex-1 bg-white flex items-center justify-center p-8 overflow-y-auto relative"
      >
        <div className="w-full max-w-md space-y-8 py-8">
          {/* Logo e Título */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="space-y-2"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-purple-400 to-purple-500 flex items-center justify-center p-2 shadow-lg">
                <img
                  src="/logo.png"
                  alt="Janus"
                  className="w-full h-full object-contain brightness-0 invert"
                />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Janus</h1>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">Criar conta</h2>
            <p className="text-gray-600">Configure seu perfil para começar</p>
          </motion.div>

          {/* Formulário */}
          <motion.form
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            onSubmit={registrar}
            className="space-y-6"
          >
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm"
              >
                {error}
              </motion.div>
            )}

            <Input
              type="text"
              label="Nome"
              placeholder="Seu nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
            />

            <Input
              type="email"
              label="Email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              type="password"
              label="Senha"
              placeholder="Mínimo 6 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={6}
            />

            {/* Seleção de Objetivo */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                Qual é seu objetivo principal?
              </label>
              <div className="grid grid-cols-3 gap-3">
                {goals.map((goal) => {
                  const Icon = goal.icon;
                  const isSelected = objetivo === goal.id;

                  // Cores específicas para cada objetivo
                  const colorClasses = {
                    foco: {
                      border: isSelected
                        ? "border-blue-500 bg-blue-50 shadow-md"
                        : "border-gray-200 hover:border-blue-300",
                      icon: isSelected ? "text-blue-600" : "text-gray-400",
                      text: isSelected ? "text-blue-900" : "text-gray-700",
                    },
                    relaxar: {
                      border: isSelected
                        ? "border-pink-500 bg-pink-50 shadow-md"
                        : "border-gray-200 hover:border-pink-300",
                      icon: isSelected ? "text-pink-600" : "text-gray-400",
                      text: isSelected ? "text-pink-900" : "text-gray-700",
                    },
                    ambos: {
                      border: isSelected
                        ? "border-purple-500 bg-purple-50 shadow-md"
                        : "border-gray-200 hover:border-purple-300",
                      icon: isSelected ? "text-purple-600" : "text-gray-400",
                      text: isSelected ? "text-purple-900" : "text-gray-700",
                    },
                  };

                  const colors = goal.id ? colorClasses[goal.id] : colorClasses.ambos;

                  return (
                    <motion.button
                      key={goal.id}
                      type="button"
                      onClick={() => setObjetivo(goal.id)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`
                        p-4 rounded-xl border-2 transition-all duration-200
                        flex flex-col items-center gap-2 text-center
                        ${colors.border}
                      `}
                    >
                      <Icon size={24} className={colors.icon} />
                      <div>
                        <div className={`font-semibold text-sm ${colors.text}`}>{goal.label}</div>
                        <div className="text-xs text-gray-500 mt-1">{goal.description}</div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <Button type="submit" variant="secondary" isLoading={loading} showArrow>
              Criar conta
            </Button>
          </motion.form>

          {/* Link para Login */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-center"
          >
            <p className="text-gray-600">
              Já tem uma conta?{" "}
              <button
                onClick={() => navigate("/login")}
                className="text-purple-600 hover:text-purple-700 font-semibold transition-colors"
              >
                Entrar
              </button>
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export default Register;
