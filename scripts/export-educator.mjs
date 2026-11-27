#!/usr/bin/env node
// export-educator.mjs: generates self-contained, offline-openable printable HTML
// curriculum guides (published/guides/<tradition>.html) and UTF-8-BOM RFC 4180
// spreadsheet exports (published/exports/<tradition>-{topics,outline,crosswalks}.csv).
//   node scripts/export-educator.mjs [--check]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const BOM = '\uFEFF'
const list = (x) => (Array.isArray(x) ? x : [])

const UI = {
  en: {
    pageTitle: (tr, ver) => `3lm Atlas Educator Curriculum Guide - ${tr} (v${ver})`,
    h1: (tr) => `3lm Atlas Curriculum Guide: ${tr}`,
    notSpecified: 'Not specified',
    versionLabel: 'Version:',
    worshipAuthLabel: 'Worship authority:',
    acceptedCountLabel: 'Accepted items:',
    partialCountLabel: 'Partially accepted:',
    draftCountLabel: 'Draft (not yet reviewed):',
    cwNotice: null,
    filterAria: 'Filter curriculum guide',
    bandLabel: 'Age band',
    allBands: 'All ages (6-12)',
    bandOpt: (b) => `Ages ${b}`,
    subjectLabel: 'Subject',
    allSubjects: 'All subjects',
    statusLabel: 'Review status',
    allStatuses: 'All statuses',
    acceptedOnly: 'Accepted only',
    nonAccepted: 'Draft or awaiting review',
    seriesLabel: 'Anchor textbook',
    allSeries: 'All topics (ignore textbook)',
    mappedTo: (s) => `Mapped to ${s}`,
    gapsIn: (s) => `Uncovered gaps in ${s}`,
    selfLabel: 'Mastery check type',
    allSelf: 'All check types',
    selfOnly: 'Self-contained checks only',
    extOnly: 'Requires class word/surah list',
    printBtn: 'Print Scope & Sequence',
    summaryCount: (sc, tc) => `Showing ${sc} outline statements and ${tc} learning topics.`,
    sec1Title: '1. Subject & Strand Scope Overview',
    outlineCols: ['ID', 'Ages', 'Subject', 'Strand', 'Summary', 'Status'],
    noStatements: 'No outline statements published in this slice yet.',
    notTaughtText: 'Not taught at this age.',
    diffPrefix: 'Tradition note:',
    sec2Title: '2. Learning Topics, Mastery Signs & Textbook Crosswalks',
    noTopics: 'No learning topics published in this slice yet.',
    agesInline: (a, b) => `Ages ${a}-${b}`,
    agesLower: (a, b) => `ages ${a}-${b}`,
    authorityInline: (a) => `Authority: ${a}`,
    appliesInline: (ap) => `Applies to: ${ap}`,
    selfBadge: 'Self-contained check',
    extBadge: 'Requires class word/surah list',
    untranslatedBadge: 'Untranslated fallback',
    statusText: (st) => st,
    signsHeading: 'Observable mastery signs:',
    promptHeading: 'Parent / teacher check prompt:',
    hardHeading: 'Needed first (hard prerequisites):',
    softHeading: 'Helpful background (soft prerequisites):',
    sourcesHeading: 'Sources:',
    cwHeading: 'Aligned textbooks:',
    cwUnmapped: 'Unmapped standard outcome (coverage gap in anchor textbooks)',
    hiddenPrereqPrefix: 'External prerequisite outside current filter: ',
    listSep: '; ',
    commaSep: ', ',
    footerNote: 'This guide records what each tradition teaches and issues no religious ruling. Zero personal data is collected or transmitted by this offline file.',
    topicCsvHeaders: [
      'id', 'status', 'shared', 'age_band', 'age_range_start', 'age_range_end',
      'subject', 'strand', 'name', 'type', 'authority', 'applicability',
      'self_contained_assessment', 'description', 'mastery_signs', 'assessment_prompt',
      'hard_prerequisites', 'soft_prerequisites', 'source_citations', 'anchor_crosswalks',
      'keep_in_school', 'target_term_or_week', 'school_notes',
    ],
    outlineCsvHeaders: [
      'id', 'status', 'shared', 'age_band', 'subject', 'strand', 'not_taught', 'authority', 'summary', 'difference',
    ],
    cwCsvHeaders: [
      'reference_slug', 'series_label', 'level', 'unit_or_lesson', 'granularity',
      'crosswalk_code', 'mapping_status', 'topic_id', 'topic_name', 'age_band',
      'subject', 'strand', 'review_status', 'self_contained_assessment',
    ],
  },
  ar: {
    pageTitle: (tr, ver) => `دليل منهج أطلس علم للمعلمين - ${tr} (الإصدار ${ver})`,
    h1: (tr) => `دليل منهج أطلس علم: ${tr}`,
    notSpecified: 'غير محدد',
    versionLabel: 'الإصدار:',
    worshipAuthLabel: 'المرجعية الفقهية في العبادات:',
    acceptedCountLabel: 'البنود المعتمدة:',
    partialCountLabel: 'المعتمدة جزئياً:',
    draftCountLabel: 'مسودة (لم تراجع بعد):',
    cwNotice: 'مواءمات إرشادية مع فهارس الكتب المدرسية المنشورة للعموم؛ غير معتمدة من الناشرين المعنيين.',
    filterAria: 'تصفية دليل المنهج',
    bandLabel: 'الفئة العمرية',
    allBands: 'جميع الأعمار (6-12)',
    bandOpt: (b) => `الأعمار ${b}`,
    subjectLabel: 'المادة',
    allSubjects: 'جميع المواد',
    statusLabel: 'حالة المراجعة',
    allStatuses: 'جميع الحالات',
    acceptedOnly: 'المعتمد فقط',
    nonAccepted: 'مسودة أو بانتظار المراجعة',
    seriesLabel: 'الكتاب المدرسي المرجعي',
    allSeries: 'جميع المواضيع (دون تصفية بالكتاب)',
    mappedTo: (s) => `مرتبط بـ ${s}`,
    gapsIn: (s) => `فجوات غير مغطاة في ${s}`,
    selfLabel: 'نوع التحقق من الإتقان',
    allSelf: 'جميع أنواع التحقق',
    selfOnly: 'تحقق ذاتي مكتفٍ بذاته فقط',
    extOnly: 'يتطلب قائمة كلمات أو سور الصف',
    printBtn: 'طباعة المدى والتتابع',
    summaryCount: (sc, tc) => `عرض ${sc} بياناً عاماً و${tc} موضوعاً تعليمياً.`,
    sec1Title: '1. نظرة عامة على مدى المواد والمحاور',
    outlineCols: ['المعرف', 'الأعمار', 'المادة', 'المحور', 'الملخص', 'الحالة'],
    noStatements: 'لا توجد بيانات عامة منشورة في هذه الشريحة بعد.',
    notTaughtText: 'لا يُدرَّس في هذه المرحلة العمرية.',
    diffPrefix: 'ملاحظة الاختلاف:',
    sec2Title: '2. المواضيع التعليمية وعلامات الإتقان ومواءمة الكتب المدرسية',
    noTopics: 'لا توجد مواضيع تعليمية منشورة في هذه الشريحة بعد.',
    agesInline: (a, b) => `الأعمار ${a}-${b}`,
    agesLower: (a, b) => `الأعمار ${a}-${b}`,
    authorityInline: (a) => `المرجعية: ${a}`,
    appliesInline: (ap) => `خاص بـ: ${ap === 'female' ? 'الإناث' : ap === 'male' ? 'الذكور' : ap}`,
    selfBadge: 'تحقق ذاتي مكتفٍ بذاته',
    extBadge: 'يتطلب قائمة كلمات أو سور الصف',
    untranslatedBadge: 'نص إنجليزي احتياطي',
    statusText: (st) => {
      if (st === 'accepted') return 'معتمد'
      if (st === 'partially-accepted') return 'معتمد جزئياً'
      if (st === 'draft, not yet reviewed') return 'مسودة لم تراجع بعد'
      return st
    },
    signsHeading: 'علامات الإتقان الملاحظة:',
    promptHeading: 'سؤال التحقق للمعلم أو ولي الأمر:',
    hardHeading: 'مطلوب أولاً (متطلبات سابقة أساسية):',
    softHeading: 'خلفية مساعدة (متطلبات سابقة مساندة):',
    sourcesHeading: 'المصادر:',
    cwHeading: 'الكتب المدرسية الموافقة:',
    cwUnmapped: 'مخرج قياسي غير مرتبط (فجوة تغطية في الكتب المدرسية المرجعية)',
    hiddenPrereqPrefix: 'متطلب أساسي خارج نطاق التصفية الحالية: ',
    listSep: '؛ ',
    commaSep: '، ',
    footerNote: 'يسجل هذا الدليل ما يدرّسه كل تقليد ولا يصدر أي فتوى أو حكم شرعي. لا يجمع هذا الملف المحلي أي بيانات شخصية ولا يرسلها.',
    topicCsvHeaders: [
      'المعرف', 'الحالة', 'مشترك', 'الفئة_العمرية', 'بداية_العمر', 'نهاية_العمر',
      'المادة', 'المحور', 'العنوان', 'النوع', 'المرجعية_الفقهية', 'نطاق_الانطباق',
      'تحقق_ذاتي_مكتف', 'الوصف', 'علامات_الإتقان', 'سؤال_التحقق',
      'المتطلبات_الأساسية', 'المتطلبات_المساندة', 'المصادر_التراثية', 'مواءمة_الكتب_المدرسية',
      'تضمين_في_المدرسة', 'الفصل_أو_الأسبوع_المستهدف', 'ملاحظات_المدرسة',
    ],
    outlineCsvHeaders: [
      'المعرف', 'الحالة', 'مشترك', 'الفئة_العمرية', 'المادة', 'المحور', 'غير_مدرس', 'المرجعية_الفقهية', 'الملخص', 'ملاحظة_الاختلاف',
    ],
    cwCsvHeaders: [
      'معرف_المرجع', 'اسم_السلسلة', 'المستوى', 'الوحدة_أو_الدرس', 'مستوى_التفصيل',
      'رمز_المواءمة', 'حالة_المواءمة', 'معرف_الموضوع', 'عنوان_الموضوع', 'الفئة_العمرية',
      'المادة', 'المحور', 'حالة_المراجعة', 'تحقق_ذاتي_مكتف',
    ],
  },
}

