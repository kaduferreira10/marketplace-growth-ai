export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Envio de e-mails transacionais. Implementações: Resend (produção), console (dev), memória (testes). */
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}
