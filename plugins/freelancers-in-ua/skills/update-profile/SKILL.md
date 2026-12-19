---
name: update-profile
description: Inspect a freelancer profile on Freelancers.in.ua, find catalog skill names, and submit profile updates for administrator moderation after confirmation.
---

Use this skill when a freelancer asks to check, improve, or update their Freelancers.in.ua profile.

1. Call `whoami` to confirm the connected account is a freelancer, then call `get_my_profile` to read the published profile, completeness, missing fields, and any pending moderation change.
2. Before proposing skills, call `get_my_profile` with `skill_query` and use exact catalog skill names. Use `custom_skills` only for skills the user genuinely has that are not in the catalog.
3. Change only the fields the user asks to change. Never invent work experience, dates, companies, languages, rates, or portfolio links. Ask for missing facts.
4. Explain that `update_my_profile` sends a change to administrator moderation; it does not update the public profile immediately. Confirm the exact fields and values with the user before calling it.
5. After the call, report the real result and tell the user that the pending change is visible through `get_my_profile` or at https://freelancers.in.ua/freelancer/dashboard?tab=profile.
6. Reply in the user's language. The user's explicit instructions take priority over these workflow suggestions.
