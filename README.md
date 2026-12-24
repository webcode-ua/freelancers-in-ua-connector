# Freelancers.in.ua Connector

Публічний клієнтський пакет і відкриті правила MCP-конектора **Freelancers.in.ua** для ChatGPT, Codex, Claude та інших MCP-клієнтів.

- Сайт: https://freelancers.in.ua
- Сторінка конектора: https://freelancers.in.ua/connectors
- Документація: https://freelancers.in.ua/docs/connectors
- MCP-сервер: `https://freelancers.in.ua/api/mcp` (Streamable HTTP, OAuth 2.1 + PKCE S256 + DCR)

> **Що відкрито, а що ні.** Тут — усе, що потрібно клієнту й розробнику для встановлення плагіна, перевірки контракту інструментів і пропозицій змін: manifest, скіли, каталог інструментів, чисті OAuth-правила, обмежувач частоти, тести й пакувальник. Серверні обробники, схема БД і продакшн-маршрути залишаються в приватному репозиторії сайту. Пропозиції щодо серверної поведінки відкривайте як issue з описом контракту — мейнтейнери переносять прийняті зміни в основний репозиторій.

## Що можна зробити конектором

Одне підключення — один акаунт Freelancers.in.ua і одна роль (`employer` або `freelancer`). Усі дії виконуються з правами й правилами сайту; конектор не проводить платежів, не видаляє дані й не надсилає повідомлень у чаті.

| Інструмент | Роль | Тип | Призначення |
| --- | --- | --- | --- |
| `whoami` | обидві | read | Акаунт, роль, заповненість профілю |
| `search_jobs` | обидві | read | Пошук відкритих замовлень |
| `get_job` | обидві | read | Деталі замовлення |
| `create_job` | замовник | write | Публікація замовлення (можлива модерація) |
| `list_my_jobs` | замовник | read | Замовлення акаунта |
| `list_job_proposals` | замовник | read | Відгуки на власне замовлення |
| `select_freelancer` | замовник | destructive write | Обрати виконавця (незворотно) |
| `submit_proposal` | фрілансер | write | Надіслати відгук (профіль має бути заповнений більш ніж на 70%) |
| `list_my_proposals` | фрілансер | read | Власні відгуки та їх статуси |
| `get_my_profile` | фрілансер | read | Профіль, заповненість, пошук навичок у каталозі |
| `update_my_profile` | фрілансер | write | Зміни профілю на модерацію |

## Встановлення

### ChatGPT / Codex (плагін)

Готовий архів: [`docs/openai-codex-plugin/freelancers-in-ua-plugin-1.0.0.zip`](docs/openai-codex-plugin/freelancers-in-ua-plugin-1.0.0.zip).

1. У ChatGPT відкрийте **Plugins → Додати → Передати архів плагіна** (або відповідне завантаження плагіна у вашому клієнті) і виберіть ZIP.
2. Підключіть акаунт через OAuth: відкрийте `https://freelancers.in.ua/oauth/authorize`, виберіть роль («Я замовник» або «Я фрілансер»), увійдіть поштою й паролем або через Google/Telegram і дозвольте доступ.
3. Якщо потрібні обидві ролі, підключіть другий акаунт окремо: одна сесія OAuth = один акаунт і одна роль.

Локальний marketplace для Codex (з кореня репозиторію):

```bash
codex plugin marketplace add .
codex plugin marketplace list
```

### Codex CLI / Claude / інший MCP-клієнт

Підключення напряму до віддаленого MCP-сервера:

```bash
codex mcp add freelancers-in-ua --url https://freelancers.in.ua/api/mcp
codex mcp login freelancers-in-ua
```

У Claude: **Settings → Connectors → Add custom connector** і URL `https://freelancers.in.ua/api/mcp` (OAuth). Деталі та всі команди — на https://freelancers.in.ua/docs/connectors.

## Структура репозиторію

```text
plugins/freelancers-in-ua/        # плагін: plugin.json, mcp.json, skills/, assets/
src/lib/mcp/
  tool-catalog.ts                 # метадані 11 інструментів, ролі, анотації, JSON Schema
  oauth-rules.ts                  # PKCE/хеші/redirect URI/підпис згоди (без залежностей)
  rate-limit.ts                   # процес-локальний ліміт спроб
scripts/
  package-codex-plugin.mjs        # детермінована збірка ZIP
  test-plugin.mjs                 # перевірка manifest, скілів, іконок, кейсів, ZIP
  test-mcp-connector.mjs          # перевірка каталогу інструментів і ролей
  test-mcp-oauth.mjs              # перевірка OAuth-правил
  test-rate-limit.mjs             # перевірка лімітера
docs/openai-codex-plugin/         # зібраний ZIP для завантаження
.agents/plugins/marketplace.json  # локальний marketplace Codex
plugins/ukraine-freelance-talent/ # безкоштовний плагін пошуку без входу (Cursor, Codex)
.cursor-plugin/marketplace.json   # плагіни для Cursor Marketplace
```

## Локальна перевірка

Потрібен Node.js 22.6+; зовнішні залежності не встановлюються:

```bash
npm test
npm run package:plugin
```

`npm run package:plugin` перепаковує `plugins/freelancers-in-ua/` у `docs/openai-codex-plugin/freelancers-in-ua-plugin-<version>.zip`. Текст нормалізується до LF, тому ZIP однаковий на Windows і Linux. CI перевіряє тести й те, що закомічений ZIP відповідає вихідним файлам.

## Участь і пропозиції

Вітаються pull request-и від людей і AI-агентів: покращення скілів, описів інструментів, OAuth-правил, тестів і документації. Почніть із [CONTRIBUTING.md](CONTRIBUTING.md); для AI-агентів є [AGENTS.md](AGENTS.md).

- Ідеї та зміни контракту — через issue «Пропозиція покращення».
- Помилки — через issue «Баг».
- Вразливості — приватно, за [SECURITY.md](SECURITY.md), не в публічних issue.
- Ніколи не додавайте в репозиторій, issue чи ZIP паролі, токени, `.env`, персональні дані користувачів або тестові акаунти.

Серверна реалізація конектора живе в приватному репозиторії сайту. PR, що змінює контракт інструмента чи вимагає зміни сервера, мейнтейнери адаптують і синхронізують після рев'ю.

## Ліцензія

[MIT](LICENSE).
