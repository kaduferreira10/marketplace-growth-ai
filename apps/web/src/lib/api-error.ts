/** Erro com a mensagem (em português) devolvida pela API. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

/** Converte a resposta de erro padronizada da API em `ApiError`. */
export async function toApiError(res: Response) {
  const body = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  return new ApiError(
    body?.error?.message ?? 'Não foi possível salvar. Tente novamente.',
    body?.error?.code,
  );
}
