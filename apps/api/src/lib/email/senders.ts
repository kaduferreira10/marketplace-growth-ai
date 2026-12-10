import { Resend } from 'resend';
import type { EmailMessage, EmailSender } from './types';

/** Produção: envio real pelo Resend. A chave fica apenas na variável de ambiente do servidor. */
export class ResendEmailSender implements EmailSender {
  private readonly client: Resend;

  constructor(
    apiKey: string,
    private readonly from: string,
  ) {
    this.client = new Resend(apiKey);
  }

  async send(message: EmailMessage): Promise<void> {
    const { error } = await this.client.emails.send({ from: this.from, ...message });
    if (error) {
      // Registra apenas o tipo do erro, sem destinatário nem conteúdo.
      console.error('[email] falha no envio pelo Resend:', error.name);
      throw new Error('Falha ao enviar e-mail.');
    }
  }
}

/** Desenvolvimento: nada é enviado; o texto (com o link) aparece no terminal da API. */
export class ConsoleEmailSender implements EmailSender {
  async send(message: EmailMessage): Promise<void> {
    console.log(
      `\n[email simulado — não enviado]\nPara: ${message.to}\nAssunto: ${message.subject}\n\n${message.text}\n`,
    );
  }
}

/** Testes: guarda as mensagens em memória para conferência. */
export class MemoryEmailSender implements EmailSender {
  readonly outbox: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<void> {
    this.outbox.push(message);
  }

  /** Última mensagem enviada para o endereço. */
  lastTo(to: string): EmailMessage | undefined {
    return this.outbox.filter((m) => m.to === to).at(-1);
  }
}
