import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { login } from "../service/auth.service";
import Input from "../components/ui/Input";
import Button from "../components/ui/Button";
import AnimatedBackground from "../components/auth/AnimatedBackground";
import WaveDivider from "../components/auth/WaveDivider";

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logar(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await login({ email, senha });
      console.log("JWT:", response.token);
      navigate("/home");
    } catch (err: any) {
      setError(err.response?.data?.message || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      {/* Lado Esquerdo - Formulário */}
      <motion.div
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex-1 bg-white flex items-center justify-center p-8 relative z-10"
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
            <h1 className="text-3xl font-bold text-gray-900">Janus</h1>
          </motion.div>

          {/* Título */}
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="space-y-2 text-center"
          >
            <h2 className="text-3xl font-bold text-gray-900">Bem-vindo de volta</h2>
            <p className="text-gray-600">Entre para continuar sua jornada de produtividade</p>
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
                className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm"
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
              Entrar
            </Button>
          </motion.form>

          {/* Link para Registro */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="text-center"
          >
            <p className="text-gray-600">
              Não tem uma conta?{" "}
              <button
                onClick={() => navigate("/registrar")}
                className="text-teal-600 hover:text-teal-700 font-semibold transition-colors"
              >
                Criar conta
              </button>
            </p>
          </motion.div>
        </div>
      </motion.div>

      {/* Lado Direito - Animação */}
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="hidden lg:flex flex-1 relative items-center justify-center overflow-hidden"
        style={{ clipPath: "url(#wave-clip-left)" }}
      >
        <AnimatedBackground />
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="relative z-10 text-center space-y-6 px-8"
        >
          <h3 className="text-4xl font-bold text-gray-900">Equilibre Foco e Relaxamento</h3>
          <p className="text-lg text-gray-700 max-w-md mx-auto">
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
