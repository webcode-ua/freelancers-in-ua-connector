# Пакет плагіна для каталогу OpenAI

`freelancers-in-ua-plugin-1.0.0.zip` — детермінована збірка `plugins/freelancers-in-ua/` для завантаження в ChatGPT / Codex і подання до каталогу плагінів OpenAI.

Збирається з кореня репозиторію:

```bash
npm run package:plugin
```

У корені архіву лежать `plugin.json`, `mcp.json`, `skills/` і `assets/`. Текстові файли нормалізуються до LF, тому збірка однакова на Windows і Linux; CI перевіряє, що закомічений ZIP відповідає джерелам. У ZIP немає секретів, `.env`, тестових акаунтів і серверного коду.

Сервер, до якого підключається плагін: `https://freelancers.in.ua/api/mcp` (OAuth 2.1 + PKCE S256 + DCR). Встановлення та підключення — у головному [README](../../README.md).
