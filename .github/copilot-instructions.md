# Repository instructions

## Project state

- This repository currently has no application source, dependency manifest, build configuration, or test suite.
- Treat the README and repository contents as the source of truth; do not assume a framework or language that is not present.
- Prefer small, complete changes and avoid adding tooling unless the task requires it.

## Before changing code

- Inspect the relevant files and existing repository conventions first.
- Check for dependency manifests and project configuration before choosing tools or commands.
- If implementation details are missing, select a conventional, minimal approach and call out any assumption that affects behavior.
- Keep changes focused on the request and preserve unrelated working-tree edits.

## Implementation

- Update the most relevant documentation when behavior or usage changes.
- Use existing project patterns once they exist; do not introduce a second pattern for the same concern.
- Use ASCII by default unless Unicode is already established or the task specifically requires it.
- Do not add secrets, credentials, generated artifacts, or environment-specific values.

## Validation

- Before adding or running a test command, verify that the repository declares a test runner.
- Use the smallest available validation: a focused test or build when configured, or a direct syntax/sanity check appropriate to the changed format.
- Report the exact command used and any validation that could not be performed.
