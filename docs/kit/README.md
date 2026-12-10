# Creefi Claude Code Development Kit

This is a planning and agent-instruction package, not a completed application. It contains the original V1 source documents, a proposed V2 product/engineering master plan, a project-level CLAUDE.md, project skills and focused agents, plus research, backlog, acceptance and decision registers.

## Start here
1. Extract this archive, preserving hidden `.claude` directories. For a new repository, copy the contents to the repository root. For an existing repository, merge docs and Claude configuration carefully; do not replace existing code/config without review.
2. Open the repository in Claude Code. Read `CLAUDE.md` and `docs/MASTER_PLAN.md`; review `docs/DECISIONS.md` as the founder. The proposed V2 changes are intentional but need adoption, especially database choice, protected credits, free Link and pricing.
3. Paste the following prompt in Claude Code (or use `START_CLAUDE.md`).
4. Run one phase/slice at a time. Confirm real provider, legal and payment launch gates before production.

## Contents
- `docs/MASTER_PLAN.md`: comprehensive product, revenue, architecture and dashboard specification.
- `docs/DECISIONS.md`: founder decisions and unresolved dependencies.
- `docs/BACKLOG.md`: phased implementation tasks with dependencies and acceptance IDs.
- `docs/ACCEPTANCE.md`: mandatory regression and release checklist.
- `docs/RESEARCH.md`: R&D matrix, evidence protocol and research questions.
- `docs/STATUS.md`: initial honest progress record.
- `.claude/skills/`: reusable project-level workflows, not installed third-party skills.
- `.claude/agents/`: specialized project subagents, not automatically running.
- `source/`: historical documents supplied by founder.

The skill layout follows the documented Claude Code convention. Actual runtime discovery should be checked in your installed Claude Code version; no Claude instance was run to validate execution here. Official reference: https://code.claude.com/docs/en/skills and https://code.claude.com/docs/en/sub-agents.
