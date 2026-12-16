import { EMAIL_TOKEN_TTL_HOURS, RESET_TOKEN_TTL_MINUTES, UI_TEXTS } from '@app/shared';

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildMail(params) {
  const { subject, name, intro, linkText, link, note } = params;
  const text = [`Здравствуйте, ${name}!`, '', intro, link, '', note].join('\n');
  const html = `
<p>Здравствуйте, ${escapeHtml(name)}!</p>
<p>${intro}</p>
<p><a href="${escapeHtml(link)}">${linkText}</a></p>
<p style="color:#666">${note}</p>`;
  return {
    subject: `${subject}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`,
    text,
    html,
  };
}

export function verificationMail(name, link) {
  return buildMail({
    subject: 'Подтвердите адрес электронной почты',
    name,
    intro:
      'Чтобы подтвердить адрес и получить возможность подавать заявки на выставки, откройте ссылку:',
    linkText: 'Подтвердить адрес',
    link,
    note: `Ссылка действует ${EMAIL_TOKEN_TTL_HOURS} часа. Если вы не регистрировались, просто удалите это письмо.`,
  });
}

export function resetPasswordMail(name, link) {
  return buildMail({
    subject: 'Сброс пароля',
    name,
    intro: 'Чтобы задать новый пароль, откройте ссылку:',
    linkText: 'Задать новый пароль',
    link,
    note: `Ссылка действует ${RESET_TOKEN_TTL_MINUTES} минут и срабатывает один раз. Если вы не запрашивали сброс, просто удалите это письмо - пароль не изменится.`,
  });
}
