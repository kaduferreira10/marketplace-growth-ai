import type { EmailMessage } from './types';

const APP_NAME = 'Marketplace Growth AI';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function layout(title: string, paragraphs: string[], cta: { label: string; url: string }) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${p}</p>`).join('');
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f6f7f9;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#161a22">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 24px;font-weight:600;color:#2554e0">${APP_NAME}</p>
<h1 style="font-size:20px;margin:0 0 16px">${title}</h1>
${body}
<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#2554e0;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${cta.label}</a></p>
<p style="margin:0;font-size:13px;color:#5b6474">Se você não fez esta solicitação, ignore este e-mail.</p>
</div></body></html>`;
}

export function verificationEmail(to: string, name: string, url: string): EmailMessage {
  const safeName = escapeHtml(name);
  return {
    to,
    subject: `Confirme seu e-mail — ${APP_NAME}`,
    html: layout(
      'Confirme seu e-mail',
      [
        `Olá, ${safeName}!`,
        'Para liberar o estrategista e as ferramentas de IA, confirme seu endereço de e-mail.',
        'O link vale por 24 horas.',
      ],
      { label: 'Confirmar e-mail', url },
    ),
    text: `Olá, ${name}!\n\nPara liberar o estrategista e as ferramentas de IA, confirme seu e-mail (link válido por 24 horas):\n${url}\n\nSe você não fez esta solicitação, ignore este e-mail.`,
  };
}

export function resetPasswordEmail(to: string, name: string, url: string): EmailMessage {
  const safeName = escapeHtml(name);
  return {
    to,
    subject: `Redefinição de senha — ${APP_NAME}`,
    html: layout(
      'Redefina sua senha',
      [
        `Olá, ${safeName}!`,
        'Recebemos um pedido para redefinir a sua senha. O link vale por 1 hora.',
      ],
      { label: 'Redefinir senha', url },
    ),
    text: `Olá, ${name}!\n\nPara redefinir sua senha, acesse (link válido por 1 hora):\n${url}\n\nSe você não fez esta solicitação, ignore este e-mail.`,
  };
}
