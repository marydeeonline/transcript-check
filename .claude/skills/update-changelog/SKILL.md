---
name: update-changelog
description: Add a plain-English entry to CHANGELOG.md for the work about to be merged into main. Use before every merge or pull request into main in the Skreeve project, or when asked to update the changelog.
---

# Update the changelog before a merge

Skreeve keeps a `CHANGELOG.md` at the project root. Every merge into `main` gets one entry, written **before** the merge, on the branch being merged, so the entry goes in with the work it describes.

## Who reads it

Mary, and people following the project who are not developers. Write so that someone who has never seen the code understands what changed and why it matters to a person using Skreeve.

## Steps

1. **Find out what is being merged.** Compare the branch with `main`:
   - `git log --oneline main..HEAD`
   - `git diff --stat main...HEAD`
   - Read the feature's spec in `specs/` (requirements, plan, validation) and the roadmap entry in `specs/roadmap.md`, if there is one.
2. **Check what was tested.** Use the validation file and test results. Never claim a check passed unless the repo records it as passed. If something was skipped or done differently, say so.
3. **Create the file if it is missing**, with the header shown below.
4. **Add the new entry at the top**, under the header, so the newest is always first. Don't change earlier entries unless asked to.
5. **Show Mary the entry in plain English and wait for her OK** before committing it or merging.

## File header (only when creating the file)

```markdown
# Changelog — Skreeve

What changed in Skreeve, newest first. One entry for each merge into `main`, written in plain English.
```

## Entry format

```markdown
## YYYY-MM-DD — <Short name of what was merged>

<One or two sentences: what someone using Skreeve can now do, or what is different.>

**What's new**
- <Change described by what the user sees or gets, not by file or function names.>

**How it was checked**
- <Automated checks and manual checks that passed, in plain words.>

**Still to do**
- <Known gaps, follow-ups or decisions left open. Leave this section out if there are none.>
```

For merges that change plans or documents rather than the tool itself (e.g. roadmap changes), use the same format: say what changed in the plan and why, and leave out "How it was checked" if nothing was tested.

## Writing rules

- Plain English. Short sentences. No jargon. If a technical term is unavoidable, explain it in a few words.
- Describe changes by what they mean for the user, not by code. Name files only when the reader needs them (e.g. "the roadmap").
- British spelling, to match the rest of the project.
- Use the date of the merge (today, if merging now) in `YYYY-MM-DD` form.
- Be honest about limits. Mission principle: never present a guess as fact. That applies to the changelog too.
- Keep each entry short: what a busy reader needs, nothing more.