const uiFor = (view) => UI[view?.language] ?? UI.en

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function csvCell(value) {
  const s = value == null ? '' : String(value)
  if (/[",\r\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`
  return s
}

function toCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')]
  for (const r of rows) lines.push(r.map(csvCell).join(','))
  return `${BOM}${lines.join('\n')}\n`
}

function ageBandLabel(startAge, ageBands) {
  for (const b of list(ageBands)) {
    if (startAge >= b.start && startAge <= b.end) return `${b.start}-${b.end}`
  }
  const last = list(ageBands).at(-1)
  return last ? `${last.start}-${last.end}` : `${startAge}-${startAge}`
}

function formatCitations(claims) {
  return list(claims)
    .map((c) => `${c.source?.work ?? ''} ${c.source?.locator ?? ''} [${c.grade ?? ''}]`.trim())
    .filter(Boolean)
    .join('; ')
}

function formatCrosswalks(refs) {
  return list(refs)
    .map((r) => {
      const loc = r.unitOrLesson ? `${r.level} / ${r.unitOrLesson}` : r.level
      return `${r.code} (${r.shortLabel} - ${loc})`
    })
    .join('; ')
}

function buildTopicsCsv(view, crosswalkView, ageBands) {
  const ui = uiFor(view)
  const headers = ui.topicCsvHeaders
  const topicById = new Map(list(view.topics).map((t) => [t.id, t]))
  const hardByTopic = new Map()
  const softByTopic = new Map()
  for (const d of list(view.dependencies)) {
    const prereq = topicById.get(d.prerequisiteId)
    const label = prereq ? `${d.prerequisiteId} (${prereq.name})` : d.prerequisiteId
    const bucket = d.strength === 'hard' ? hardByTopic : softByTopic
    bucket.set(d.topicId, [...(bucket.get(d.topicId) ?? []), label])
  }
  const byTopicCw = crosswalkView?.byTopicId ?? {}
  const rows = list(view.topics).map((t) => [
    t.id,
    ui.statusText(t.status),
    String(Boolean(t.shared)),
    ageBandLabel(t.ageRangeStart, ageBands),
    t.ageRangeStart,
    t.ageRangeEnd,
    t.subject,
    t.domain,
    t.name,
    t.type,
    t.authority ?? '',
    t.applicability ?? 'all',
    String(Boolean(t.selfContainedAssessment)),
    t.description,
    list(t.evidence).join(ui.listSep),
    t.assessmentPrompt,
    (hardByTopic.get(t.id) ?? []).join(ui.listSep),
    (softByTopic.get(t.id) ?? []).join(ui.listSep),
    formatCitations(t.claims),
    formatCrosswalks(byTopicCw[t.id]),
    '',
    '',
    '',
  ])
  return toCsv(headers, rows)
}

function buildOutlineCsv(view, ageBands) {
  const ui = uiFor(view)
  const headers = ui.outlineCsvHeaders
  const rows = list(view.statements).map((s) => [
    s.id,
    ui.statusText(s.status),
    String(Boolean(s.shared)),
    ageBandLabel(s.ageRangeStart, ageBands),
    s.subject,
    s.domain,
    String(Boolean(s.notTaught)),
    s.authority ?? '',
    s.notTaught ? '' : (s.summary ?? ''),
    s.difference ?? '',
  ])
  return toCsv(headers, rows)
}

function buildCrosswalksCsv(view, crosswalkView, ageBands) {
  const ui = uiFor(view)
  const headers = ui.cwCsvHeaders
  const topicById = new Map(list(view.topics).map((t) => [t.id, t]))
  const rows = []
  for (const s of list(crosswalkView?.series)) {
    for (const e of list(s.entries)) {
      for (const tid of list(e.topicIds)) {
        const t = topicById.get(tid)
        if (!t) continue
        rows.push([
          s.referenceSlug,
          s.shortLabel,
          e.level,
          e.unitOrLesson ?? '',
          e.granularity,
          e.code,
          'MAPPED',
          t.id,
          t.name,
          ageBandLabel(t.ageRangeStart, ageBands),
          t.subject,
          t.domain,
          ui.statusText(t.status),
          String(Boolean(t.selfContainedAssessment)),
        ])
      }
    }
    for (const [band, ids] of Object.entries(s.uncoveredByAgeBand ?? {})) {
      for (const tid of list(ids)) {
        const t = topicById.get(tid)
        if (!t) continue
        rows.push([
          s.referenceSlug,
          s.shortLabel,
          '',
          '',
          '',
          '',
          'UNMAPPED_STANDARD_GAP',
          t.id,
          t.name,
          band,
          t.subject,
          t.domain,
          ui.statusText(t.status),
          String(Boolean(t.selfContainedAssessment)),
        ])
      }
    }
  }
  return toCsv(headers, rows)
}

function statusBadgeClass(status) {
  if (status === 'accepted') return 'badge-accepted'
  if (status === 'partially-accepted') return 'badge-partial'
  return 'badge-draft'
}

function buildGuideHtml(view, crosswalkView, ageBands) {
  const ui = uiFor(view)
  const htmlLang = view?.language ?? 'en'
  const dirAttr = view?.dir ? ` dir="${escapeHtml(view.dir)}"` : ''
  const trTitle = view.traditionLabel ?? view.tradition
  const authTitle = view.authorityLabel ?? view.authority ?? ui.notSpecified
  const bands = list(ageBands).map((b) => `${b.start}-${b.end}`)
  const subjects = [...new Set([...list(view.statements), ...list(view.topics)].map((x) => x.subject).filter(Boolean))]
  const seriesList = list(crosswalkView?.series)
  const byTopicCw = crosswalkView?.byTopicId ?? {}
  const topicById = new Map(list(view.topics).map((t) => [t.id, t]))

  const hardPrereqsByTopic = new Map()
  const softPrereqsByTopic = new Map()
  for (const d of list(view.dependencies)) {
    const bucket = d.strength === 'hard' ? hardPrereqsByTopic : softPrereqsByTopic
    bucket.set(d.topicId, [...(bucket.get(d.topicId) ?? []), d.prerequisiteId])
  }

  const outlineRowsHtml = list(view.statements)
    .map((s) => {
      const band = ageBandLabel(s.ageRangeStart, ageBands)
      const summaryText = s.notTaught ? ui.notTaughtText : (s.summary ?? '')
      return `<tr class="outline-row" data-band="${escapeHtml(band)}" data-subject="${escapeHtml(s.subject)}" data-status="${escapeHtml(s.status)}">
        <td><code>${escapeHtml(s.id)}</code></td>
        <td>${escapeHtml(band)}</td>
        <td>${escapeHtml(s.subject)}</td>
        <td>${escapeHtml(s.domain)}</td>
        <td>${escapeHtml(summaryText)}${s.difference ? `<div class="diff-note">${escapeHtml(ui.diffPrefix)} ${escapeHtml(s.difference)}</div>` : ''}</td>
        <td><span class="badge ${statusBadgeClass(s.status)}">${escapeHtml(ui.statusText(s.status))}</span></td>
      </tr>`
    })
    .join('\n')

  const topicCardsHtml = list(view.topics)
    .map((t) => {
      const band = ageBandLabel(t.ageRangeStart, ageBands)
      const cwRefs = list(byTopicCw[t.id])
      const cwSlugs = [...new Set(cwRefs.map((r) => r.referenceSlug))].join(',')
      const hardIds = hardPrereqsByTopic.get(t.id) ?? []
      const softIds = softPrereqsByTopic.get(t.id) ?? []
      const renderPrereq = (pid) => {
        const pt = topicById.get(pid)
        if (!pt) return `<code>${escapeHtml(pid)}</code>`
        return `<code>${escapeHtml(pid)}</code> ${escapeHtml(pt.name)} (${escapeHtml(pt.subject)}${escapeHtml(ui.commaSep)}${escapeHtml(ui.agesLower(pt.ageRangeStart, pt.ageRangeEnd))})`
      }
      const standaloneBadge = t.selfContainedAssessment
        ? `<span class="badge badge-self">${escapeHtml(ui.selfBadge)}</span>`
        : `<span class="badge badge-extlist">${escapeHtml(ui.extBadge)}</span>`
      const untranslatedBadge = t.untranslated
        ? ` <span class="badge badge-draft">${escapeHtml(ui.untranslatedBadge)}</span>`
        : ''
      const authText = t.authority
        ? (t.authority === view.authority && view.authorityLabel ? view.authorityLabel : t.authority)
        : null
      const cwHtml = cwRefs.length
        ? `<div class="meta-line"><strong>${escapeHtml(ui.cwHeading)}</strong> ${cwRefs.map((r) => `<span class="cw-chip">${escapeHtml(r.shortLabel)}: ${escapeHtml(r.level)}${r.unitOrLesson ? ` (${escapeHtml(r.unitOrLesson)})` : ''} [<code>${escapeHtml(r.code)}</code>]</span>`).join(' ')}</div>`
        : `<div class="meta-line muted"><strong>${escapeHtml(ui.cwHeading)}</strong> ${escapeHtml(ui.cwUnmapped)}</div>`
      const citationsHtml = list(t.claims).length
        ? `<div class="meta-line"><strong>${escapeHtml(ui.sourcesHeading)}</strong> ${escapeHtml(formatCitations(t.claims))}</div>`
        : ''
      return `<article class="topic-card" id="topic-${escapeHtml(t.id)}" data-id="${escapeHtml(t.id)}" data-band="${escapeHtml(band)}" data-subject="${escapeHtml(t.subject)}" data-subject-slug="${escapeHtml(t.subjectSlug ?? '')}" data-status="${escapeHtml(t.status)}" data-self="${t.selfContainedAssessment ? 'self' : 'external'}" data-series="${escapeHtml(cwSlugs)}" data-hard-prereqs="${escapeHtml(hardIds.join(','))}">
        <header class="card-head">
          <div>
            <span class="topic-id"><code>${escapeHtml(t.id)}</code></span>
            <h3 class="topic-title">${escapeHtml(t.name)}</h3>
            <div class="topic-sub">${escapeHtml(t.subject)} &middot; ${escapeHtml(t.domain)} &middot; ${escapeHtml(ui.agesInline(t.ageRangeStart, t.ageRangeEnd))}${authText ? ` &middot; ${escapeHtml(ui.authorityInline(authText))}` : ''}${t.applicability && t.applicability !== 'all' ? ` &middot; ${escapeHtml(ui.appliesInline(t.applicability))}` : ''}</div>
          </div>
          <div class="badges">
            <span class="badge ${statusBadgeClass(t.status)}">${escapeHtml(ui.statusText(t.status))}</span>
            ${standaloneBadge}${untranslatedBadge}
          </div>
        </header>
        <p class="topic-desc">${escapeHtml(t.description)}</p>
        <div class="signs-box">
          <strong>${escapeHtml(ui.signsHeading)}</strong>
          <ul>${list(t.evidence).map((ev) => `<li>${escapeHtml(ev)}</li>`).join('')}</ul>
        </div>
        <div class="prompt-box"><strong>${escapeHtml(ui.promptHeading)}</strong> ${escapeHtml(t.assessmentPrompt)}</div>
        ${hardIds.length ? `<div class="meta-line"><strong>${escapeHtml(ui.hardHeading)}</strong> ${hardIds.map(renderPrereq).join(escapeHtml(ui.listSep))}</div>` : ''}
        ${softIds.length ? `<div class="meta-line"><strong>${escapeHtml(ui.softHeading)}</strong> ${softIds.map(renderPrereq).join(escapeHtml(ui.listSep))}</div>` : ''}
        <div class="hidden-prereq-note" hidden></div>
        ${citationsHtml}
        ${cwHtml}
      </article>`
    })
    .join('\n')

  const prereqDirectory = Object.fromEntries(
    list(view.topics).map((t) => [
      t.id,
      { name: t.name, subject: t.subject, ages: `${t.ageRangeStart}-${t.ageRangeEnd}` },
    ]),
  )
  const uiClient = {
    hiddenPrefix: ui.hiddenPrereqPrefix,
    listSep: ui.listSep,
    commaSep: ui.commaSep,
    agesWord: htmlLang === 'ar' ? 'الأعمار ' : 'ages ',
    summaryPrefix: htmlLang === 'ar' ? 'عرض ' : 'Showing ',
    summaryMid: htmlLang === 'ar' ? ' بياناً عاماً و' : ' outline statements and ',
    summarySuffix: htmlLang === 'ar' ? ' موضوعاً تعليمياً.' : ' learning topics.',
  }
  const cwNoticeText = ui.cwNotice ?? crosswalkView?.notice ?? null

  return `<!doctype html>
<html lang="${escapeHtml(htmlLang)}"${dirAttr}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
  <title>${escapeHtml(ui.pageTitle(trTitle, view.version))}</title>
  <style>
    :root { --ink: #1b2430; --muted: #52606d; --line: #d9e2ec; --bg: #f8fafc; --card: #ffffff; --ok-bg: #e6fffa; --ok-fg: #0b6e4f; --warn-bg: #fffbea; --warn-fg: #8d5800; --ext-bg: #eef2ff; --ext-fg: #3730a3; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, Segoe UI, Tahoma, Roboto, sans-serif; color: var(--ink); background: var(--bg); margin: 0; padding: 1.5rem; line-height: 1.5; }
    main { max-width: 1080px; margin: 0 auto; }
    header.page-head { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 1.25rem; margin-bottom: 1rem; }
    h1 { margin: 0 0 0.35rem 0; font-size: 1.5rem; }
    h2 { margin-top: 1.5rem; font-size: 1.2rem; border-bottom: 1px solid var(--line); padding-bottom: 0.35rem; }
    .meta-strip { color: var(--muted); font-size: 0.92rem; display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .notice-banner { margin-top: 0.75rem; padding: 0.65rem 0.85rem; background: var(--warn-bg); color: var(--warn-fg); border: 1px solid #f6e05e; border-radius: 6px; font-size: 0.92rem; }
    .filters { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 1rem; margin-bottom: 1rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; align-items: end; }
    .filters label { display: block; font-size: 0.82rem; font-weight: 600; color: var(--muted); margin-bottom: 0.25rem; }
    .filters select, .filters button { width: 100%; padding: 0.45rem 0.55rem; border: 1px solid var(--line); border-radius: 6px; font-size: 0.9rem; background: #fff; color: var(--ink); }
    .filters button.primary { background: #1b2430; color: #fff; cursor: pointer; font-weight: 600; }
    .summary-count { font-size: 0.9rem; color: var(--muted); margin: 0.5rem 0 1rem; }
    table { width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--line); font-size: 0.9rem; }
    th, td { border: 1px solid var(--line); padding: 0.5rem 0.65rem; text-align: start; vertical-align: top; }
    th { background: #f0f4f8; }
    .topic-card { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 1rem; margin-bottom: 0.85rem; }
    .card-head { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
    .topic-title { margin: 0.15rem 0; font-size: 1.05rem; }
    .topic-sub { font-size: 0.84rem; color: var(--muted); }
    .badges { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .badge { display: inline-block; padding: 0.18rem 0.5rem; border-radius: 999px; font-size: 0.76rem; font-weight: 600; }
    .badge-accepted { background: var(--ok-bg); color: var(--ok-fg); border: 1px solid #81e6d9; }
    .badge-partial, .badge-draft { background: var(--warn-bg); color: var(--warn-fg); border: 1px solid #f6e05e; }
    .badge-self { background: #f0f4f8; color: #334e68; }
    .badge-extlist { background: var(--ext-bg); color: var(--ext-fg); border: 1px solid #c7d2fe; }
    .signs-box ul { margin: 0.25rem 0 0.5rem 0; padding-inline-start: 1.25rem; }
    .prompt-box, .meta-line { font-size: 0.9rem; margin-top: 0.4rem; }
    .muted, .diff-note { color: var(--muted); font-size: 0.85rem; }
    .cw-chip { display: inline-block; background: #f0f4f8; padding: 0.1rem 0.4rem; border-radius: 4px; margin-inline-end: 0.25rem; font-size: 0.82rem; }
    .hidden-prereq-note { margin-top: 0.5rem; padding: 0.45rem 0.65rem; background: var(--warn-bg); color: var(--warn-fg); border-inline-start: 3px solid #d69e2e; font-size: 0.84rem; }
    footer { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--line); font-size: 0.85rem; color: var(--muted); }
    @media print {
      body { background: #fff; padding: 0; }
      .filters { display: none !important; }
      .topic-card, tr.outline-row { break-inside: avoid; page-break-inside: avoid; }
      header.page-head { border: none; border-bottom: 2px solid #000; border-radius: 0; padding: 0 0 0.75rem 0; }
    }
  </style>
</head>
<body>
<main>
  <header class="page-head">
    <h1>${escapeHtml(ui.h1(trTitle))}</h1>
    <div class="meta-strip">
      <span><strong>${escapeHtml(ui.versionLabel)}</strong> ${escapeHtml(view.version)}</span>
      <span><strong>${escapeHtml(ui.worshipAuthLabel)}</strong> ${escapeHtml(authTitle)}</span>
      <span><strong>${escapeHtml(ui.acceptedCountLabel)}</strong> ${Number(view.counts?.accepted ?? 0)}</span>
      <span><strong>${escapeHtml(ui.partialCountLabel)}</strong> ${Number(view.counts?.awaiting ?? 0)}</span>
      <span><strong>${escapeHtml(ui.draftCountLabel)}</strong> ${Number(view.counts?.draft ?? 0)}</span>
    </div>
    ${view.notice ? `<div class="notice-banner">${escapeHtml(view.notice)}</div>` : ''}
    ${cwNoticeText ? `<div class="muted" style="margin-top:0.5rem;">${escapeHtml(cwNoticeText)}</div>` : ''}
  </header>

  <section class="filters" aria-label="${escapeHtml(ui.filterAria)}">
    <div>
      <label for="f-band">${escapeHtml(ui.bandLabel)}</label>
      <select id="f-band">
        <option value="all">${escapeHtml(ui.allBands)}</option>
        ${bands.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(ui.bandOpt(b))}</option>`).join('')}
      </select>
    </div>
    <div>
      <label for="f-subject">${escapeHtml(ui.subjectLabel)}</label>
      <select id="f-subject">
        <option value="all">${escapeHtml(ui.allSubjects)}</option>
        ${subjects.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
      </select>
    </div>
    <div>
      <label for="f-status">${escapeHtml(ui.statusLabel)}</label>
      <select id="f-status">
        <option value="all">${escapeHtml(ui.allStatuses)}</option>
        <option value="accepted">${escapeHtml(ui.acceptedOnly)}</option>
        <option value="non-accepted">${escapeHtml(ui.nonAccepted)}</option>
      </select>
    </div>
    <div>
      <label for="f-series">${escapeHtml(ui.seriesLabel)}</label>
      <select id="f-series">
        <option value="all">${escapeHtml(ui.allSeries)}</option>
        ${seriesList.map((s) => `<option value="mapped:${escapeHtml(s.referenceSlug)}">${escapeHtml(ui.mappedTo(s.shortLabel))}</option><option value="gap:${escapeHtml(s.referenceSlug)}">${escapeHtml(ui.gapsIn(s.shortLabel))}</option>`).join('')}
      </select>
    </div>
    <div>
      <label for="f-self">${escapeHtml(ui.selfLabel)}</label>
      <select id="f-self">
        <option value="all">${escapeHtml(ui.allSelf)}</option>
        <option value="self">${escapeHtml(ui.selfOnly)}</option>
        <option value="external">${escapeHtml(ui.extOnly)}</option>
      </select>
    </div>
    <div>
      <button type="button" class="primary" id="btn-print">${escapeHtml(ui.printBtn)}</button>
    </div>
  </section>

  <div class="summary-count" id="filter-summary">${escapeHtml(ui.summaryCount(list(view.statements).length, list(view.topics).length))}</div>

  <section>
    <h2>${escapeHtml(ui.sec1Title)}</h2>
    <table>
      <thead>
        <tr>${ui.outlineCols.map((col) => `<th>${escapeHtml(col)}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${outlineRowsHtml || `<tr><td colspan="6">${escapeHtml(ui.noStatements)}</td></tr>`}
      </tbody>
    </table>
  </section>

  <section>
    <h2>${escapeHtml(ui.sec2Title)}</h2>
    ${topicCardsHtml || `<p>${escapeHtml(ui.noTopics)}</p>`}
  </section>

  <footer>
    <p>3lm Atlas · https://bearwitness.fyi · CC BY-NC-SA 4.0</p>
    <p>${escapeHtml(ui.footerNote)}</p>
  </footer>
</main>
<script id="prereq-directory" type="application/json">${JSON.stringify(prereqDirectory).replaceAll('<', '\\u003c')}</script>
<script id="ui-strings" type="application/json">${JSON.stringify(uiClient).replaceAll('<', '\\u003c')}</script>
<script>
(function () {
  const prereqs = JSON.parse(document.getElementById('prereq-directory').textContent || '{}');
  const uiText = JSON.parse(document.getElementById('ui-strings').textContent || '{}');
  const bandEl = document.getElementById('f-band');
  const subEl = document.getElementById('f-subject');
  const statusEl = document.getElementById('f-status');
  const seriesEl = document.getElementById('f-series');
  const selfEl = document.getElementById('f-self');
  const summaryEl = document.getElementById('filter-summary');
  const printBtn = document.getElementById('btn-print');

  function matchStatus(val, filter) {
    if (filter === 'all') return true;
    if (filter === 'accepted') return val === 'accepted';
    return val !== 'accepted';
  }

  function applyFilters() {
    const band = bandEl.value;
    const sub = subEl.value;
    const st = statusEl.value;
    const ser = seriesEl.value;
    const selfMode = selfEl.value;

    let stmtShown = 0;
    document.querySelectorAll('tr.outline-row').forEach(function (row) {
      const ok =
        (band === 'all' || row.dataset.band === band) &&
        (sub === 'all' || row.dataset.subject === sub) &&
        matchStatus(row.dataset.status, st);
      row.hidden = !ok;
      if (ok) stmtShown++;
    });

    const visibleTopicIds = new Set();
    const cards = Array.from(document.querySelectorAll('article.topic-card'));
    cards.forEach(function (card) {
      const mapped = (card.dataset.series || '').split(',').filter(Boolean);
      let serOk = true;
      if (ser.indexOf('mapped:') === 0) {
        serOk = mapped.indexOf(ser.slice(7)) >= 0;
      } else if (ser.indexOf('gap:') === 0) {
        serOk = mapped.indexOf(ser.slice(4)) < 0 && card.dataset.subjectSlug !== 'arabic' && card.dataset.subject !== 'Arabic';
      }
      const ok =
        (band === 'all' || card.dataset.band === band) &&
        (sub === 'all' || card.dataset.subject === sub) &&
        matchStatus(card.dataset.status, st) &&
        serOk &&
        (selfMode === 'all' || card.dataset.self === selfMode);
      card.hidden = !ok;
      if (ok) visibleTopicIds.add(card.dataset.id);
    });

    cards.forEach(function (card) {
      const note = card.querySelector('.hidden-prereq-note');
      if (card.hidden) { note.hidden = true; return; }
      const hard = (card.dataset.hardPrereqs || '').split(',').filter(Boolean);
      const hiddenHard = hard.filter(function (id) { return !visibleTopicIds.has(id); });
      if (hiddenHard.length === 0) {
        note.hidden = true;
        note.textContent = '';
      } else {
        const labels = hiddenHard.map(function (id) {
          const p = prereqs[id];
          return p ? id + ' (' + p.name + (uiText.commaSep || ', ') + p.subject + (uiText.commaSep || ', ') + (uiText.agesWord || 'ages ') + p.ages + ')' : id;
        });
        note.hidden = false;
        note.textContent = (uiText.hiddenPrefix || 'External prerequisite outside current filter: ') + labels.join(uiText.listSep || '; ');
      }
    });

    summaryEl.textContent = (uiText.summaryPrefix || 'Showing ') + stmtShown + (uiText.summaryMid || ' outline statements and ') + visibleTopicIds.size + (uiText.summarySuffix || ' learning topics.');
  }

  [bandEl, subEl, statusEl, seriesEl, selfEl].forEach(function (el) {
    if (el) el.addEventListener('change', applyFilters);
  });
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
})();
</script>
</body>
</html>
`
}

export function buildEducatorArtifacts(view, crosswalkView = null, { ageBands = [] } = {}) {
  return {
    html: buildGuideHtml(view, crosswalkView, ageBands),
    topicsCsv: buildTopicsCsv(view, crosswalkView, ageBands),
    outlineCsv: buildOutlineCsv(view, ageBands),
    crosswalksCsv: buildCrosswalksCsv(view, crosswalkView, ageBands),
  }
}

export function educatorFileMap(views, cwViews, ageBands, { language = 'en' } = {}) {
  const files = {}
  const prefix = language && language !== 'en' ? `published/${language}` : 'published'
  for (const [stem, view] of Object.entries(views ?? {})) {
    if (!view) continue
    const built = buildEducatorArtifacts(view, cwViews?.[stem] ?? null, { ageBands })
    files[`${prefix}/guides/${stem}.html`] = built.html
    files[`${prefix}/exports/${stem}-topics.csv`] = built.topicsCsv
    files[`${prefix}/exports/${stem}-outline.csv`] = built.outlineCsv
    files[`${prefix}/exports/${stem}-crosswalks.csv`] = built.crosswalksCsv
  }
  return files
}

export function writeEducatorFiles(root, views, cwViews, ageBands, { language = 'en' } = {}) {
  const baseDir = language && language !== 'en' ? join(root, 'published', language) : join(root, 'published')
  mkdirSync(join(baseDir, 'guides'), { recursive: true })
  mkdirSync(join(baseDir, 'exports'), { recursive: true })
  const files = educatorFileMap(views, cwViews, ageBands, { language })
  for (const [rel, content] of Object.entries(files)) {
    writeFileSync(join(root, rel), content, 'utf8')
  }
  return Object.keys(files)
}

export function checkEducatorFiles(root, views, cwViews, ageBands, { language = 'en' } = {}) {
  const fails = []
  const expected = educatorFileMap(views, cwViews, ageBands, { language })
  for (const [rel, text] of Object.entries(expected)) {
    const p = join(root, rel)
    const onDisk = existsSync(p) ? readFileSync(p, 'utf8').replaceAll('\r\n', '\n') : null
    if (onDisk !== text) {
      fails.push({
        rule: 'P-01',
        id: rel,
        message: `${rel} is missing or out of date. Run "npm run publish:build" to regenerate educator artifacts.`,
      })
    }
  }
  return fails
}

async function main(argv = process.argv.slice(2)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const checkOnly = argv.includes('--check')
  const langIdx = argv.indexOf('--lang')
  const langArg = langIdx >= 0 ? argv[langIdx + 1] : null
  if (langIdx >= 0 && (!langArg || langArg.startsWith('-'))) {
    console.error('usage: node scripts/export-educator.mjs [--check] [--lang <code>]')
    process.exit(2)
  }
  const unknown = argv.find((a, i) => a !== '--check' && a !== '--lang' && i !== langIdx + 1)
  if (unknown) {
    console.error('usage: node scripts/export-educator.mjs [--check] [--lang <code>]')
    process.exit(2)
  }
  const pubMod = await import('./publish.mjs')
  const data = pubMod.loadData(root)
  const defLang = data.defaultLanguage ?? 'en'
  const todayDate = new Date().toISOString().slice(0, 10)
  const langsToRun = langArg
    ? [langArg]
    : [
        defLang,
        ...list(data.languages)
          .filter((l) => l.code !== defLang && l.publish === true)
          .map((l) => l.code),
      ]
  if (checkOnly) {
    const fails = []
    for (const lang of langsToRun) {
      const views = pubMod.buildViews(data, { today: todayDate, language: lang })
      const cwViews = pubMod.buildCrosswalkViews(data, views)
      fails.push(...checkEducatorFiles(root, views, cwViews, data.ageBands, { language: lang }))
    }
    for (const f of fails) console.error(`${f.rule}  ${f.id}  ${f.message}`)
    if (fails.length === 0) console.log('export-educator check: all educator files up to date.')
    process.exit(fails.length ? 1 : 0)
  }
  const written = []
  for (const lang of langsToRun) {
    const views = pubMod.buildViews(data, { today: todayDate, language: lang })
    const cwViews = pubMod.buildCrosswalkViews(data, views)
    written.push(...writeEducatorFiles(root, views, cwViews, data.ageBands, { language: lang }))
  }
  console.log(`Wrote ${written.length} educator files (${written.join(', ')}).`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main()
}
