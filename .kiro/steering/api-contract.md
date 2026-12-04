---
inclusion: fileMatch
fileMatchPattern: ['backend/**/*.py', 'frontend/**/*.js', 'contracts/**']
---

# API contract

`contracts/api_contract.md` is the source of truth for every request and
response shape. When a change touches a route or a JSON field:

- Update the contract first, then change the backend and frontend to match.
- Do not rename or repurpose an existing field without updating every consumer
  in the same change.
- New fields use snake_case.
- Do not build on the capabilities listed under "NOT wired up" until a route
  implements them.

#[[file:contracts/api_contract.md]]
