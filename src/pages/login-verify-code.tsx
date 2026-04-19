import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";
import { OtpCodeInput } from "../components/auth";
import { useAuth } from "../auth";
import { getApiErrorMessage } from "../service/api";

export default function LoginVerifyCode() {
  const navigate = useNavigate();
  const { verifyLoginCodeFlow } = useAuth();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (code.length !== 6) {
      setError("Informe os 6 digitos do codigo de verificacao.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await verifyLoginCodeFlow({ code });

      if (response.stepUpRequired) {
        navigate("/login/step-up");
        return;
      }

      navigate("/home");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel validar o codigo."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-slate-950">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6 rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
            Verificacao de Login
          </h1>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            Digite o codigo enviado para concluir o login no Janus.
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        <form onSubmit={handleSubmit} className="space-y-6">
          <OtpCodeInput value={code} onChange={setCode} length={6} autoFocus disabled={loading} />

          <Button type="submit" isLoading={loading} showArrow disabled={code.length !== 6}>
            Validar codigo
          </Button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-sm font-medium text-teal-600 hover:text-teal-700 dark:text-teal-300 dark:hover:text-teal-200"
          >
            Voltar para login
          </button>
        </div>
      </motion.div>
    </div>
  );
}
