import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DataSource } from '../../backend/node_modules/typeorm/index.js'
import { AccountOperations } from '../../backend/dist/auth/account-operations.service.js'
import { AuthConfig } from '../../backend/dist/auth/auth.config.js'
import { cookieDigest } from '../../backend/dist/auth/auth-session.repository.js'
import { createDataSourceOptions } from '../../backend/dist/database/database.config.js'
import { validateShowcaseTarget } from '../../backend/dist/database/seed-showcase.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, '../..')

function parseArgs(argv) {
  let envFile = path.join(repoRoot, 'backend', '.env.showcase.local')
  let verifyOnly = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--env-file') {
      const next = argv[++i]
      if (!next) throw new Error('Thiếu đường dẫn sau --env-file.')
      envFile = path.resolve(process.cwd(), next)
    } else if (arg === '--verify-only') {
      verifyOnly = true
    } else {
      throw new Error(`Tham số không được hỗ trợ: ${arg}. Chỉ hỗ trợ --env-file <path> và --verify-only.`)
    }
  }
  return { envFile, verifyOnly }
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Không tìm thấy tệp cấu hình local: ${filePath}`)
  }
  const raw = fs.readFileSync(filePath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const match = trimmed.match(/^([A-Z0-9_]+)=(.*)$/)
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim()
    }
  }
}

function resolvePassword(envKey, roleFallbackKey) {
  const val = process.env[envKey] || (roleFallbackKey ? process.env[roleFallbackKey] : '') || ''
  if (val.length < 15 || val.length > 128) {
    throw new Error(`Thiếu mật khẩu hợp lệ (15–128 ký tự) trong biến môi trường ${envKey}${roleFallbackKey ? ` hoặc ${roleFallbackKey}` : ''}.`)
  }
  return val
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function toExactHours(value) {
  if (value === 0) return '0'
  const [mantissa, expStr = '0'] = String(value).split('e')
  const [whole, frac = ''] = mantissa.split('.')
  let coeff = BigInt(whole + frac)
  let exp = Number(expStr) - frac.length
  if (coeff === 0n) return '0'
  while (coeff % 10n === 0n) {
    coeff /= 10n
    exp += 1
  }
  return `${coeff}e${exp}`
}

async function checkServiceHealth(url, label) {
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
  } catch (err) {
    throw new Error(`${label} tại ${url} chưa sẵn sàng (${err instanceof Error ? err.message : String(err)}).`)
  }
}

class ApiClient {
  constructor(baseUrl, authConfig, db) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.authConfig = authConfig
    this.db = db
    this.cookie = ''
  }

  async req(urlPath, { method = 'GET', body } = {}) {
    const headers = { Origin: this.authConfig.origin }
    if (this.cookie) headers.Cookie = this.cookie
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const part = c.split(';')[0]
      if (part) this.cookie = part
    }
    const text = await res.text()
    let json = null
    try {
      json = text ? JSON.parse(text) : null
    } catch {
      json = text
    }
    return { status: res.status, ok: res.ok, body: json }
  }

  async login(email, password) {
    const res = await this.req('/auth/login', { method: 'POST', body: { email, password } })
    if (!res.ok) throw new Error(`Đăng nhập thất bại (${email}): ${res.status} ${JSON.stringify(res.body)}`)
    const tokenDigest = cookieDigest(this.cookie, this.authConfig.cookieName)
    const accountId = res.body?.accountId
    const sessions = tokenDigest && typeof accountId === 'string'
      ? await this.db.query('SELECT 1 FROM auth_sessions WHERE tokenDigest = ? AND accountId = ?', [tokenDigest, accountId])
      : []
    if (sessions.length !== 1) {
      await this.logout().catch(() => undefined)
      throw new Error('Phiên đăng nhập API không có trong schema showcase đã chọn. Kiểm tra cấu hình Backend trước khi chạy seed.')
    }
    return res.body
  }

  async logout() {
    if (!this.cookie) return
    await this.req('/auth/logout', { method: 'POST' })
    this.cookie = ''
  }
}

async function collectIntegrityReport(db, targetSchema) {
  const [[identity]] = await Promise.all([
    db.query('SELECT DATABASE() AS schemaName, @@port AS port, VERSION() AS version'),
  ])
  if (identity?.schemaName !== targetSchema) {
    throw new Error(`Sai schema kết nối: ${identity?.schemaName}`)
  }

  const roleCounts = await db.query('SELECT role, COUNT(*) AS cnt FROM user_accounts WHERE disabledAt IS NULL GROUP BY role ORDER BY role')
  const [counts] = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM employees) AS employees,
      (SELECT COUNT(*) FROM skills) AS skills,
      (SELECT COUNT(*) FROM employee_skills) AS employeeSkills,
      (SELECT COUNT(*) FROM employee_availability) AS availabilityRecords,
      (SELECT COUNT(*) FROM projects) AS projects,
      (SELECT COUNT(*) FROM sprints) AS sprints,
      (SELECT COUNT(*) FROM sprints s WHERE NOT EXISTS (SELECT 1 FROM tasks t WHERE t.sprintId = s.id)) AS emptySprints,
      (SELECT COUNT(*) FROM tasks) AS tasks,
      (SELECT COUNT(*) FROM tasks WHERE assigneeEmployeeId IS NOT NULL) AS assignedTasks,
      (SELECT COUNT(DISTINCT assigneeEmployeeId) FROM tasks WHERE assigneeEmployeeId IS NOT NULL) AS assignedDevEmployees,
      (SELECT COUNT(*) FROM tasks WHERE dueDate IS NULL) AS missingDeadlineTasks,
      (SELECT COUNT(*) FROM tasks WHERE status <> 'DONE' AND dueDate < DATE(CONVERT_TZ(UTC_TIMESTAMP(), '+00:00', '+07:00'))) AS overdueOpenTasks,
      (SELECT COUNT(*) FROM risk_assessments) AS riskAssessments,
      (SELECT COUNT(*) FROM pm_decisions) AS pmDecisions,
      (SELECT COUNT(*) FROM project_allocations) AS allocations
  `)
  const taskStatuses = await db.query('SELECT status, COUNT(*) AS cnt FROM tasks GROUP BY status ORDER BY status')
  const riskStatuses = await db.query('SELECT status, COUNT(*) AS cnt FROM risk_assessments GROUP BY status ORDER BY status')
  const decisionBreakdown = await db.query(`
    SELECT d.decision,
      CASE WHEN a.id IS NOT NULL THEN 'APPLIED' ELSE 'NOT_APPLIED' END AS applyState,
      COUNT(*) AS cnt
    FROM pm_decisions d
    LEFT JOIN project_allocations a ON a.decisionId = d.id
    GROUP BY d.decision, applyState
    ORDER BY d.decision, applyState
  `)
  const projectOwners = await db.query(`
    SELECT u.email, COUNT(p.id) AS projectCount
    FROM user_accounts u
    LEFT JOIN projects p ON p.pmAccountId = u.id
    WHERE u.role = 'PM'
    GROUP BY u.id, u.email
    ORDER BY projectCount DESC, u.email
  `)
  const overAllocated = await db.query(`
    SELECT ea.employeeId, e.displayName, ea.weekStart, ea.declaredHoursExact,
      COALESCE(SUM(CAST(SUBSTRING_INDEX(pa.hoursExact, 'e', 1) AS DECIMAL(20,6)) * POW(10, CAST(SUBSTRING_INDEX(pa.hoursExact, 'e', -1) AS SIGNED))), 0) AS allocatedSum,
      CAST(SUBSTRING_INDEX(ea.declaredHoursExact, 'e', 1) AS DECIMAL(20,6)) * POW(10, CAST(SUBSTRING_INDEX(ea.declaredHoursExact, 'e', -1) AS SIGNED)) AS declaredNum
    FROM employee_availability ea
    JOIN employees e ON e.id = ea.employeeId
    LEFT JOIN project_allocations pa ON pa.employeeId = ea.employeeId AND pa.weekStart = ea.weekStart
    GROUP BY ea.employeeId, e.displayName, ea.weekStart, ea.declaredHoursExact
    HAVING allocatedSum > declaredNum + 0.0001
  `)
  const unbackedAllocations = await db.query(`
    SELECT pa.id, pa.employeeId, pa.weekStart
    FROM project_allocations pa
    LEFT JOIN employee_availability ea ON ea.employeeId = pa.employeeId AND ea.weekStart = pa.weekStart
    WHERE ea.employeeId IS NULL
  `)

  return {
    database: identity,
    roles: Object.fromEntries(roleCounts.map(r => [r.role, Number(r.cnt)])),
    totals: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v)])),
    taskStatuses: Object.fromEntries(taskStatuses.map(r => [r.status, Number(r.cnt)])),
    riskStatuses: Object.fromEntries(riskStatuses.map(r => [r.status, Number(r.cnt)])),
    decisionBreakdown: decisionBreakdown.map(r => ({
      decision: r.decision,
      applyState: r.applyState,
      count: Number(r.cnt),
    })),
    projectOwners: projectOwners.map(r => ({ email: r.email, projectCount: Number(r.projectCount) })),
    integrity: {
      overAllocatedRows: overAllocated.length,
      unbackedAllocations: unbackedAllocations.length,
      overAllocatedSample: overAllocated.slice(0, 5),
    },
  }
}

