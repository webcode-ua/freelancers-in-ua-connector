---
name: find-work
description: Help a freelancer find open jobs on Freelancers.in.ua, inspect job details, check proposal eligibility, and submit proposals after confirmation.
---

Use this skill when the user wants to find freelance work, review open jobs, or submit a proposal on Freelancers.in.ua.

1. Call `whoami` first to confirm the connected account is a freelancer and read the profile completeness status.
2. Use `search_jobs` with the user's keywords, category, or subcategory. Present real titles, budgets, deadlines, links, and proposal counts from the tool result; do not invent jobs.
3. Use `get_job` to read the full description and requirements before advising the user to apply.
4. If the user wants to submit a proposal, draft a specific cover letter from the job details and the user's real experience. Ask the user to confirm the job, bid amount in UAH, delivery days, and cover letter before calling `submit_proposal`.
5. The profile must be more than 70% complete to submit a proposal. If `whoami`, `get_my_profile`, or the tool error shows incomplete fields or `PROFILE_INCOMPLETE`, explain what is missing and route the user to the `update-profile` skill or https://freelancers.in.ua/freelancer/dashboard?tab=profile. Do not promise that a proposal was sent unless the tool succeeded.
6. Use `list_my_proposals` to report real proposal statuses. The connector cannot withdraw proposals, delete jobs, or process payments.
7. Reply in the user's language. The user's explicit instructions take priority over these workflow suggestions.
