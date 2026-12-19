export type PortalRole = "employer" | "freelancer";

/**
 * Tool metadata for the MCP connector.
 *
 * Data only, no database and no Next.js imports, so the tests can read the
 * whole catalogue directly. The handlers live in tools.ts and are keyed by the
 * same names.
 *
 * Directory rules reflected here: every tool has a `title`, every tool states
 * `readOnlyHint` or `destructiveHint`, names stay under 64 characters, and no
 * tool mixes reads with writes.
 */

export interface ToolAnnotations {
  title: string;
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
}

export interface McpToolSpec {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: ToolAnnotations;
  roles: PortalRole[];
}

export type ToolName =
  | "whoami"
  | "search_jobs"
  | "get_job"
  | "create_job"
  | "list_my_jobs"
  | "list_job_proposals"
  | "select_freelancer"
  | "submit_proposal"
  | "list_my_proposals"
  | "get_my_profile"
  | "update_my_profile";

const EMPLOYER: PortalRole[] = ["employer"];
const FREELANCER: PortalRole[] = ["freelancer"];
const BOTH: PortalRole[] = ["employer", "freelancer"];

export const MCP_TOOL_SPECS: McpToolSpec[] = [
  {
    name: "whoami",
    title: "Хто я в конекторі",
    description:
      "Повертає акаунт Freelancers.in.ua, під яким підключено конектор: роль (замовник або фрілансер), ім'я, пошту та посилання на кабінет. Для фрілансера також показує заповненість профілю, що бракує для відгуків і чи можна вже надсилати відгуки. Викликайте першим, якщо треба зрозуміти, які дії доступні.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { title: "Хто я в конекторі", readOnlyHint: true, openWorldHint: false },
    roles: BOTH,
  },
  {
    name: "search_jobs",
    title: "Пошук відкритих замовлень",
    description:
      "Шукає відкриті замовлення на Freelancers.in.ua за текстом, категорією або підкатегорією. Повертає назву, бюджет, термін, кількість відгуків і посилання. Використовуйте перед тим, як радити фрілансеру відгукнутися.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Слова з назви або опису замовлення, наприклад «логотип»." },
        category: { type: "string", description: "Слаг категорії, наприклад «dyzajn»." },
        subcategory: { type: "string", description: "Слаг підкатегорії всередині категорії." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Скільки замовлень повернути (1–25, типово 10)." },
      },
      additionalProperties: false,
    },
    annotations: { title: "Пошук відкритих замовлень", readOnlyHint: true, openWorldHint: true },
    roles: BOTH,
  },
  {
    name: "get_job",
    title: "Деталі замовлення",
    description:
      "Повертає повний опис замовлення за id або слагом: вимоги, навички, бюджет, термін, кількість відгуків. Замовник бачить і власні замовлення в роботі, решта — лише відкриті.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string", description: "UUID замовлення." },
        slug: { type: "string", description: "Слаг із посилання /job/<slug>." },
      },
      additionalProperties: false,
    },
    annotations: { title: "Деталі замовлення", readOnlyHint: true, openWorldHint: true },
    roles: BOTH,
  },
  {
    name: "create_job",
    title: "Створити замовлення",
    description:
      "Публікує нове замовлення від імені підключеного акаунта замовника. Потрібні назва (5–255 символів) і опис (20–10000 символів). Нові акаунти можуть потрапити на перевірку адміністратором — тоді статус буде pending, і замовлення стане публічним після схвалення.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Назва замовлення, 5–255 символів." },
        description: { type: "string", description: "Що треба зробити, 20–10000 символів." },
        category: { type: "string", description: "Слаг категорії, наприклад «sayty», «dyzajn», «teksty»." },
        subcategory: { type: "string", description: "Слаг підкатегорії." },
        requirements: { type: "string", description: "Вимоги до виконавця, до 5000 символів." },
        budget_type: { type: "string", enum: ["fixed", "hourly", "negotiate"], description: "Тип бюджету (типово negotiate)." },
        budget_amount: { type: "number", minimum: 0, description: "Сума в гривнях для fixed або hourly." },
        deadline_days: { type: "integer", minimum: 1, maximum: 365, description: "Термін у днях (типово 14)." },
        skills: { type: "array", items: { type: "string" }, description: "Навички, наприклад [\"Figma\", \"UI/UX\"]." },
      },
      required: ["title", "description"],
      additionalProperties: false,
    },
    annotations: { title: "Створити замовлення", readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    roles: EMPLOYER,
  },
  {
    name: "list_my_jobs",
    title: "Мої замовлення",
    description:
      "Повертає замовлення, створені підключеним акаунтом замовника: статус, бюджет, кількість відгуків та обраний виконавець. Використовуйте, щоб знайти id замовлення перед читанням відгуків чи вибором виконавця.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["open", "pending", "in_progress", "delivered", "accepted", "completed", "cancelled", "closed"],
          description: "Фільтр за статусом. Без нього повертаються всі, крім видалених.",
        },
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Скільки замовлень повернути (1–50, типово 20)." },
      },
      additionalProperties: false,
    },
    annotations: { title: "Мої замовлення", readOnlyHint: true, openWorldHint: true },
    roles: EMPLOYER,
  },
  {
    name: "list_job_proposals",
    title: "Відгуки на замовлення",
    description:
      "Повертає відгуки фрілансерів на власне замовлення: ім'я, рейтинг, суму, термін, статус і текст супровідного листа. Сортування: rating (типово), date або amount, у будь-якому напрямку. Використовуйте, щоб порівняти кандидатів перед вибором.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string", description: "UUID замовлення." },
        sort: { type: "string", enum: ["rating", "date", "amount"], description: "Параметр сортування (типово rating)." },
        direction: { type: "string", enum: ["asc", "desc"], description: "Напрямок сортування." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Скільки відгуків повернути (1–25, типово 10)." },
      },
      required: ["job_id"],
      additionalProperties: false,
    },
    annotations: { title: "Відгуки на замовлення", readOnlyHint: true, openWorldHint: true },
    roles: EMPLOYER,
  },
  {
    name: "select_freelancer",
    title: "Обрати виконавця",
    description:
      "Обирає одного фрілансера серед відгуків на власне відкрите замовлення. Замовлення переходить у роботу, обраний відгук стає accepted, решта — rejected, а фрілансер отримує повідомлення. Цю дію не можна відмінити іншим викликом інструмента.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string", description: "UUID замовлення." },
        proposal_id: { type: "string", description: "UUID відгуку, який обираєте." },
      },
      required: ["job_id", "proposal_id"],
      additionalProperties: false,
    },
    annotations: {
      title: "Обрати виконавця",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: true,
    },
    roles: EMPLOYER,
  },
  {
    name: "submit_proposal",
    title: "Надіслати відгук",
    description:
      "Надсилає відгук на відкрите замовлення від імені підключеного фрілансера: супровідний лист (10–5000 символів), ціна в гривнях і термін у днях. На одне замовлення можна надіслати лише один відгук. Профіль фрілансера має бути заповнений більш ніж на 70%: якщо заповненість нижча, відгук не надсилається, і перед повтором профіль треба заповнити через update_my_profile або в кабінеті фрілансера. Поточну заповненість і перелік того, чого бракує, показує whoami.",
    inputSchema: {
      type: "object",
      properties: {
        job_id: { type: "string", description: "UUID замовлення." },
        cover_letter: { type: "string", description: "Супровідний лист, 10–5000 символів." },
        bid_amount: { type: "number", minimum: 1, description: "Ваша ціна в гривнях." },
        delivery_days: { type: "integer", minimum: 1, maximum: 365, description: "Термін виконання в днях." },
      },
      required: ["job_id", "cover_letter", "bid_amount", "delivery_days"],
      additionalProperties: false,
    },
    annotations: { title: "Надіслати відгук", readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    roles: FREELANCER,
  },
  {
    name: "list_my_proposals",
    title: "Мої відгуки",
    description:
      "Повертає відгуки, надіслані підключеним фрілансером: замовлення, статус відгуку (pending, accepted, rejected), ціну, термін і дату. Використовуйте, щоб перевірити, на які замовлення вже є відгук і чим закінчився вибір.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", minimum: 1, maximum: 50, description: "Скільки відгуків повернути (1–50, типово 20)." },
      },
      additionalProperties: false,
    },
    annotations: { title: "Мої відгуки", readOnlyHint: true, openWorldHint: true },
    roles: FREELANCER,
  },
  {
    name: "get_my_profile",
    title: "Мій профіль фрілансера",
    description:
      "Повертає опублікований профіль підключеного фрілансера: спеціалізацію, опис, локацію, ставку, досвід, навички, мови, досвід роботи, заповненість і перелік того, чого бракує для відгуків, а також зміну, що очікує на перевірку адміністратором. З параметром skill_query шукає назви навичок у каталозі — використовуйте його перед update_my_profile, щоб не вигадувати назви навичок.",
    inputSchema: {
      type: "object",
      properties: {
        skill_query: {
          type: "string",
          description: "Пошук у каталозі навичок за назвою, наприклад «React» або «дизайн».",
        },
      },
      additionalProperties: false,
    },
    annotations: { title: "Мій профіль фрілансера", readOnlyHint: true, openWorldHint: false },
    roles: FREELANCER,
  },
  {
    name: "update_my_profile",
    title: "Оновити профіль фрілансера",
    description:
      "Надсилає зміни в профіль підключеного фрілансера: спеціалізація, опис, локація, ставка, години, досвід, доступність, посилання, навички, власні навички, мови, досвід роботи. Передавайте лише поля, які хочете змінити. Зміни не публікуються одразу: вони потрапляють на перевірку адміністратором і застосовуються після схвалення. Навички вказуйте назвами з каталогу (пошук — get_my_profile з skill_query), а власні назви — через custom_skills.",
    inputSchema: {
      type: "object",
      properties: {
        headline: { type: "string", description: "Основна спеціалізація, 5–255 символів." },
        bio: { type: "string", description: "Опис досвіду, від 30 символів." },
        location: { type: "string", description: "Місто та країна, до 150 символів." },
        timezone: { type: "string", description: "Часовий пояс, наприклад Europe/Kyiv." },
        hourly_rate_min: { type: "number", minimum: 0, description: "Мінімальна ставка за годину в гривнях." },
        hourly_rate_max: { type: "number", minimum: 0, description: "Максимальна ставка за годину в гривнях." },
        hours_per_week: { type: "integer", minimum: 1, maximum: 80, description: "Скільки годин на тиждень готові працювати." },
        years_experience: { type: "integer", minimum: 0, maximum: 40, description: "Роки досвіду." },
        availability_status: {
          type: "string",
          enum: ["available", "partially_available", "busy"],
          description: "Доступність: available — вільний, partially_available — частково, busy — зайнятий.",
        },
        github_url: { type: "string", description: "Посилання на GitHub або порожній рядок, щоб прибрати." },
        linkedin_url: { type: "string", description: "Посилання на LinkedIn або порожній рядок, щоб прибрати." },
        portfolio_url: { type: "string", description: "Посилання на власний сайт або порожній рядок, щоб прибрати." },
        skills: {
          type: "array",
          items: { type: "string" },
          maxItems: 30,
          description: "Назви навичок із каталогу, наприклад [«React», «TypeScript»]. Замінює весь список навичок.",
        },
        custom_skills: {
          type: "array",
          items: { type: "string" },
          maxItems: 10,
          description: "Власні навички, яких немає в каталозі, до 10 назв.",
        },
        languages_json: {
          type: "array",
          maxItems: 20,
          description: "Мови та рівень володіння, наприклад [{language: «Українська», level: «Рідна»}].",
          items: {
            type: "object",
            properties: {
              language: { type: "string", description: "Назва мови." },
              level: { type: "string", description: "Рівень володіння, наприклад «Рідна», «B2»." },
            },
            required: ["language", "level"],
            additionalProperties: false,
          },
        },
        experiences: {
          type: "array",
          maxItems: 20,
          description: "Досвід роботи; замінює весь список. Для наявного запису передайте його id з get_my_profile, для нового — id: null.",
          items: {
            type: "object",
            properties: {
              id: { type: ["string", "null"], description: "UUID наявного запису або null для нового." },
              company: { type: "string", description: "Компанія." },
              role: { type: "string", description: "Посада." },
              description: { type: "string", description: "Опис обов'язків, до 5000 символів." },
              start_date: { type: "string", description: "Дата початку у форматі YYYY-MM-DD." },
              end_date: { type: ["string", "null"], description: "Дата завершення YYYY-MM-DD або null, якщо ще працюєте." },
              technologies_json: {
                type: "array",
                items: { type: "string" },
                maxItems: 20,
                description: "Технології, наприклад [«Next.js», «PostgreSQL»].",
              },
            },
            required: ["company", "role", "start_date"],
            additionalProperties: false,
          },
        },
      },
      additionalProperties: false,
    },
    annotations: { title: "Оновити профіль фрілансера", readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    roles: FREELANCER,
  },
];

export function toolsForRole(role: PortalRole): McpToolSpec[] {
  return MCP_TOOL_SPECS.filter((tool) => tool.roles.includes(role));
}

export function findToolSpec(name: string): McpToolSpec | undefined {
  return MCP_TOOL_SPECS.find((tool) => tool.name === name);
}
