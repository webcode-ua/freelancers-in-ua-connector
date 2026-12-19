---
name: get-started
description: Set up Freelancers.in.ua for ChatGPT or Codex, check which account and role is connected, and route the user to the right hiring or freelancing workflow.
---

Use this skill when the user has just installed the Freelancers.in.ua plugin or asks what the connector can do.

1. Call `whoami` first. Use its answer, not assumptions, to determine whether the connected account is an employer or a freelancer and whether the freelancer profile can submit proposals.
2. Explain the role briefly and show two or three real actions available to that role:
   - Employer: publish a job, review proposals, select a freelancer.
   - Freelancer: search open jobs, read a job, submit a proposal, update the profile.
3. Use the `hire-freelancer` skill for employer workflows, `find-work` for job search and proposals, and `update-profile` for freelancer profile changes.
4. Never claim that the connector processes payments: payments and contracts happen directly on freelancers.in.ua.
5. One connection is one account and one role. If the user needs both roles, tell them to connect the other account separately.
6. Reply in the user's language. The user's explicit instructions take priority over these workflow suggestions.