async function main() {
  const { envFile, verifyOnly } = parseArgs(process.argv.slice(2))
  loadEnvFile(envFile)

  const targetSchema = process.env.DB_DATABASE ?? ''
  const targetHost = process.env.DB_HOST ?? ''
  validateShowcaseTarget(targetSchema, targetHost, targetSchema)

  const fixturePath = path.join(__dirname, 'enterprise-fixture.json')
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'))

  const backendBase = `http://127.0.0.1:${process.env.PORT ?? '3000'}`
  const aiBase = (process.env.AI_SERVICE_URL ?? process.env.RISK_SERVICE_URL ?? 'http://127.0.0.1:8001').replace(/\/$/, '')

  await checkServiceHealth(`${backendBase}/health`, 'NestJS Backend')
  await checkServiceHealth(`${aiBase}/health`, 'FastAPI AI Service')

  const db = await new DataSource(createDataSourceOptions()).initialize()
  try {
    const appliedMigrations = await db.query('SELECT name FROM migrations')
    const expectedMigrations = db.migrations.map(m => m.name ?? m.constructor.name)
    if (
      appliedMigrations.length !== expectedMigrations.length ||
      expectedMigrations.some(name => !appliedMigrations.some(r => r.name === name))
    ) {
      throw new Error('Schema chưa chạy đủ migration hiện hành. Dừng an toàn.')
    }

    if (verifyOnly) {
      const report = await collectIntegrityReport(db, targetSchema)
      console.log(JSON.stringify({ mode: 'verify-only', report }, null, 2))
      return
    }

    const beforeReport = await collectIntegrityReport(db, targetSchema)
    console.log('Pre-seed snapshot:', JSON.stringify(beforeReport.totals))
    const authConfig = new AuthConfig()

    const stats = {
      skillsCreated: 0,
      employeesCreated: 0,
      employeeSkillsLinked: 0,
      availabilityUpdated: 0,
      accountsIssued: 0,
      projectsCreated: 0,
      sprintsCreated: 0,
      tasksCreated: 0,
      riskRunsExecuted: 0,
      optimizationsRun: 0,
      recommendationsRun: 0,
      decisionsRecorded: 0,
      allocationsApplied: 0,
      tasksAssigned: 0,
      devStatusesUpdated: 0,
    }

    // ── Step 1: HR Setup via Real HTTP API (1 login) ──
    const hrClient = new ApiClient(backendBase, authConfig, db)
    const hrPass = resolvePassword('SHOWCASE_HR_PASSWORD')
    await hrClient.login('hr@showcase.rms-ai.invalid', hrPass)

    const summaryRes = await hrClient.req('/employees/availability/summary')
    if (!summaryRes.ok || !Array.isArray(summaryRes.body?.weeks) || summaryRes.body.weeks.length !== 4) {
      throw new Error(`Không đọc được 4 tuần kế hoạch HR: ${summaryRes.status}`)
    }
    const planningWeeks = summaryRes.body.weeks.map(w => w.weekStart)
    const todayIso = planningWeeks[0]

    // 1a. Skills (idempotent by exact name)
    let skillsRes = await hrClient.req('/skills')
    if (!skillsRes.ok) throw new Error(`GET /skills thất bại: ${skillsRes.status}`)
    const skillByName = new Map(skillsRes.body.map(s => [s.name, s.id]))
    for (const skillName of fixture.skills) {
      if (skillByName.has(skillName)) continue
      const created = await hrClient.req('/skills', { method: 'POST', body: { name: skillName } })
      if (!created.ok) throw new Error(`POST /skills (${skillName}) lỗi: ${created.status}`)
      skillByName.set(created.body.name, created.body.id)
      stats.skillsCreated += 1
    }

    // 1b. Employees (idempotent by exact displayName)
    let empsRes = await hrClient.req('/employees')
    if (!empsRes.ok) throw new Error(`GET /employees thất bại: ${empsRes.status}`)
    const empByName = new Map(empsRes.body.map(e => [e.displayName, e]))
    for (const empSpec of fixture.employees) {
      if (empByName.has(empSpec.displayName)) continue
      const created = await hrClient.req('/employees', {
        method: 'POST',
        body: { displayName: empSpec.displayName },
      })
      if (!created.ok) throw new Error(`POST /employees (${empSpec.displayName}) lỗi: ${created.status}`)
      empByName.set(created.body.displayName, created.body)
      stats.employeesCreated += 1
    }

    // 1c. Employee Skills (idempotent)
    for (const empSpec of fixture.employees) {
      const emp = empByName.get(empSpec.displayName)
      const currentSkillsRes = await hrClient.req(`/employees/${emp.id}/skills`)
      if (!currentSkillsRes.ok) throw new Error(`GET /employees/${emp.id}/skills lỗi`)
      const currentSet = new Set(currentSkillsRes.body.map(s => s.id))
      for (const skName of empSpec.skills) {
        const skId = skillByName.get(skName)
        if (!skId) throw new Error(`Không tìm thấy skill "${skName}" trong DB.`)
        if (currentSet.has(skId)) continue
        const linked = await hrClient.req(`/employees/${emp.id}/skills`, {
          method: 'POST',
          body: { skillId: skId },
        })
        if (!linked.ok) throw new Error(`POST skill cho ${empSpec.displayName} lỗi: ${linked.status}`)
        currentSet.add(skId)
        stats.employeeSkillsLinked += 1
      }
    }

    // 1d. 4-week HR Availability (idempotent & never violates existing allocations)
    for (let wi = 0; wi < planningWeeks.length; wi += 1) {
      const wk = planningWeeks[wi]
      const availRes = await hrClient.req(`/employees/availability?weekStart=${wk}`)
      if (!availRes.ok) throw new Error(`GET /employees/availability?weekStart=${wk} lỗi`)
      for (const empSpec of fixture.employees) {
        const target = empSpec.weeks[wi]
        if (target === null || target === undefined) continue
        const row = availRes.body.employees.find(e => e.displayName === empSpec.displayName)
        if (!row) continue
        const currentDeclared = row.capacity?.declaredHoursExact ?? null
        const allocatedNum = Number(row.capacity?.allocatedHoursExact ?? '0')
        if (currentDeclared !== null) {
          const curNum = Number(currentDeclared)
          if (target === 0 && curNum === 0) continue
          if (curNum >= target) continue
        }
        const safeTarget = Math.max(target, Number.isFinite(allocatedNum) ? allocatedNum : 0)
        const patch = await hrClient.req(`/employees/${row.id}/availability`, {
          method: 'PATCH',
          body: {
            weekStart: wk,
            declaredHoursExact: toExactHours(safeTarget),
            expectedDeclaredHoursExact: currentDeclared,
            expectedRevision: row.revision ?? null,
          },
        })
        if (!patch.ok) {
          throw new Error(`PATCH availability ${empSpec.displayName} ${wk} lỗi: ${patch.status} ${JSON.stringify(patch.body)}`)
        }
        stats.availabilityUpdated += 1
      }
    }
    await hrClient.logout()

    // ── Step 2: Issue Missing User Accounts via Official AccountOperations ──
    const accountOps = new AccountOperations(db)
    const existingAccounts = await db.query('SELECT id, email, role, employeeId FROM user_accounts')
    const accountByEmail = new Map(existingAccounts.map(a => [a.email.toLowerCase(), a]))

    for (const pmSpec of fixture.accounts.pm) {
      const email = pmSpec.email.toLowerCase()
      if (!accountByEmail.has(email)) {
        const pass = resolvePassword(pmSpec.passwordEnv, 'SHOWCASE_PM_PASSWORD')
        const id = await accountOps.issue({ email, role: 'PM', employeeId: null, password: pass })
        accountByEmail.set(email, { id, email, role: 'PM', employeeId: null })
        stats.accountsIssued += 1
      }
    }
    for (const hrSpec of fixture.accounts.hr) {
      const email = hrSpec.email.toLowerCase()
      if (!accountByEmail.has(email)) {
        const pass = resolvePassword(hrSpec.passwordEnv, 'SHOWCASE_HR_PASSWORD')
        const id = await accountOps.issue({ email, role: 'HR', employeeId: null, password: pass })
        accountByEmail.set(email, { id, email, role: 'HR', employeeId: null })
        stats.accountsIssued += 1
      }
    }
    for (const empSpec of fixture.employees) {
      if (!empSpec.devEmail) continue
      const email = empSpec.devEmail.toLowerCase()
      if (!accountByEmail.has(email)) {
        const emp = empByName.get(empSpec.displayName)
        const pass = resolvePassword(empSpec.passwordEnv ?? 'SHOWCASE_ENTERPRISE_PASSWORD', 'SHOWCASE_DEV_PASSWORD')
        const id = await accountOps.issue({ email, role: 'DEV', employeeId: emp.id, password: pass })
        accountByEmail.set(email, { id, email, role: 'DEV', employeeId: emp.id })
        stats.accountsIssued += 1
      }
    }

    // Track per-PM project maps and per-project sprint/task registries
    const projectsByOwner = new Map()
    const projectMapGlobal = new Map()
    const sprintsByProjectName = new Map()

    // Helper: create/reconcile task while assigning while TODO before DONE if needed
    async function ensureSprint(client, projectId, sprintName, existingSprints) {
      const found = existingSprints.find(s => s.name === sprintName)
      if (found) return found
      const created = await client.req(`/projects/${projectId}/sprints`, {
        method: 'POST',
        body: { name: sprintName },
      })
      if (!created.ok) throw new Error(`POST sprint "${sprintName}" lỗi: ${created.status}`)
      existingSprints.push(created.body)
      stats.sprintsCreated += 1
      return created.body
    }

    async function ensureTask(client, sprintId, taskSpec, existingTasks) {
      const found = existingTasks.find(t => t.title === taskSpec.title)
      if (found) return found
      const created = await client.req(`/sprints/${sprintId}/tasks`, {
        method: 'POST',
        body: {
          title: taskSpec.title,
          dueDate: taskSpec.dueOffset === null ? null : addDays(todayIso, taskSpec.dueOffset),
          estimatedHours: taskSpec.hours,
        },
      })
      if (!created.ok) {
        throw new Error(`POST task "${taskSpec.title}" lỗi: ${created.status} ${JSON.stringify(created.body)}`)
      }
      stats.tasksCreated += 1
      let task = created.body
      if (taskSpec.status && taskSpec.status !== 'TODO') {
        const patched = await client.req(`/sprints/${sprintId}/tasks/${task.id}`, {
          method: 'PATCH',
          body: { status: taskSpec.status, expectedRevision: task.workflowRevision },
        })
        if (patched.ok) task = patched.body
      }
      existingTasks.push(task)
      return task
    }

    // Group allocation batches by owner -> project
    const batchesByOwnerProject = new Map()
    for (const batch of fixture.allocationBatches) {
      const key = `${batch.owner.toLowerCase()}::${batch.project}`
      if (!batchesByOwnerProject.has(key)) batchesByOwnerProject.set(key, [])
      batchesByOwnerProject.get(key).push(batch)
    }

    // ── Step 3: Per-PM Projects, Progressive Risk Assessments, Optimizations, Decisions & Assignments ──
    for (const pmSpec of fixture.accounts.pm) {
      const pmEmail = pmSpec.email.toLowerCase()
      const pmClient = new ApiClient(backendBase, authConfig, db)
      const pmPass = resolvePassword(pmSpec.passwordEnv, 'SHOWCASE_PM_PASSWORD')
      await pmClient.login(pmEmail, pmPass)

      const projsRes = await pmClient.req('/projects')
      if (!projsRes.ok) throw new Error(`GET /projects lỗi cho ${pmEmail}`)
      const ownedByName = new Map(projsRes.body.map(p => [p.name, p]))
      projectsByOwner.set(pmEmail, ownedByName)

      const ownedSpecs = fixture.projects.filter(p => p.ownerEmail.toLowerCase() === pmEmail)

      for (const pSpec of ownedSpecs) {
        let project = ownedByName.get(pSpec.name)
        if (!project) {
          const createdProj = await pmClient.req('/projects', { method: 'POST', body: { name: pSpec.name } })
          if (!createdProj.ok) throw new Error(`POST /projects "${pSpec.name}" lỗi: ${createdProj.status}`)
          project = createdProj.body
          ownedByName.set(project.name, project)
          stats.projectsCreated += 1
        }
        projectMapGlobal.set(project.name, project)

        // Check existing risk count first
        const riskListRes = await pmClient.req(`/projects/${project.id}/risk-assessments?limit=100`)
        let currentRiskCount = riskListRes.ok ? (riskListRes.body?.items?.length ?? 0) : 0

        const sprintsRes = await pmClient.req(`/projects/${project.id}/sprints`)
        const existingSprints = sprintsRes.ok ? [...sprintsRes.body] : []

        // Build Sprints progressively, interspersing Risk Assessments on newly created Sprints for varied trend curves!
        const allProjectTasks = []
        for (let si = 0; si < pSpec.sprints.length; si += 1) {
          const spSpec = pSpec.sprints[si]
          const wasMissing = !existingSprints.some(s => s.name === spSpec.name)
          const sprint = await ensureSprint(pmClient, project.id, spSpec.name, existingSprints)
          const spTasksRes = await pmClient.req(`/sprints/${sprint.id}/tasks`)
          const existingTasks = spTasksRes.ok ? [...spTasksRes.body] : []
          for (const tSpec of spSpec.tasks) {
            await ensureTask(pmClient, sprint.id, tSpec, existingTasks)
          }
          for (const t of existingTasks) allProjectTasks.push({ ...t, sprintId: sprint.id })

          if (wasMissing && pSpec.targetRiskRuns > 0 && currentRiskCount < pSpec.targetRiskRuns && spSpec.tasks.length > 0) {
            const rr = await pmClient.req(`/projects/${project.id}/risk-assessments`, { method: 'POST' })
            if (rr.ok) {
              currentRiskCount += 1
              stats.riskRunsExecuted += 1
            }
          }
        }
        sprintsByProjectName.set(project.name, existingSprints)

        // Run Allocations (Optimization + Recommendation -> What-if -> Decision -> Apply) BEFORE task assignment so W0 eligibility exists!
        const decRes = await pmClient.req(`/projects/${project.id}/decisions?limit=100`)
        const existingDecs = decRes.ok && Array.isArray(decRes.body?.items) ? decRes.body.items : []
        const hasDecision = (wk, skId, empId, decision) =>
          existingDecs.some(
            d =>
              d.snapshot?.weekStart === wk &&
              d.snapshot?.skillId === skId &&
              d.snapshot?.employeeId === empId &&
              d.decision === decision,
          )
        const hasWeekDecisionCount = wk => existingDecs.filter(d => d.snapshot?.weekStart === wk).length

        async function executeWhatIfDecisionApply({ skillId, employeeId, weekStart, requiredHours, supportHours, supportHoursExact, recommendationContext, decisionChoice, doApply }) {
          if (hasDecision(weekStart, skillId, employeeId, decisionChoice)) return null
          const sim = await pmClient.req(`/projects/${project.id}/simulations`, {
            method: 'POST',
            body: {
              runId: crypto.randomUUID(),
              scenario: {
                employeeId,
                skillId,
                weekStart,
                requiredHours,
                supportHours,
                supportHoursExact,
                recommendationContext,
              },
            },
          })
          if (!sim.ok || !sim.body?.decisionEvidence) return null
          const dec = await pmClient.req(`/projects/${project.id}/decisions`, {
            method: 'POST',
            body: { ...sim.body.decisionEvidence, decision: decisionChoice },
          })
          if (!dec.ok) return null
          existingDecs.push(dec.body)
          stats.decisionsRecorded += 1
          if (decisionChoice === 'ACCEPT' && doApply) {
            const app = await pmClient.req(`/projects/${project.id}/decisions/${dec.body.id}/apply`, {
              method: 'POST',
            })
            if (app.ok) stats.allocationsApplied += 1
          }
          return dec.body
        }

        const batches = batchesByOwnerProject.get(`${pmEmail}::${project.name}`) ?? []
        for (const batch of batches) {
          const wk = planningWeeks[batch.weekOffset]
          if (!wk) continue

          if (batch.optDemands && hasWeekDecisionCount(wk) === 0) {
            const demands = batch.optDemands
              .map(([skName, h]) => ({ skillId: skillByName.get(skName), requestedHoursExact: toExactHours(h) }))
              .filter(d => d.skillId)
            if (demands.length > 0) {
              const opt = await pmClient.req(`/projects/${project.id}/resource-optimizations`, {
                method: 'POST',
                body: { weekStart: wk, demands },
              })
              if (opt.ok && Array.isArray(opt.body?.skills)) {
                stats.optimizationsRun += 1
                for (const skPlan of opt.body.skills) {
                  for (const sug of skPlan.suggestions ?? []) {
                    if (sug.whatIfContext?.status !== 'available') continue
                    await executeWhatIfDecisionApply({
                      skillId: skPlan.skillId,
                      employeeId: sug.employeeId,
                      weekStart: wk,
                      requiredHours: sug.whatIfContext.requiredHours,
                      supportHours: sug.whatIfContext.supportHours,
                      supportHoursExact: sug.supportHoursExact,
                      recommendationContext: sug.whatIfContext.recommendationContext,
                      decisionChoice: batch.decisionOnly ?? 'ACCEPT',
                      doApply: !!batch.apply,
                    })
                  }
                }
              }
            }
          }

          for (const recEntry of batch.recs ?? []) {
            const [skName, empName, reqHours] = recEntry
            const skId = skillByName.get(skName)
            const emp = empByName.get(empName)
            if (!skId || !emp) continue
            const targetDecision = batch.decisionOnly ?? 'ACCEPT'
            if (hasDecision(wk, skId, emp.id, targetDecision)) continue

            const rec = await pmClient.req(`/projects/${project.id}/resource-recommendations`, {
              method: 'POST',
              body: { skillId: skId, weekStart: wk, requiredHours: reqHours },
            })
            if (!rec.ok) continue
            stats.recommendationsRun += 1
            const cand = rec.body?.candidates?.find(c => c.employeeId === emp.id)
            if (!cand || !cand.recommendationContext || !cand.availableHours || cand.availableHours <= 0) continue
            const supH = Math.min(reqHours, cand.availableHours)
            if (supH <= 0) continue
            await executeWhatIfDecisionApply({
              skillId: skId,
              employeeId: emp.id,
              weekStart: wk,
              requiredHours: reqHours,
              supportHours: supH,
              supportHoursExact: toExactHours(supH),
              recommendationContext: cand.recommendationContext,
              decisionChoice: targetDecision,
              doApply: !!batch.apply,
            })
          }
        }

        // Assign tasks across eligible W0 DEVs idempotently based on project total open tasks!
        const latestSprintsRes = await pmClient.req(`/projects/${project.id}/sprints`)
        const projectSprints = latestSprintsRes.ok ? latestSprintsRes.body : existingSprints
        const projectUnassignedOpenTasks = []
        let totalNonDoneTasks = 0
        let alreadyAssignedNonDone = 0
        for (const sp of projectSprints) {
          const tsRes = await pmClient.req(`/sprints/${sp.id}/tasks`)
          if (!tsRes.ok) continue
          for (const t of tsRes.body) {
            if (t.status !== 'DONE') {
              totalNonDoneTasks += 1
              if (t.assignee) alreadyAssignedNonDone += 1
              else projectUnassignedOpenTasks.push({ ...t, sprintId: sp.id })
            }
          }
        }
        const desiredAssignedTotal = Math.ceil(totalNonDoneTasks * 0.75)
        const needAssign = Math.min(
          projectUnassignedOpenTasks.length,
          Math.max(0, desiredAssignedTotal - alreadyAssignedNonDone),
        )
        if (needAssign > 0) {
          const sampleTask = projectUnassignedOpenTasks[0]
          const candRes = await pmClient.req(`/sprints/${sampleTask.sprintId}/tasks/${sampleTask.id}/assignment-candidates?limit=100&offset=0`)
          const eligibleDevs = candRes.ok ? (candRes.body?.items ?? []) : []
          const eligibilityWeekStart = candRes.body?.weekStart ?? todayIso
          if (eligibleDevs.length > 0) {
            let devCursor = 0
            for (let ti = 0; ti < needAssign; ti += 1) {
              const t = projectUnassignedOpenTasks[ti]
              const chosen = eligibleDevs[devCursor % eligibleDevs.length]
              devCursor += 1
              const assigned = await pmClient.req(`/sprints/${t.sprintId}/tasks/${t.id}/assignment`, {
                method: 'PUT',
                body: {
                  assigneeEmployeeId: chosen.employeeId,
                  expectedRevision: t.workflowRevision,
                  eligibilityWeekStart,
                },
              })
              if (assigned.ok) stats.tasksAssigned += 1
            }
          }
        }

        // Progressive Risk Runs up to targetRiskRuns with genuine minor workflow evolution between intermediate runs
        // (except AI Document Processing where targetRiskRuns === 0, and Nền tảng tra cứu đơn hàng which needs genuine needs_reassessment at end)
        if (pSpec.targetRiskRuns > 0 && currentRiskCount < pSpec.targetRiskRuns) {
          const freshSprints = await pmClient.req(`/projects/${project.id}/sprints`)
          const mutableTasks = []
          for (const sp of freshSprints.body ?? []) {
            const tr = await pmClient.req(`/sprints/${sp.id}/tasks`)
            if (tr.ok) for (const t of tr.body) if (t.status !== 'DONE' && !t.assignee) mutableTasks.push({ ...t, sprintId: sp.id })
          }
          let toggleIdx = 0
          while (currentRiskCount < pSpec.targetRiskRuns) {
            const rr = await pmClient.req(`/projects/${project.id}/risk-assessments`, { method: 'POST' })
            if (!rr.ok) break
            currentRiskCount += 1
            stats.riskRunsExecuted += 1
            if (currentRiskCount < pSpec.targetRiskRuns && mutableTasks.length > 0) {
              const pivot = mutableTasks[toggleIdx % mutableTasks.length]
              toggleIdx += 1
              const nextStatus = pivot.status === 'TODO' ? 'IN_PROGRESS' : 'TODO'
              const pRes = await pmClient.req(`/sprints/${pivot.sprintId}/tasks/${pivot.id}`, {
                method: 'PATCH',
                body: { status: nextStatus, expectedRevision: pivot.workflowRevision },
              })
              if (pRes.ok) {
                pivot.status = pRes.body.status
                pivot.workflowRevision = pRes.body.workflowRevision
              }
            }
          }
        }

        // Preserve/trigger genuine needs_reassessment on designated project (Nền tảng tra cứu đơn hàng) AFTER latest Risk run
        if (pSpec.riskProfile === 'needs_reassessment') {
          const ovCheck = await pmClient.req('/portfolio/overview?limit=50')
          const ovItem = ovCheck.body?.items?.find(i => i.projectId === project.id)
          if (ovItem && ovItem.freshness?.status !== 'needs_reassessment') {
            const spList = await pmClient.req(`/projects/${project.id}/sprints`)
            for (const sp of spList.body ?? []) {
              const tList = await pmClient.req(`/sprints/${sp.id}/tasks`)
              const target = tList.body?.find(t => t.status === 'TODO' || t.status === 'IN_PROGRESS')
              if (target) {
                const flipped = target.status === 'TODO' ? 'IN_PROGRESS' : 'TODO'
                await pmClient.req(`/sprints/${sp.id}/tasks/${target.id}`, {
                  method: 'PATCH',
                  body: { status: flipped, expectedRevision: target.workflowRevision },
                })
                break
              }
            }
          }
        }
      }

      await pmClient.logout()
    }

    // ── Step 4: Sample DEV Status Updates via Real DEV Endpoint (5 logins max) ──
    for (const devStep of fixture.devStatusUpdates) {
      const devClient = new ApiClient(backendBase, authConfig, db)
      const devPass = resolvePassword(
        devStep.devEmail === 'dev@showcase.rms-ai.invalid' ? 'SHOWCASE_DEV_PASSWORD' : 'SHOWCASE_ENTERPRISE_PASSWORD',
        'SHOWCASE_DEV_PASSWORD',
      )
      await devClient.login(devStep.devEmail, devPass)
      const myTasks = await devClient.req('/auth/me/tasks?limit=50&offset=0')
      const counts = myTasks.body?.counts
      if (myTasks.ok && Array.isArray(myTasks.body?.items) && !(counts?.done > 0 && counts?.inProgress > 0)) {
        const candidate = myTasks.body.items.find(
          t => t.projectName === devStep.project && (t.status === 'TODO' || t.status === 'IN_PROGRESS'),
        ) ?? myTasks.body.items.find(t => t.status === 'TODO' || t.status === 'IN_PROGRESS')
        if (candidate) {
          const nextStatus = candidate.status === 'TODO' ? 'IN_PROGRESS' : 'DONE'
          const up = await devClient.req(`/auth/me/tasks/${candidate.id}/status`, {
            method: 'PATCH',
            body: { status: nextStatus, expectedRevision: candidate.workflowRevision },
          })
          if (up.ok) stats.devStatusesUpdated += 1
        }
      }
      await devClient.logout()
    }

    // ── Step 5: Post-Seed Integrity Verification ──
    const afterReport = await collectIntegrityReport(db, targetSchema)
    if (afterReport.integrity.overAllocatedRows > 0 || afterReport.integrity.unbackedAllocations > 0) {
      throw new Error(`Phát hiện sai lệch quỹ giờ sau khi seed: ${JSON.stringify(afterReport.integrity)}`)
    }

    console.log(JSON.stringify({ mode: 'seed-enterprise', stats, afterReport }, null, 2))
  } finally {
    await db.destroy()
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    console.error('Enterprise showcase seed thất bại:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
