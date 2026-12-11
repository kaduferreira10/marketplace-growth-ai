import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { Alert } from '../components/ui/Alert';
import { FullPageSpinner } from '../components/ui/Spinner';
import { EmailVerifiedPage } from '../features/auth/EmailVerifiedPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { SignInPage } from '../features/auth/SignInPage';
import { SignUpPage } from '../features/auth/SignUpPage';
import { useCurrentUser, useMe } from '../features/auth/use-me';
import { BusinessPage } from '../features/business/BusinessPage';
import { HistoryPage } from '../features/business/HistoryPage';
import { MemoryPage } from '../features/business/MemoryPage';
import { PlanPage } from '../features/business/PlanPage';
import { ProductsPage } from '../features/business/ProductsPage';
import { ProfilePage } from '../features/business/ProfilePage';
import { SuppliersPage } from '../features/business/SuppliersPage';
import { TasksPage } from '../features/business/TasksPage';
import { ListingPage } from '../features/listings/ListingPage';
import { ListingsPage } from '../features/listings/ListingsPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { DiagnosticPage } from '../features/diagnostic/DiagnosticPage';
import { JourneyDetailPage } from '../features/journey/JourneyDetailPage';
import { JourneyPage } from '../features/journey/JourneyPage';
import { PrivacyPage, TermsPage } from '../features/legal/LegalPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { ConversationPage } from '../features/strategist/ConversationPage';
import { StrategistPage } from '../features/strategist/StrategistPage';
import { FeeProfilesPage } from '../features/tools/FeeProfilesPage';
import { PricingPage } from '../features/tools/PricingPage';
import { ToolsPage } from '../features/tools/ToolsPage';

function LoadError() {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <Alert tone="error">
        Não foi possível carregar. Verifique sua conexão e atualize a página.
      </Alert>
    </main>
  );
}

/** Exige sessão. */
function RequireAuth() {
  const me = useMe();
  if (me.isPending) return <FullPageSpinner />;
  if (me.isError) return <LoadError />;
  if (!me.data) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}

/** Área logada: sem diagnóstico concluído, leva ao diagnóstico (RN-02.1). */
function RequireDiagnostic() {
  const me = useCurrentUser();
  if (!me.diagnosticCompleted) return <Navigate to="/diagnostico" replace />;
  return <Outlet />;
}

/** Telas de entrada: quem já está logado vai direto para a área logada. */
function GuestOnly() {
  const me = useMe();
  if (me.isPending) return <FullPageSpinner />;
  if (me.data) return <Navigate to="/" replace />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <RequireAuth />,
    children: [
      { path: '/diagnostico', element: <DiagnosticPage /> },
      {
        element: <RequireDiagnostic />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <DashboardPage /> },
              { path: '/estrategista', element: <StrategistPage /> },
              { path: '/estrategista/:id', element: <ConversationPage /> },
              { path: '/jornada', element: <JourneyPage /> },
              { path: '/jornada/:id', element: <JourneyDetailPage /> },
              { path: '/ferramentas', element: <ToolsPage /> },
              { path: '/ferramentas/precificacao', element: <PricingPage /> },
              { path: '/ferramentas/taxas', element: <FeeProfilesPage /> },
              { path: '/ferramentas/anuncios', element: <ListingsPage /> },
              { path: '/ferramentas/anuncios/:id', element: <ListingPage /> },
              { path: '/meu-negocio', element: <BusinessPage /> },
              { path: '/meu-negocio/perfil', element: <ProfilePage /> },
              { path: '/meu-negocio/produtos', element: <ProductsPage /> },
              { path: '/meu-negocio/fornecedores', element: <SuppliersPage /> },
              { path: '/meu-negocio/planejamento', element: <PlanPage /> },
              { path: '/meu-negocio/tarefas', element: <TasksPage /> },
              { path: '/meu-negocio/memoria', element: <MemoryPage /> },
              { path: '/meu-negocio/historico', element: <HistoryPage /> },
              { path: '/configuracoes', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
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
