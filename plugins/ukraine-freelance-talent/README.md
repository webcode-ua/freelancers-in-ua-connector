# Ukraine Freelance Talent

Search public profiles of freelancers in Ukraine and check what a skill costs there. Free, read-only, no account or API key.

## Tools

| Tool | What it does |
| --- | --- |
| `search_freelancers` | Finds freelancers by task or skill, with an optional highest hourly rate. Returns name, headline, skills, hourly rate in UAH, rating and a profile link. |
| `get_rate_benchmark` | Returns the median, lower and upper quartile and sample size of asking rates for one skill, in UAH. |

The `find-freelancers` skill tells the agent how to combine them.

## Example prompts

- Find React developers in Ukraine under 600 UAH per hour.
- What does a Python freelancer in Ukraine charge per hour?
- Find Figma designers in Ukraine and tell me whose rate is below the median.

## Setup

Nothing to configure. The plugin connects to `https://freelancers.in.ua/api/agents/talent/mcp` (Streamable HTTP). It cannot send messages, post jobs or make payments.

[Documentation](https://freelancers.in.ua/docs/talent) · [Privacy](https://freelancers.in.ua/privacy) · [Terms](https://freelancers.in.ua/terms) · admin@freelancers.in.ua
