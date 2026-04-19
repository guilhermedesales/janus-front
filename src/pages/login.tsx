import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../auth";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import AnimatedBackground from "../components/auth/AnimatedBackground";
import WaveDivider from "../components/auth/WaveDivider";
import { getApiErrorMessage } from "../service/api";
import { getSistemaIdOrThrow } from "../auth/utils/systemUtils";

function Login() {
  const navigate = useNavigate();
  const { startLoginFlow } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logar(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await startLoginFlow({
        email,
        senha,
        sistemaId: getSistemaIdOrThrow(),
      });

      navigate("/login/verificacao");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel iniciar o login."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-gray-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Lado Esquerdo - Formulário */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 flex flex-1 items-center justify-center bg-slate-50 p-8 dark:bg-slate-950"
      >
        <div className="w-full max-w-md space-y-8">
          {/* Logo Centralizada */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="flex flex-col items-center mb-8"
          >
            <img src="/logo.png" alt="Janus" className="w-20 h-20 mb-3" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-slate-100">Janus</h1>
          </motion.div>

          {/* Título */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="space-y-2 text-center"
          >
            <h2 className="text-3xl font-bold text-gray-900 dark:text-slate-100">
              Bem-vindo de volta
            </h2>
            <p className="text-gray-600 dark:text-slate-400">
              Entre para continuar sua jornada de produtividade
            </p>
          </motion.div>

          {/* Formulário */}
          <motion.form
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            onSubmit={logar}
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
              type="email"
              label="Email"
              placeholder="seu@email.com"
              className="focus:ring-teal-500"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              type="password"
              label="Senha"
              placeholder="••••••••"
              className="focus:ring-teal-500"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />

            <Button type="submit" variant="primary" isLoading={loading} showArrow>
              Entrar e receber código
            </Button>

            <div className="text-right">
              <button
                type="button"
                onClick={() => navigate("/esqueci-senha")}
                className="text-sm font-medium text-teal-600 transition-colors hover:text-teal-700 dark:text-teal-300 dark:hover:text-teal-200"
              >
                Esqueci minha senha
              </button>
            </div>
          </motion.form>

          {/* Link para Registro */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-center"
          >
            <p className="text-gray-600 dark:text-slate-400">
              Não tem uma conta?{" "}
              <button
                onClick={() => navigate("/registrar")}
                className="font-semibold text-teal-600 transition-colors hover:text-teal-700 dark:text-teal-300 dark:hover:text-teal-200"
              >
                Criar conta
              </button>
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* Lado Direito - Animação */}
      <motion.div
        initial={{ x: 60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.25, 0.8, 0.25, 1] }}
        className="relative hidden flex-1 items-center justify-center overflow-hidden lg:flex"
        style={{ clipPath: "url(#wave-clip-left)" }}
      >
        <AnimatedBackground />
        <div className="pointer-events-none absolute inset-0 bg-slate-950/65 opacity-0 transition-opacity dark:opacity-100" />
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="relative z-10 text-center space-y-6 px-8"
        >
          <h3 className="text-4xl font-bold text-slate-900 dark:text-slate-100">
            Equilibre Foco e Relaxamento
          </h3>
          <p className="mx-auto max-w-md text-lg text-slate-700 dark:text-slate-200">
            O Janus ajuda você a organizar tarefas com inteligência e recuperar energia com técnicas
            de relaxamento guiadas.
          </p>
        </motion.div>
        <WaveDivider side="left" />
      </motion.div>
    </div>
  );
}

export default Login;
