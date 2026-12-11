import { MAX_MEMORY_FACTS, memoryFactInputSchema } from '@mgai/shared';
import { useState } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { EditableList, firstIssue, FormCard } from '../../components/ui/EditableList';
import { ErrorBlock, LoadingBlock } from '../../components/ui/QueryState';
import { TextArea } from '../../components/ui/TextArea';
import { BACK_TO_BUSINESS } from './sections';
import { useDeleteFact, useMemory, useSaveFact } from './use-business';

type Fact = { id: string; text: string };

function FactForm({ fact, close }: { fact: Fact | null; close: () => void }) {
  const save = useSaveFact();
  const [text, setText] = useState(fact?.text ?? '');

  async function submit() {
    const parsed = memoryFactInputSchema.safeParse({ text });
    if (!parsed.success) return firstIssue(parsed);
    await save.mutateAsync({ id: fact?.id, text: parsed.data.text });
    close();
    return null;
  }

  return (
    <FormCard title={fact ? 'Editar fato' : 'Novo fato'} onSubmit={submit} onCancel={close}>
      <TextArea
        label="Fato"
        hint="Algo que o estrategista deve sempre lembrar. Ex.: “Só consigo enviar pedidos à tarde”."
        maxLength={300}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </FormCard>
  );
}

/** Memória do negócio (RN-06): fatos que o estrategista considera em toda conversa. */
export function MemoryPage() {
  const memory = useMemory();
  const remove = useDeleteFact();

  return (
    <>
      <PageHeader
        title="Memória do negócio"
        description={`Fatos que o estrategista considera em toda conversa. Só entram aqui os que você escrever ou confirmar (até ${MAX_MEMORY_FACTS}).`}
        back={BACK_TO_BUSINESS}
      />
      {memory.isPending ? (
        <LoadingBlock />
      ) : memory.isError ? (
        <ErrorBlock onRetry={() => memory.refetch()} />
      ) : (
        <EditableList
          items={memory.data.facts}
          addLabel="Adicionar fato"
          empty="Nenhum fato guardado ainda. Você também pode confirmar sugestões do estrategista."
          renderForm={(item, close) => <FactForm fact={item} close={close} />}
          onDelete={(item) => remove.mutateAsync(item.id)}
          deleteMessage={() => 'Excluir este fato da memória?'}
          renderItem={(item) => <p className="break-words">{item.text}</p>}
        />
      )}
    </>
  );
}
