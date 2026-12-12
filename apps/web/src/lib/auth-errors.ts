/** Mensagens em português para os códigos de erro do Better Auth e da API. */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
  INVALID_EMAIL: 'Informe um e-mail válido.',
  PASSWORD_TOO_SHORT: 'A senha precisa ter pelo menos 8 caracteres.',
  PASSWORD_TOO_LONG: 'A senha pode ter no máximo 128 caracteres.',
  USER_ALREADY_EXISTS: 'Já existe uma conta com este e-mail.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Já existe uma conta com este e-mail.',
  TERMS_NOT_ACCEPTED: 'É necessário aceitar os termos de uso e a política de privacidade.',
  INVALID_TOKEN: 'Este link é inválido ou já foi usado. Solicite um novo.',
  TOKEN_EXPIRED: 'Este link expirou. Solicite um novo.',
  EMAIL_ALREADY_VERIFIED: 'Seu e-mail já está confirmado.',
  INVALID_PASSWORD: 'Senha incorreta.',
  PASSWORD_REQUIRED: 'Informe sua senha para excluir a conta.',
};

const GENERIC = 'Não foi possível concluir agora. Tente novamente em instantes.';

export function authErrorMessage(error: { code?: string; status?: number } | null | undefined) {
  if (!error) return GENERIC;
  if (error.status === 429) return 'Muitas tentativas. Aguarde um minuto e tente novamente.';
  return (error.code && MESSAGES[error.code]) || GENERIC;
}
