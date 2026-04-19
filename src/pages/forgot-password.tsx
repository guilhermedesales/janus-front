import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";
import Input from "../components/ui/Input";
import { OtpCodeInput } from "../components/auth";
import { useAuth } from "../auth";
import { PASSWORD_POLICY_MESSAGE, isStrongPassword } from "../auth/utils/passwordUtils";
import { getSistemaIdOrThrow } from "../auth/utils/systemUtils";
import { getApiErrorMessage } from "../service/api";

type ForgotStep = "request" | "verify" | "confirm";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { requestForgotPasswordFlow, verifyForgotPasswordCodeFlow, confirmForgotPasswordFlow } =
    useAuth();

  const [step, setStep] = useState<ForgotStep>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = useMemo(() => {
    if (step === "request") return "Esqueci Minha Senha";
    if (step === "verify") return "Validar Codigo";
    return "Definir Nova Senha";
  }, [step]);

  async function handleRequest(event: React.FormEvent) {
    event.preventDefault();

    setLoading(true);
    setError(null);

    try {
      await requestForgotPasswordFlow({ email });
      setStep("verify");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel enviar o codigo."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();

    if (code.length !== 6) {
      setError("Informe os 6 digitos do codigo recebido por email.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await verifyForgotPasswordCodeFlow({ email, code });
      setStep("confirm");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel validar o codigo."));
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm(event: React.FormEvent) {
    event.preventDefault();

    if (!isStrongPassword(novaSenha)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }

    if (novaSenha !== confirmarNovaSenha) {
      setError("A confirmacao da senha nao confere.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await confirmForgotPasswordFlow({
        novaSenha,
        confirmarNovaSenha,
        sistemaId: getSistemaIdOrThrow(),
      });

      navigate("/home");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel redefinir a senha."));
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{title}</h1>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            {step === "request" && "Informe seu e-mail para receber o codigo."}
            {step === "verify" && "Digite o codigo recebido para continuar."}
            {step === "confirm" && "Defina a nova senha para entrar automaticamente."}
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <Input
              type="email"
              label="Email"
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <Button type="submit" isLoading={loading} showArrow>
              Enviar codigo
            </Button>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleVerify} className="space-y-6">
            <Input
              type="email"
              label="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <OtpCodeInput value={code} onChange={setCode} length={6} autoFocus disabled={loading} />

            <Button type="submit" isLoading={loading} showArrow disabled={code.length !== 6}>
              Validar codigo
            </Button>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <Input
              type="password"
              label="Nova senha"
              placeholder="Nova senha"
              value={novaSenha}
              onChange={(event) => setNovaSenha(event.target.value)}
              minLength={8}
              required
            />

            <Input
              type="password"
              label="Confirmar nova senha"
              placeholder="Confirmar nova senha"
              value={confirmarNovaSenha}
              onChange={(event) => setConfirmarNovaSenha(event.target.value)}
              minLength={8}
              required
            />

            <p className="text-xs text-gray-500 dark:text-slate-400">{PASSWORD_POLICY_MESSAGE}</p>

            <Button type="submit" isLoading={loading} showArrow>
              Salvar e entrar
            </Button>
          </form>
        )}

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
