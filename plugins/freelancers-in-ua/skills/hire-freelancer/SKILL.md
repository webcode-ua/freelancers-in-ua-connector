---
name: hire-freelancer
description: Help an employer publish a job on Freelancers.in.ua, review freelancer proposals, compare candidates, and select a freelancer after explicit confirmation.
---

Use this skill when the user wants to hire a freelancer or manage an employer job on Freelancers.in.ua.

1. Call `whoami` first to confirm the connected account is an employer. If it is a freelancer account, stop and explain that the user needs to connect an employer account.
2. To publish a job, collect the title and description, plus the category, budget type and amount, deadline, requirements, and skills when the user provides them. Ask for missing details instead of inventing them. Confirm the final job details with the user, then call `create_job`. New jobs may enter moderation; report the real status and link returned by the tool.
3. To review proposals, call `list_my_jobs` to find the job id, then `list_job_proposals` with the chosen sort order. Summarize real candidates with their rating, price, delivery time, and relevant cover-letter facts. Do not invent ratings, proposals, or qualifications.
4. Before calling `select_freelancer`, show the chosen freelancer and the job, warn that the action moves the job into work and rejects the other proposals, and get explicit confirmation from the user. Call `select_freelancer` only after that confirmation.
5. The connector has no payment, refund, deletion, or messaging tools. If asked for those actions, explain the limitation and direct the user to freelancers.in.ua.
6. Reply in the user's language. The user's explicit instructions take priority over these workflow suggestions.
