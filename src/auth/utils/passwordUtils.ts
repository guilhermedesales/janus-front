export const PASSWORD_POLICY_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

export const PASSWORD_POLICY_MESSAGE =
  "A senha deve ter ao menos 8 caracteres, incluindo maiuscula, minuscula, numero e caractere especial.";

export function isStrongPassword(password: string): boolean {
  return PASSWORD_POLICY_REGEX.test(password);
}
