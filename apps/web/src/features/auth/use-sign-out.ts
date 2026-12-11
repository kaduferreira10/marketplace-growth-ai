import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { authClient } from '../../lib/auth-client';

/** Encerra a sessão e limpa todos os dados do usuário em cache. */
export function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await authClient.signOut();
    queryClient.clear();
    navigate('/entrar', { replace: true });
  }

  return { signOut, pending };
}
