export function getSistemaIdOrThrow(): string {
  const sistemaId = import.meta.env.VITE_SISTEMA_ID;

  if (!sistemaId) {
    throw new Error("VITE_SISTEMA_ID nao configurado.");
  }

  return sistemaId;
}
