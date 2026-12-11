import { PageHeader } from '../../components/layout/PageHeader';
import { Card } from '../../components/ui/Card';

interface ComingSoonPageProps {
  title: string;
  description: string;
  items: string[];
}

/** Seção ainda não liberada: explica o que virá, sem simular funcionalidade. */
export function ComingSoonPage({ title, description, items }: ComingSoonPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="space-y-3">
        <p className="text-sm font-semibold">Em breve</p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-text-muted">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Card>
    </>
  );
}

export function StrategistPage() {
  return (
    <ComingSoonPage
      title="Estrategista"
      description="Seu assistente para planejar e tirar dúvidas sobre o negócio."
      items={[
        'Conversa com o estrategista de IA, que conhece o seu diagnóstico e a sua jornada.',
        'Análise inicial do seu perfil, com pontos de atenção e primeiros passos.',
      ]}
    />
  );
}

export function ToolsPage() {
  return (
    <ComingSoonPage
      title="Ferramentas"
      description="Ferramentas práticas para o dia a dia da loja."
      items={[
        'Calculadora de preço, com as taxas que você cadastrar a partir das fontes oficiais.',
        'Gerador de anúncios para Shopee e Mercado Livre.',
      ]}
    />
  );
}
