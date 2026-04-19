import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Button from "../components/ui/Button";
import ErrorMessage from "../components/ui/ErrorMessage";
import Input from "../components/ui/Input";
import { OtpCodeInput } from "../components/auth";
import { useAuth } from "../auth";
import { PASSWORD_POLICY_MESSAGE, isStrongPassword } from "../auth/utils/passwordUtils";
import { getApiErrorMessage } from "../service/api";

type ChangePasswordStep = "request" | "verify" | "success";

export default function ChangePassword() {
  const navigate = useNavigate();
  const { startChangePasswordFlow, verifyChangePasswordCodeFlow } = useAuth();

  const [step, setStep] = useState<ChangePasswordStep>("request");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
  const [code, setCode] = useState("");
  const [revogarSessoes, setRevogarSessoes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(event: React.FormEvent) {
    event.preventDefault();

    if (!isStrongPassword(novaSenha)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }

    if (novaSenha !== confirmarNovaSenha) {
      setError("A confirmacao da nova senha nao confere.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await startChangePasswordFlow({
        senhaAtual,
        novaSenha,
        revogarSessoes,
      });
      setStep("verify");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel iniciar a alteracao de senha."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();

    if (code.length !== 6) {
      setError("Informe os 6 digitos do codigo de alteracao.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await verifyChangePasswordCodeFlow({ code });
      setStep("success");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel validar o codigo de alteracao."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8 dark:bg-slate-950">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6 rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Alterar Senha</h1>
          <p className="text-sm text-gray-600 dark:text-slate-400">
            {step === "request" && "Informe os dados para iniciar a alteracao de senha."}
            {step === "verify" && "Digite o codigo enviado para confirmar a alteracao."}
            {step === "success" && "Senha alterada com sucesso."}
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        {step === "request" && (
          <form onSubmit={handleStart} className="space-y-4">
            <Input
              type="password"
              label="Senha atual"
              value={senhaAtual}
              onChange={(event) => setSenhaAtual(event.target.value)}
              required
            />

            <Input
              type="password"
              label="Nova senha"
              value={novaSenha}
              onChange={(event) => setNovaSenha(event.target.value)}
              minLength={8}
              required
            />

            <Input
              type="password"
              label="Confirmar nova senha"
              value={confirmarNovaSenha}
              onChange={(event) => setConfirmarNovaSenha(event.target.value)}
              minLength={8}
              required
            />

            <p className="text-xs text-gray-500 dark:text-slate-400">{PASSWORD_POLICY_MESSAGE}</p>

            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={revogarSessoes}
                onChange={(event) => setRevogarSessoes(event.target.checked)}
                className="accent-teal-600"
              />
              Revogar sessoes ativas em outros dispositivos
            </label>

            <Button type="submit" isLoading={loading} showArrow>
              Solicitar codigo
            </Button>
          </form>
        )}

        {step === "verify" && (
          <form onSubmit={handleVerify} className="space-y-6">
            <OtpCodeInput value={code} onChange={setCode} length={6} autoFocus disabled={loading} />

            <Button type="submit" isLoading={loading} showArrow disabled={code.length !== 6}>
              Confirmar alteracao
            </Button>
          </form>
        )}

        {step === "success" && (
          <Button type="button" onClick={() => navigate("/focus")}>
            Voltar para o painel
          </Button>
        )}

        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate("/focus")}
            className="text-sm font-medium text-teal-600 hover:text-teal-700 dark:text-teal-300 dark:hover:text-teal-200"
          >
            Voltar
          </button>
        </div>
      </motion.div>
    </div>
  );
}
