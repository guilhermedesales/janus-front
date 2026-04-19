import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Target, Heart, Zap } from "lucide-react";
import { useAuth } from "../auth";
import { PASSWORD_POLICY_MESSAGE, isStrongPassword } from "../auth/utils/passwordUtils";
import { getSistemaIdOrThrow } from "../auth/utils/systemUtils";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import AnimatedLogo from "../components/auth/AnimatedLogo";
import { getApiErrorMessage } from "../service/api";

type Goal = "foco" | "relaxar" | "ambos" | null;

function Register() {
  const navigate = useNavigate();
  const { registerFlow } = useAuth();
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

    if (!isStrongPassword(senha)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await registerFlow({
        nome,
        email,
        senha,
        sistemaId: getSistemaIdOrThrow(),
      });

      navigate("/login");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel concluir o cadastro."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-gray-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Lado Esquerdo - Animação com Logo */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative hidden flex-1 flex-col items-center justify-center overflow-hidden bg-linear-to-br from-gray-50 to-gray-100 p-8 dark:from-slate-900 dark:to-slate-950 lg:flex"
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
          <h3 className="text-3xl font-bold text-gray-900 dark:text-slate-100">
            Comece Sua Jornada
          </h3>
          <p className="max-w-md text-gray-600 dark:text-slate-400">
            Crie sua conta e descubra como o Janus pode transformar sua produtividade e bem-estar.
          </p>
        </motion.div>
      </motion.div>

      {/* Lado Direito - Formulário */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative flex flex-1 items-center justify-center overflow-y-auto bg-white p-8 dark:bg-slate-950"
      >
        <div className="mx-auto w-full max-w-md space-y-8 py-8">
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
              <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Janus</h1>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Criar conta</h2>
            <p className="text-gray-600 dark:text-slate-400">Configure seu perfil para começar</p>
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
                className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-500/40 dark:bg-red-950/40 dark:text-red-300"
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
              placeholder="Minimo 8 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={8}
            />

            <p className="-mt-3 text-xs text-gray-500 dark:text-slate-400">
              {PASSWORD_POLICY_MESSAGE}
            </p>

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
                        ? "border-blue-500 bg-blue-50 shadow-md dark:border-blue-400 dark:bg-blue-900/35"
                        : "border-gray-200 bg-white hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-400",
                      icon: isSelected
                        ? "text-blue-600 dark:text-blue-300"
                        : "text-gray-400 dark:text-slate-500",
                      text: isSelected
                        ? "text-blue-900 dark:text-blue-200"
                        : "text-gray-700 dark:text-slate-200",
                    },
                    relaxar: {
                      border: isSelected
                        ? "border-pink-500 bg-pink-50 shadow-md dark:border-pink-400 dark:bg-pink-900/35"
                        : "border-gray-200 bg-white hover:border-pink-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-pink-400",
                      icon: isSelected
                        ? "text-pink-600 dark:text-pink-300"
                        : "text-gray-400 dark:text-slate-500",
                      text: isSelected
                        ? "text-pink-900 dark:text-pink-200"
                        : "text-gray-700 dark:text-slate-200",
                    },
                    ambos: {
                      border: isSelected
                        ? "border-purple-500 bg-purple-50 shadow-md dark:border-purple-400 dark:bg-purple-900/35"
                        : "border-gray-200 bg-white hover:border-purple-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-purple-400",
                      icon: isSelected
                        ? "text-purple-600 dark:text-purple-300"
                        : "text-gray-400 dark:text-slate-500",
                      text: isSelected
                        ? "text-purple-900 dark:text-purple-200"
                        : "text-gray-700 dark:text-slate-200",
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
                        <div className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                          {goal.description}
                        </div>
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
            <p className="text-gray-600 dark:text-slate-400">
              Já tem uma conta?{" "}
              <button
                onClick={() => navigate("/login")}
                className="font-semibold text-purple-600 transition-colors hover:text-purple-700 dark:text-purple-300 dark:hover:text-purple-200"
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
