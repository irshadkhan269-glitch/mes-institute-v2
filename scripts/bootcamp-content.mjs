#!/usr/bin/env node
/**
 * 30-Day Bootcamp content loader.
 *
 *   node scripts/bootcamp-content.mjs check            validate content/bootcamp/*.md
 *   node scripts/bootcamp-content.mjs sql <out.sql>    validate, then write one idempotent SQL block
 *     --dry-run          end with an exception so every change rolls back (test run)
 *     --refresh-drafts   also overwrite existing lessons/assessments that are still drafts
 *   node scripts/bootcamp-content.mjs hashes          md5 of each lesson body and quiz, to compare with the database
 *
 * Format: see content/bootcamp/STYLE.md. The generated SQL:
 * - updates the bootcamp's summary, description and challenge settings (30 days, 1% risk, 1:2, certificate);
 * - parks old "DEMO lesson" rows at the end of their module as drafts (nothing is deleted);
 * - upserts modules by title and renumbers them;
 * - inserts lessons and assessments that don't exist yet (matched by title), always as drafts.
 *   With --refresh-drafts it also overwrites existing lessons/assessments that are still drafts.
 *   Published content is never modified.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const DIR = "content/bootcamp";
const COURSE_SLUG = "30-day-bootcamp";
const MODULE_QUIZ = { pass: 60, attempts: 10 };
const FINAL_QUIZ = { pass: 70, attempts: 3 };
const CHALLENGE = { days: 30, maxRiskPct: 1, minRR: 2, certificate: true };

const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

function parseHeader(lines) {
  const header = {};
  let i = 0;
  for (; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") break;
    const at = line.indexOf(":");
    if (at < 0) throw new Error(`bad header line: ${line}`);
    header[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return { header, body: lines.slice(i + 1).join("\n").trim() };
}

function parseQuiz(file, header, body, expected) {
  const quiz = { title: header.title, description: header.description ?? "", questions: [] };
  for (const chunk of body.split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean)) {
    const q = { prompt: "", options: [], correct: -1, explanation: "" };
    for (const line of chunk.split("\n")) {
      if (line.startsWith("Q: ")) q.prompt = line.slice(3).trim();
      else if (line.startsWith("A*: ")) { q.correct = q.options.length; q.options.push(line.slice(4).trim()); }
      else if (line.startsWith("A: ")) q.options.push(line.slice(3).trim());
      else if (line.startsWith("E: ")) q.explanation = line.slice(3).trim();
      else err(file, `quiz "${quiz.title}": unexpected line "${line.slice(0, 50)}"`);
    }
    const n = quiz.questions.length + 1;
    if (q.prompt.length < 2 || q.prompt.length > 2000) err(file, `Q${n}: prompt length`);
    if (q.options.length !== 4) err(file, `Q${n}: expected 4 options, got ${q.options.length}`);
    if ((chunk.match(/^A\*: /gm) ?? []).length !== 1) err(file, `Q${n}: needs exactly one A*`);
    if (!q.explanation || q.explanation.length > 2000) err(file, `Q${n}: explanation missing or too long`);
    quiz.questions.push(q);
  }
  if (quiz.questions.length !== expected) err(file, `quiz "${quiz.title}": expected ${expected} questions, got ${quiz.questions.length}`);
  if (!quiz.title || quiz.title.length > 160) err(file, "quiz title missing or too long");
  if (quiz.description.length > 2000) err(file, "quiz description too long");
  return quiz;
}

const BANNED = [
  [/\*\*|__|`/, "markdown emphasis or backticks"],
  [/https?:\/\/|www\./i, "link"],
  [/<\/?[a-z][^>]*>/i, "HTML"],
  [/^\s*\|.*\|\s*$/m, "table"],
  [/^>\s/m, "block quote"],
  [/\bM\.?E\.?S\.?\s*\(|M\.E\.S/, "expanded MES"],
  [/whatsapp|telegram|chatbot|\bAI\b|artificial intelligence/i, "excluded channel or AI reference"],
  // Review-only: these words are fine in negations ("does not guarantee") or about brokers ("a SEBI-registered broker").
  [/guarantee|assured returns?|financial freedom|risk[- ]free|sure[- ]shot|double your/i, "promise language (check wording)", "warn"],
  [/SEBI[- ]registered|NISM[- ]certified|approved by SEBI|registered with SEBI/i, "registration wording (must not refer to MES Institute)", "warn"],
  [/\$mes\$/, "reserved quote tag"],
];

function checkText(file, label, text) {
  for (const [re, what, level] of BANNED) if (re.test(text)) (level === "warn" ? warn : err)(file, `${label}: ${what}`);
}

function checkBody(file, label, body) {
  checkText(file, label, body);
  for (const block of body.split(/\n{2,}/)) {
    const lines = block.trim().split("\n");
    const bullets = lines.filter((l) => /^[-*] /.test(l)).length;
    if (bullets > 0 && bullets < lines.length) warn(file, `${label}: block mixes bullets and text ("${lines[0].slice(0, 40)}")`);
    if (/^#{1,3} /.test(lines[0]) && lines.length > 1) warn(file, `${label}: heading not followed by a blank line`);
    if (/^# /.test(lines[0])) err(file, `${label}: level-1 heading`);
    if (/^\d+\. /.test(lines[0]) && lines.length > 1) warn(file, `${label}: numbered list will render as plain lines`);
  }
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 450 || words > 850) warn(file, `${label}: ${words} words`);
  if (!/^## Key takeaways$/m.test(body)) warn(file, `${label}: no Key takeaways section`);
}

function parseModuleFile(file) {
  const text = readFileSync(join(DIR, file), "utf8").replace(/\r\n/g, "\n");
  const blocks = text.split(/^=== /m).map((b) => b.trim()).filter(Boolean);
  const mod = { file, lessons: [], quiz: null };
  for (const block of blocks) {
    const [kind, ...rest] = block.split("\n");
    const { header, body } = parseHeader(rest);
    if (kind === "MODULE") {
      mod.position = Number(header.position);
      mod.title = header.title;
      mod.summary = header.summary ?? "";
      if (!Number.isInteger(mod.position) || mod.position < 1) err(file, "module position");
      if (!mod.title || mod.title.length < 2 || mod.title.length > 120) err(file, "module title");
      if (mod.summary.length > 1000) err(file, "module summary too long");
    } else if (kind === "LESSON") {
      const l = { title: header.title, summary: header.summary ?? "", minutes: Number(header.minutes), body };
      const label = `lesson "${l.title}"`;
      if (!l.title || l.title.length < 2 || l.title.length > 160) err(file, `${label}: title length`);
      if (l.summary.length > 500) err(file, `${label}: summary over 500 characters`);
      if (l.summary.length > 200) warn(file, `${label}: summary over 200 characters`);
      if (!Number.isInteger(l.minutes) || l.minutes < 1 || l.minutes > 60) err(file, `${label}: minutes`);
      if (body.length > 20000) err(file, `${label}: body over 20,000 characters`);
      checkText(file, label, `${l.title}\n${l.summary}`);
      checkBody(file, label, body);
      mod.lessons.push(l);
    } else if (kind === "QUIZ") {
      mod.quiz = parseQuiz(file, header, body, 5);
      checkText(file, "quiz", body);
    } else err(file, `unknown block "${kind}"`);
  }
  if (!mod.title) err(file, "missing MODULE block");
  if (mod.lessons.length === 0) err(file, "no lessons");
  if (!mod.quiz) err(file, "no QUIZ block");
  return mod;
}

function load() {
  const files = readdirSync(DIR).filter((f) => /^m\d+-.*\.md$/.test(f)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
  const modules = files.map(parseModuleFile).sort((a, b) => a.position - b.position);
  modules.forEach((m, i) => m.position !== i + 1 && err(m.file, `positions must run 1..${modules.length} (got ${m.position})`));

  const finalText = readFileSync(join(DIR, "final-assessment.md"), "utf8").replace(/\r\n/g, "\n");
  const [fKind, ...fRest] = finalText.replace(/^=== /, "").split("\n");
  if (fKind.trim() !== "QUIZ") err("final-assessment.md", "must start with === QUIZ");
  const fParsed = parseHeader(fRest);
  const final = parseQuiz("final-assessment.md", fParsed.header, fParsed.body, 25);
  checkText("final-assessment.md", "final", fParsed.body);

  const courseText = readFileSync(join(DIR, "course.md"), "utf8").replace(/\r\n/g, "\n");
  const [cKind, ...cRest] = courseText.replace(/^=== /, "").split("\n");
  if (cKind.trim() !== "COURSE") err("course.md", "must start with === COURSE");
  const c = parseHeader(cRest);
  const course = { summary: c.header.summary ?? "", description: c.body };
  if (course.summary.length > 1000) err("course.md", "summary over 1,000 characters");
  if (course.description.length > 5000) err("course.md", "description over 5,000 characters");
  checkText("course.md", "course", courseText);

  // Correct answers shouldn't cluster in one position.
  for (const q of [...modules.map((m) => m.quiz), final].filter(Boolean)) {
    const counts = [0, 0, 0, 0];
    q.questions.forEach((x) => x.correct >= 0 && counts[x.correct]++);
    if (Math.max(...counts) > Math.ceil(q.questions.length * 0.5)) warn("quiz", `"${q.title}": correct answers cluster (${counts.join("/")})`);
  }
  return { modules, final, course };
}

const lit = (s) => (s == null ? "null" : `$mes$${s}$mes$`);

function quizSql(q, moduleVar, cfg, isFinal, refresh) {
  const qs = q.questions
    .map((x, i) => `      (v_assess, ${i + 1}, ${lit(x.prompt)}, ${lit(JSON.stringify(x.options))}::jsonb, ${x.correct}, ${lit(x.explanation)}, 1)`)
    .join(",\n");
  return `
  select id, status into v_assess, v_status from public.assessments where course_id = v_course and title = ${lit(q.title)};
  if v_assess is null then
    insert into public.assessments (course_id, module_id, title, description, pass_percent, max_attempts, is_final, status)
    values (v_course, ${moduleVar}, ${lit(q.title)}, ${lit(q.description)}, ${cfg.pass}, ${cfg.attempts}, ${isFinal}, 'draft')
    returning id into v_assess;
    v_do := true;
  else
${refresh ? `    v_do := v_status = 'draft';
    if v_do then
      update public.assessments set module_id = ${moduleVar}, description = ${lit(q.description)}, pass_percent = ${cfg.pass}, max_attempts = ${cfg.attempts}, is_final = ${isFinal} where id = v_assess;
      delete from public.questions where assessment_id = v_assess;
    end if;` : "    v_do := false;"}
  end if;
  if v_do then
    insert into public.questions (assessment_id, position, prompt, options, correct_index, explanation, points) values
${qs};
  end if;`;
}

function toSql({ modules, final, course }, refresh, dryRun = false) {
  const parts = [];
  parts.push(`-- Generated by scripts/bootcamp-content.mjs. Idempotent; content is inserted as drafts.
do $load$
declare
  v_course uuid;
  v_mod uuid;
  v_lesson uuid;
  v_assess uuid;
  v_status public.lesson_status;
  v_do boolean;
  v_left integer;
begin
  select id into v_course from public.courses where slug = '${COURSE_SLUG}';
  if v_course is null then raise exception 'Course ${COURSE_SLUG} not found'; end if;

  update public.courses
  set summary = ${lit(course.summary)},
      description = ${lit(course.description)},
      challenge_days = ${CHALLENGE.days},
      challenge_max_risk_pct = ${CHALLENGE.maxRiskPct},
      challenge_min_rr = ${CHALLENGE.minRR},
      certificate_requires_challenge = ${CHALLENGE.certificate}
  where id = v_course;

  -- Old placeholder lessons: hidden and moved to the end of their module. Nothing is deleted.
  update public.lessons set status = 'draft', position = 900 + position
  where course_id = v_course and title like 'DEMO lesson%' and position < 900;

  -- Free positions 1..n, then place each module (unique constraint is deferred to commit).
  update public.course_modules set position = position + 100 where course_id = v_course and position <= 100;`);

  for (const m of modules) {
    parts.push(`
  -- Module ${m.position}: ${m.title.replace(/\n/g, " ")}
  select id into v_mod from public.course_modules where course_id = v_course and title = ${lit(m.title)};
  if v_mod is null then
    insert into public.course_modules (course_id, position, title, summary) values (v_course, ${m.position}, ${lit(m.title)}, ${lit(m.summary)}) returning id into v_mod;
  else
    update public.course_modules set position = ${m.position}, summary = ${lit(m.summary)} where id = v_mod;
  end if;
  update public.lessons set position = position + 100 where module_id = v_mod and position <= 100 and title not like 'DEMO lesson%';`);
    m.lessons.forEach((l, i) => {
      parts.push(`
  select id, status into v_lesson, v_status from public.lessons where module_id = v_mod and title = ${lit(l.title)};
  if v_lesson is null then
    insert into public.lessons (course_id, module_id, position, title, summary, body, status, duration_seconds)
    values (v_course, v_mod, ${i + 1}, ${lit(l.title)}, ${lit(l.summary)}, ${lit(l.body)}, 'draft', ${l.minutes * 60});
${refresh ? `  elsif v_status = 'draft' then
    update public.lessons set position = ${i + 1}, summary = ${lit(l.summary)}, body = ${lit(l.body)}, duration_seconds = ${l.minutes * 60} where id = v_lesson;
` : ""}  else
    update public.lessons set position = ${i + 1} where id = v_lesson;
  end if;`);
    });
    parts.push(quizSql(m.quiz, "v_mod", MODULE_QUIZ, false, refresh));
  }

  parts.push(`
  select count(*) into v_left from public.course_modules where course_id = v_course and position > 100;
  if v_left > 0 then raise exception '% existing module(s) did not match a module title; nothing was changed', v_left; end if;
  select count(*) into v_left from public.lessons l join public.course_modules m on m.id = l.module_id
  where m.course_id = v_course and l.position between 101 and 899;
  if v_left > 0 then raise exception '% existing lesson(s) did not match a lesson title; nothing was changed', v_left; end if;
${quizSql(final, "null", FINAL_QUIZ, true, refresh)}
${dryRun ? "  raise exception 'DRY RUN OK: every step succeeded and all changes were rolled back';\n" : ""}end
$load$;`);
  return parts.join("\n");
}

const [cmd, out, ...flags] = process.argv.slice(2);
const content = load();
for (const w of warnings) console.warn(`warn  ${w}`);
for (const e of errors) console.error(`error ${e}`);
const lessonCount = content.modules.reduce((n, m) => n + m.lessons.length, 0);
console.log(`${content.modules.length} modules, ${lessonCount} lessons, ${content.modules.length + 1} quizzes · ${errors.length} errors, ${warnings.length} warnings`);
if (errors.length) process.exit(1);
if (cmd === "sql") {
  if (!out) throw new Error("usage: sql <out.sql> [--refresh-drafts] [--dry-run]");
  writeFileSync(out, toSql(content, flags.includes("--refresh-drafts"), flags.includes("--dry-run")));
  console.log(`wrote ${out}`);
} else if (cmd === "hashes") {
  // Fingerprints that match md5(body) and the quiz string_agg in the verification query (see REVIEW.md).
  const md5 = (s) => createHash("md5").update(s, "utf8").digest("hex");
  for (const m of content.modules) for (const l of m.lessons) console.log(`lesson\t${md5(l.body)}\t${l.title}`);
  for (const q of [...content.modules.map((m) => m.quiz), content.final]) {
    const agg = q.questions.map((x) => `${x.prompt}|[${x.options.map((o) => JSON.stringify(o)).join(", ")}]|${x.correct}|${x.explanation}`).join("#");
    console.log(`quiz\t${md5(agg)}\t${q.title}`);
  }
} else if (cmd !== "check") {
  console.log("usage: node scripts/bootcamp-content.mjs check | sql <out.sql> [--refresh-drafts]");
}
