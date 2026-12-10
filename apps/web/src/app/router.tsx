import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { Alert } from '../components/ui/Alert';
import { FullPageSpinner } from '../components/ui/Spinner';
import { EmailVerifiedPage } from '../features/auth/EmailVerifiedPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { SignInPage } from '../features/auth/SignInPage';
import { SignUpPage } from '../features/auth/SignUpPage';
import { useMe } from '../features/auth/use-me';
import { HomePage } from '../features/home/HomePage';
import { PrivacyPage, TermsPage } from '../features/legal/LegalPage';

function LoadError() {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <Alert tone="error">
        Não foi possível carregar. Verifique sua conexão e atualize a página.
      </Alert>
    </main>
  );
}

/** Área logada: sem sessão, leva para "Entrar". */
function ProtectedHome() {
  const me = useMe();
  if (me.isPending) return <FullPageSpinner />;
  if (me.isError) return <LoadError />;
  if (!me.data) return <Navigate to="/entrar" replace />;
  return <HomePage me={me.data} />;
}

/** Telas de entrada: quem já está logado vai direto para a área logada. */
function GuestOnly() {
  const me = useMe();
  if (me.isPending) return <FullPageSpinner />;
  if (me.data) return <Navigate to="/" replace />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  { path: '/', element: <ProtectedHome /> },
  {
    element: <GuestOnly />,
    children: [
      { path: '/entrar', element: <SignInPage /> },
      { path: '/cadastro', element: <SignUpPage /> },
      { path: '/esqueci-senha', element: <ForgotPasswordPage /> },
    ],
  },
  // Acessíveis com ou sem sessão (links de e-mail podem ser abertos em qualquer estado).
  { path: '/redefinir-senha', element: <ResetPasswordPage /> },
  { path: '/email-confirmado', element: <EmailVerifiedPage /> },
  { path: '/termos', element: <TermsPage /> },
  { path: '/privacidade', element: <PrivacyPage /> },
  { path: '*', element: <Navigate to="/" replace /> },
]);
