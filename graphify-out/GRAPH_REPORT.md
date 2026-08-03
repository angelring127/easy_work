# Graph Report - easy_work  (2026-08-03)

## Corpus Check
- 367 files · ~238,284 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1756 nodes · 4635 edges · 131 communities (88 shown, 43 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 52 edges (avg confidence: 0.75)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `04fee8ce`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- usePermissions
- anomalies/page.tsx
- createClient
- edit/page.tsx
- isValidLocale
- devDependencies
- auth/middleware.ts
- cross-store.ts
- auto-assign/route.ts
- schedule/page.tsx
- button.tsx
- t
- [id]/users/page.tsx
- AI 에이전트 구현·검증 운영 가이드
- withAuth
- compilerOptions
- user-work-preferences-editor.tsx
- LoginPage
- test-data-factory.ts
- getAdminClient
- dashboard/overview/route.ts
- InvitationPage
- signin-form.tsx
- availability/route.ts
- toast.tsx
- lib/schedule/operating-patterns.ts
- auth-context.tsx
- Automatic Schedule Assignment Engine
- Schedule Management
- auto-schedule-settings/route.ts
- week-grid.tsx
- assignment-ranking-granvile.test.ts
- components.json
- cn
- Graphify Knowledge Graph Pipeline
- i18n-config.ts
- ScheduleExporter
- 스케줄 관리
- role-coverage.ts
- invitation-manager.tsx
- api-helpers.ts
- InviteAcceptPage
- signup/route.ts
- use-toast.ts
- StoreCreatePage
- StoreListPage
- currency.ts
- role-allocation.ts
- Schedule Management
- dependencies
- Workeasy Mobile Schedule Management Screen
- Weekly Schedule Grid
- overview.ts
- Responsive Week Grid Validation
- Schedule Management
- Mobile Schedule Management Interface
- auto-schedule-settings-editor.tsx
- [locale]/login/page.tsx
- test-master - 02/01 (일) Assignment Modal
- work-hours/route.ts
- stores/[id]/route.ts
- invites/route.ts
- break-rules/route.ts
- proxy.ts
- invite-templates.ts
- store-context.tsx
- test.ts
- staff-limits.ts
- test-mobile-week-grid.js
- E2E Testing Implementation Progress
- playwright-test
- EasyNext Logo Asset
- i18n.ts
- Supabase Environment Setup
- send-invite.ts
- Implementation Review Workflow
- clsx
- api/stores/route.ts
- eslint.config.mjs
- exceljs
- framer-motion
- @hookform/resolvers
- lucide-react
- invites/accept/route.ts
- next.config.ts
- next-i18next
- next-themes
- nodemailer
- @radix-ui/react-accordion
- staffing-targets/route.ts
- @radix-ui/react-dialog
- @radix-ui/react-dropdown-menu
- @radix-ui/react-label
- @radix-ui/react-select
- accordion.tsx
- @radix-ui/react-switch
- @radix-ui/react-tabs
- @radix-ui/react-toast
- @radix-ui/react-tooltip
- react-dom
- react-hook-form
- server-only
- @supabase/ssr
- @supabase/supabase-js
- @tanstack/react-query
- @tanstack/react-query-devtools
- ts-pattern
- zod
- zustand
- postcss.config.mjs
- Specs Directory
- autoprefixer
- createPureClient
- start-claude-review.sh
- validate-review-inputs.sh
- react
- review-mode-guard.py
- date-fns
- @radix-ui/react-checkbox
- @radix-ui/react-separator
- @types/nodemailer

## God Nodes (most connected - your core abstractions)
1. `t()` - 170 edges
2. `createClient()` - 146 edges
3. `Locale` - 89 edges
4. `useToast()` - 71 edges
5. `Button` - 52 edges
6. `createPureClient()` - 51 edges
7. `withAuth()` - 43 edges
8. `useAuth()` - 42 edges
9. `cn()` - 42 edges
10. `Card` - 40 edges

## Surprising Connections (you probably didn't know these)
- `useToast()` --references--> `react`  [EXTRACTED]
  src/hooks/use-toast.ts → package.json
- `Graphify-First Codebase Workflow` --references--> `Graphify Knowledge Graph Pipeline`  [EXTRACTED]
  AGENTS.md → .codex/skills/graphify/SKILL.md
- `Automatic Schedule Assignment Engine` --conceptually_related_to--> `Store-Scoped Role-Based Access Control`  [INFERRED]
  docs/auto-schedule-feature-spec.md → CLAUDE.md
- `Operating Pattern Editor Design` --conceptually_related_to--> `Operating Pattern`  [INFERRED]
  DESIGN.md → docs/operating-pattern-feature-spec.md
- `교차 지점 시간 겹침 차단` --conceptually_related_to--> `스케줄 관리`  [INFERRED]
  specs/cross-store-staff-import-and-conflict-handling.plan.md → docs/workeasy-system-overview.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Playwright Planning Generation and Healing Workflow** — _claude_agents_playwright_test_planner_playwright_test_planner, _claude_agents_playwright_test_generator_playwright_test_generator, _claude_agents_playwright_test_healer_playwright_test_healer [INFERRED 0.85]
- **Persistent Graph Ingest Update and Query Lifecycle** — _codex_skills_graphify_references_add_watch_url_ingestion, _codex_skills_graphify_references_update_incremental_graph_update, _codex_skills_graphify_references_query_graph_traversal, _codex_skills_graphify_references_query_feedback_loop [EXTRACTED 1.00]
- **Constraint Score and Fairness Candidate Selection** — docs_auto_schedule_feature_spec_hard_constraints, docs_auto_schedule_feature_spec_preference_scoring, docs_auto_schedule_feature_spec_fairness_tiebreakers, docs_auto_schedule_feature_spec_auto_schedule_engine [EXTRACTED 1.00]
- **운영 패턴 구현 흐름** — docs_operating_pattern_implementation_plan_operating_pattern_system, docs_operating_pattern_implementation_plan_unmet_segments, docs_workeasy_system_overview_schedule_management [INFERRED 0.95]
- **교차 지점 기능** — specs_cross_store_staff_import_and_conflict_handling_plan_staff_import, specs_cross_store_staff_import_and_conflict_handling_plan_overlap_blocking, specs_cross_store_staff_import_and_conflict_handling_plan_export_marker [EXTRACTED 1.00]
- **Schedule Workspace Controls** — playwright_mcp_mobile_final_view_store_selector, playwright_mcp_mobile_final_view_week_navigation, playwright_mcp_mobile_final_view_view_switcher, playwright_mcp_mobile_final_view_week_grid, playwright_mcp_mobile_final_view_export_settings [EXTRACTED 1.00]
- **Weekly Schedule Grid Composition** — playwright_mcp_tablet_schedule_view_week_grid, playwright_mcp_tablet_schedule_view_staffing_counts, playwright_mcp_tablet_schedule_view_master_administrator, playwright_mcp_tablet_schedule_view_empty_day_cells [EXTRACTED 1.00]
- **Schedule Management Controls** — playwright_mcp_tablet_schedule_view_export_action, playwright_mcp_tablet_schedule_view_advanced_settings, playwright_mcp_tablet_schedule_view_week_navigation, playwright_mcp_tablet_schedule_view_view_tabs [EXTRACTED 1.00]

## Communities (131 total, 43 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.06
Nodes (56): handlePatchAnomaly(), PATCH(), updateSchema, GET, handleGetAnomalies(), GET, handleGetAuditLogs(), GET (+48 more)

### Community 1 - "usePermissions"
Cohesion: 0.08
Nodes (44): DEFAULT_ENV_FILES, listAllUsers(), loadEnvironment(), parsePlatformAdminRole(), parseUserRole(), provisionAdmin(), requireEnv(), POST (+36 more)

### Community 2 - "anomalies/page.tsx"
Cohesion: 0.07
Nodes (70): AdminAnomaliesPage(), getSeverityTone(), getStatusTone(), AdminLogsPage(), getSeverityTone(), AdminOverviewPage(), useOverviewUrl(), AdminStoresPage() (+62 more)

### Community 3 - "createClient"
Cohesion: 0.05
Nodes (53): GET(), DELETE(), PATCH(), PatchSchema, CopyWeekSchema, POST(), DELETE(), PATCH() (+45 more)

### Community 4 - "edit/page.tsx"
Cohesion: 0.13
Nodes (19): BreakRulesEditor(), EditStorePage(), getWeekdayName(), HolidaysEditor(), HoursEditor(), minutesToTime(), StoreData, timeToMinutes() (+11 more)

### Community 5 - "isValidLocale"
Cohesion: 0.16
Nodes (17): POST(), resolveLocale(), POST(), resolveLocale(), acceptInvitation(), createAcceptInvitationSchema(), POST(), resolveLocale() (+9 more)

### Community 6 - "devDependencies"
Cohesion: 0.04
Nodes (47): dotenv, eslint, eslint-config-next, @eslint/eslintrc, devDependencies, dotenv, eslint, eslint-config-next (+39 more)

### Community 7 - "auth/middleware.ts"
Cohesion: 0.10
Nodes (32): GET, GET, changePassword(), ChangePasswordRequest, changePasswordSchema, POST(), GET, cancelInvite() (+24 more)

### Community 8 - "cross-store.ts"
Cohesion: 0.11
Nodes (33): DELETE(), PATCH(), UpdateAssignmentSchema, CreateAssignmentSchema, DELETE(), formatMinutesToTime(), GET(), POST() (+25 more)

### Community 9 - "auto-assign/route.ts"
Cohesion: 0.10
Nodes (34): addDays(), AssignmentLike, assignmentPaidMinutes(), Candidate, CandidateEvaluation, ConditionKey, defaultConditionPriorities, getDates() (+26 more)

### Community 10 - "schedule/page.tsx"
Cohesion: 0.11
Nodes (28): BusinessHour, dateLocales, TODO: 배정 상세 보기 또는 편집 다이얼로그 열기, TODO: 출근 불가 상태 변경 API 호출, ScheduleAssignment, UserAvailability, AnalyticsData, AnalyticsUserHours (+20 more)

### Community 11 - "button.tsx"
Cohesion: 0.26
Nodes (13): StoreData, WorkItemRoleManagerExampleProps, StoreJobRole, WorkItemRoleRequirement, Button, ButtonProps, buttonVariants, Card (+5 more)

### Community 12 - "t"
Cohesion: 0.14
Nodes (33): SignupCompletePage(), VerifyEmailPage(), AnalyticsPage(), DashboardPage(), InviteErrorPage(), SetupPasswordPage(), VerifyEmailPage(), ProfilePage() (+25 more)

### Community 13 - "[id]/users/page.tsx"
Cohesion: 0.11
Nodes (26): ProfilePageProps, UserProfile, UserManagementPageProps, UserDetail, ResponsiveHeader(), BusinessHour, dateLocales, ScheduleAssignment (+18 more)

### Community 14 - "AI 에이전트 구현·검증 운영 가이드"
Cohesion: 0.08
Nodes (24): 1. 목적, 2.1 요구사항을 단일 문서로 관리한다, 2.2 검증자는 구현자의 사고 과정을 전달받지 않는다, 2.3 검증자는 첫 단계에서 코드를 수정하지 않는다, 2.4 검증 결과를 무조건 수용하지 않는다, 2. 기본 원칙, 3. 권장 작업 흐름, 4. 검증 결과 형식 (+16 more)

### Community 15 - "withAuth"
Cohesion: 0.13
Nodes (23): GET(), getSecureStoreMembers(), grantRoleSchema, grantUserRole(), POST(), POST(), revokeRoleSchema, revokeUserRole() (+15 more)

### Community 16 - "compilerOptions"
Cohesion: 0.07
Nodes (29): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, **/*.ts (+21 more)

### Community 17 - "user-work-preferences-editor.tsx"
Cohesion: 0.25
Nodes (10): buildWeekdayPayload(), compareStringArrays(), compareWeekdayRows(), normalizeWeekdayRows(), StoreJobRole, UserDetail, UserWorkPreferencesEditor(), UserWorkPreferencesEditorProps (+2 more)

### Community 18 - "LoginPage"
Cohesion: 0.09
Nodes (6): AuthFixtures, loginAs(), test, DashboardPage, LoginPage, SignupPage

### Community 19 - "test-data-factory.ts"
Cohesion: 0.12
Nodes (22): StoreFixtures, test, TestStore, EmailInviteData, GuestInviteData, ImportInviteData, deleteInvitationViaDB(), getInvitationTokenFromDB() (+14 more)

### Community 20 - "getAdminClient"
Cohesion: 0.21
Nodes (18): test, cleanup(), TEST_USERS, seedTestUsers(), TEST_USERS, cleanupTestStores(), deleteStoreViaDB(), addUserToStore() (+10 more)

### Community 21 - "dashboard/overview/route.ts"
Cohesion: 0.10
Nodes (24): AssignmentRow, dateSchema, desiredWeeklyHours(), firstRelation(), GET(), getDates(), includedStatuses, managerRoles (+16 more)

### Community 23 - "signin-form.tsx"
Cohesion: 0.12
Nodes (25): FormControl, FormDescription, FormField(), FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue (+17 more)

### Community 24 - "availability/route.ts"
Cohesion: 0.43
Nodes (6): checkManagerPermission(), CreateAvailabilitySchema, DELETE(), GET(), POST(), NOTE: GET 파라미터는 느슨하게 처리

### Community 25 - "toast.tsx"
Cohesion: 0.12
Nodes (17): geistMono, geistSans, metadata, Providers(), ProvidersProps, queryClient, Toast, ToastAction (+9 more)

### Community 26 - "lib/schedule/operating-patterns.ts"
Cohesion: 0.12
Nodes (19): coverageFixMigrationSql, coverageFixMigrationUrl, initialResetMigrationSql, initialResetMigrationUrl, normalizedResetMigrationSql, operatingSegments, workItems, calculateWorkItemOverflowMinutes() (+11 more)

### Community 27 - "auth-context.tsx"
Cohesion: 0.06
Nodes (37): AdminSignInContent(), AuthContext, AuthProvider(), getLocaleFromPathname(), getLoginRedirectPath(), canReadAdminConsole(), canWriteAdminConsole(), extractPlatformAdminRole() (+29 more)

### Community 28 - "Automatic Schedule Assignment Engine"
Cohesion: 0.12
Nodes (20): Custom URL-Based i18n System, Store-Scoped Role-Based Access Control, Supabase Client Separation Pattern, Workeasy Application Architecture, Operating Pattern Editor Design, Calm Information-Dense Operational UI, Workeasy Design System, Automatic Schedule Assignment Engine (+12 more)

### Community 29 - "Schedule Management"
Cohesion: 0.11
Nodes (19): Active Week View, Advanced Schedule Settings, Authenticated Test Master User, Empty Daily Schedule Cells, English Locale, Schedule Export Action, Horizontally Overflowing Week Grid, Master Administrator Schedule Row (+11 more)

### Community 30 - "auto-schedule-settings/route.ts"
Cohesion: 0.18
Nodes (17): canManageAutoScheduleSettings(), conditionKeys, conditionPrioritySchema, defaultConditionPriorities, GET(), getAuthUserNames(), getErrorMessage(), getSettings() (+9 more)

### Community 31 - "week-grid.tsx"
Cohesion: 0.11
Nodes (24): AssignmentSheet(), AssignmentSheetProps, DateActionSheet(), DateActionSheetProps, BusinessHour, dateLocales, ScheduleAssignment, UserAvailability (+16 more)

### Community 32 - "assignment-ranking-granvile.test.ts"
Cohesion: 0.19
Nodes (14): calculateDesiredDailyHoursFitScore(), calculateDesiredWeeklyHoursScore(), calculateDesiredWeeklyOverflowMinutes(), calculateFutureCoverageClosureRisk(), calculateFutureCoverageGain(), compareOperatingAssignmentChoices(), Candidate, candidates (+6 more)

### Community 33 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 34 - "cn"
Cohesion: 0.13
Nodes (20): DashboardCoverageWarning, DashboardDay, DashboardOverviewData, DashboardShift, DashboardWorkload, formatMinutes(), formatTime(), getCurrentWeek() (+12 more)

### Community 35 - "Graphify Knowledge Graph Pipeline"
Cohesion: 0.13
Nodes (16): Incremental Folder Watcher, URL Corpus Ingestion, Graph Export Backends, Provenance-Aware Semantic Extraction, Cross-Repository Graph Merge, Post-Commit Graph Synchronization, Constrained Graph Vocabulary Expansion, Saved Query Feedback Loop (+8 more)

### Community 36 - "i18n-config.ts"
Cohesion: 0.11
Nodes (23): RoleBadge(), MobileNav(), MobileNavProps, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem (+15 more)

### Community 37 - "ScheduleExporter"
Cohesion: 1.00
Nodes (3): parseTimeToMinutes(), resolveScheduleRows(), ScheduleExporter()

### Community 38 - "스케줄 관리"
Cohesion: 0.17
Nodes (15): 운영 패턴 구현 계획, 요일 기반 운영 패턴 시스템, 미충족 시간 구간 경고, 운영 패턴 구현 Todo, Workeasy 시스템 기능 설명서, 한국어 영어 일본어 다국어 구조, 스케줄 관리, 교차 지점 기능 구현 체크리스트 (+7 more)

### Community 39 - "role-coverage.ts"
Cohesion: 0.20
Nodes (14): AssignmentSchema, POST(), NOTE: フリーズチェックはシンプル化（厳密には勤務開始日時のタイムゾーン変換が必要）, resolveLocale(), WorkItemRoleManager(), calculateRoleCoverage(), formatRoleCoverageMessage(), getUserJobRoles() (+6 more)

### Community 40 - "invitation-manager.tsx"
Cohesion: 0.14
Nodes (18): issueKeys, formatTime(), OperatingPatternJobRole, OperatingPatternSegmentEditor(), parseTime(), Segment, OperatingPatternWeekdaySelector(), weekdayKeys (+10 more)

### Community 41 - "api-helpers.ts"
Cohesion: 0.21
Nodes (5): StoreData, cleanupTestInvitations(), CreateStoreResponse, GetInvitationsResponse, getStoreIdByNameFromDB()

### Community 43 - "signup/route.ts"
Cohesion: 0.33
Nodes (8): createSignUpSchema(), POST(), buildAbsoluteUrl(), getEmailVerificationRedirectUrl(), getSiteBaseUrl(), NormalizedSiteUrl, parseSiteUrl(), resolvePreferredSiteUrl()

### Community 44 - "use-toast.ts"
Cohesion: 0.20
Nodes (13): Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId(), listeners, memoryState (+5 more)

### Community 47 - "currency.ts"
Cohesion: 0.29
Nodes (9): PoliciesEditor(), convertCentsToCurrency(), convertCurrencyToCents(), CURRENCY_INFO, CurrencyInfo, formatCurrency(), getCurrencyInfo(), getCurrencyName() (+1 more)

### Community 48 - "role-allocation.ts"
Cohesion: 0.23
Nodes (11): compareRoleAllocationMetrics(), evaluateRoleAllocationCandidate(), EvaluateRoleAllocationCandidateParams, findMostConstrainedRoleIds(), minimumCandidatesToCoverRoles(), RoleAllocationMetrics, rankCandidates(), reservableRoleIds (+3 more)

### Community 49 - "Schedule Management"
Cohesion: 0.20
Nodes (12): English Localization, Master Administrator Role, Mobile Responsive Layout, Export and Advanced Settings Actions, Schedule Management, Workeasy Mobile Schedule Management Screenshot, Morning and Afternoon Staffing Summary, Store Selector (+4 more)

### Community 50 - "dependencies"
Cohesion: 0.18
Nodes (11): class-variance-authority, es-toolkit, next, dependencies, class-variance-authority, es-toolkit, next, @radix-ui/react-avatar (+3 more)

### Community 51 - "Workeasy Mobile Schedule Management Screen"
Cohesion: 0.22
Nodes (11): Advanced Schedule Settings, Schedule Export Action, Master Administrator Role Badge, Mobile-Responsive Schedule Layout, Workeasy Mobile Schedule Management Screen, Morning and Afternoon Staffing Counts, Store Selector, User Schedule Row (+3 more)

### Community 52 - "Weekly Schedule Grid"
Cohesion: 0.22
Nodes (11): Morning and Afternoon Availability, Horizontally Scrollable Mobile Grid, Export and Advanced Settings Actions, Schedule Management, Mobile Week Grid Scrolled Screenshot, Daily Shift Counts, Store Selector, Master Administrator User Role (+3 more)

### Community 53 - "overview.ts"
Cohesion: 0.19
Nodes (14): buildDashboardWeekOverview(), DashboardCoverageStatus, DashboardCoverageWarning, DashboardMemberInput, DashboardShift, DashboardWeekOverview, DashboardWorkloadSummary, getPaidMinutes() (+6 more)

### Community 54 - "Responsive Week Grid Validation"
Cohesion: 0.22
Nodes (10): Playwright Test Generator Agent, Playwright Test Healer Agent, Playwright Test Planner Agent, Mobile-First Week Grid Compaction, Compact Grid Accessibility Tradeoff, Mobile Week Grid Optimization Summary, Authenticated Screenshot Limitation, Responsive Week Grid Validation (+2 more)

### Community 55 - "Schedule Management"
Cohesion: 0.22
Nodes (10): Export and Advanced Settings Controls, Master Administrator Assignment, Responsive Mobile Layout, Schedule Management, Mobile Schedule Management Screenshot, Morning and Afternoon Staffing Summary, Store Selector, Week and Month View Switcher (+2 more)

### Community 56 - "Mobile Schedule Management Interface"
Cohesion: 0.22
Nodes (10): Horizontally Scrollable Grid on Mobile, Korean Localized Interface, Master Manager Role Badge, Mobile Schedule Management Interface, Mobile Week Grid Horizontal Scroll Screenshot, Store Selector, User Availability Indicators, Weekly and Monthly View Tabs (+2 more)

### Community 57 - "auto-schedule-settings-editor.tsx"
Cohesion: 0.17
Nodes (14): AutoScheduleSettings, AutoScheduleSettingsEditor(), ConditionKey, conditionLabelKeys, ConditionPriority, JobRole, rankConditionPriorities(), rankUserPriorities() (+6 more)

### Community 58 - "[locale]/login/page.tsx"
Cohesion: 0.23
Nodes (7): AuthCallbackPage(), AcceptInvitationPage(), AcceptInvitationPageProps, SetupPasswordPage(), SignInContent(), HomePage(), createClient()

### Community 59 - "test-master - 02/01 (일) Assignment Modal"
Cohesion: 0.25
Nodes (9): test-master - 02/01 (일) Assignment Modal, 02/01 (일), Mobile Assignment Dialog Screenshot, Focused Modal Interaction, 스케줄 관리, test-master, test-store-1770152912827, 근무 항목을 선택하세요 Dropdown (+1 more)

### Community 60 - "work-hours/route.ts"
Cohesion: 0.33
Nodes (8): AssignmentRow, calcPaidMinutes(), GET(), INCLUDED_STATUSES, parseMinutes(), QuerySchema, toDisplayId(), toOneDecimalHours()

### Community 61 - "stores/[id]/route.ts"
Cohesion: 0.31
Nodes (8): DELETE(), deleteStore(), GET(), getStore(), PATCH(), updateStore(), UpdateStoreRequest, updateStoreSchema

### Community 62 - "invites/route.ts"
Cohesion: 0.36
Nodes (7): createCreateInviteSchema(), createInvite(), CreateInviteRequest, GET, getInvites(), POST, resolveLocale()

### Community 63 - "break-rules/route.ts"
Cohesion: 0.47
Nodes (4): GET(), POST(), BreakRuleInput, BreakRuleSchema

### Community 64 - "proxy.ts"
Cohesion: 0.31
Nodes (7): detectLocale(), getLocaleFromCookie(), isValidLocale(), locales, createClient(), config, proxy()

### Community 65 - "invite-templates.ts"
Cohesion: 0.52
Nodes (6): generateInviteEmailHTML(), generateInviteEmailSubject(), generateInviteEmailText(), getRoleName(), getRolePermissions(), InviteEmailData

### Community 66 - "store-context.tsx"
Cohesion: 0.29
Nodes (7): StoreContext, StoreContextType, StoreProviderProps, useAccessibleStores(), useCurrentStore(), StoreFormProps, Store

### Community 67 - "test.ts"
Cohesion: 0.60
Nodes (3): GET(), testServerConnection(), validateEnvironmentVariables()

### Community 68 - "staff-limits.ts"
Cohesion: 0.47
Nodes (4): getPeakConcurrentHeadcount(), StaffLimitCheck, StaffLimitInterval, wouldExceedConcurrentStaffLimit()

### Community 69 - "test-mobile-week-grid.js"
Cohesion: 0.40
Nodes (3): { chromium }, fs, path

### Community 70 - "E2E Testing Implementation Progress"
Cohesion: 0.50
Nodes (4): E2E Testing Implementation Progress, 단계별 E2E 커버리지, E2E Testing with Playwright, Workeasy Playwright Test Suite

### Community 71 - "playwright-test"
Cohesion: 0.50
Nodes (3): npx, playwright-test, run-test-mcp-server

### Community 72 - "EasyNext Logo Asset"
Cohesion: 0.67
Nodes (4): Black Letter N Monogram, EasyNext Logo Asset, Round Cracker Motif, Warm Food-Inspired Branding

### Community 73 - "i18n.ts"
Cohesion: 0.10
Nodes (20): MasterOnly(), WorkHoursAnalyticsPanelProps, RolesEditorProps, StoreJobRole, WorkItemRoleManagerProps, WorkItemsEditorProps, Switch, Textarea (+12 more)

### Community 74 - "Supabase Environment Setup"
Cohesion: 0.67
Nodes (3): Internal Administrator Provisioning, EasyNext Project Bootstrap, Supabase Environment Setup

### Community 76 - "Implementation Review Workflow"
Cohesion: 0.25
Nodes (7): Coordinate with Orca, Enforce ownership, Evaluate findings, Implementation Review Workflow, Prepare a review checkpoint, Report the result, Select the stage

### Community 78 - "api/stores/route.ts"
Cohesion: 0.29
Nodes (6): createStore(), CreateStoreRequest, createStoreSchema, GET, getStores(), POST

### Community 84 - "invites/accept/route.ts"
Cohesion: 0.32
Nodes (7): acceptInvite(), AcceptInviteRequest, acceptInviteSchema, GET, getInviteInfo(), POST, resolveLocale()

### Community 90 - "staffing-targets/route.ts"
Cohesion: 0.47
Nodes (4): GET(), POST(), StaffingTargetInput, StaffingTargetSchema

### Community 95 - "accordion.tsx"
Cohesion: 0.50
Nodes (3): AccordionContent, AccordionItem, AccordionTrigger

### Community 120 - "createPureClient"
Cohesion: 0.15
Nodes (17): POST(), resendInvitation(), resolveLocale(), GET(), POST(), assignTemporaryWork(), POST(), temporaryAssignmentSchema (+9 more)

### Community 123 - "react"
Cohesion: 0.67
Nodes (3): react, react, useFormField()

### Community 124 - "review-mode-guard.py"
Cohesion: 0.60
Nodes (3): git_subcommand(), segment_mutates(), strip_prefixes()

## Knowledge Gaps
- **518 isolated node(s):** `start-claude-review.sh script`, `EASY_WORK_REVIEW_MODE`, `npx`, `run-test-mcp-server`, `$schema` (+513 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useToast()` connect `t` to `anomalies/page.tsx`, `edit/page.tsx`, `schedule/page.tsx`, `button.tsx`, `[id]/users/page.tsx`, `user-work-preferences-editor.tsx`, `signin-form.tsx`, `toast.tsx`, `auth-context.tsx`, `week-grid.tsx`, `ScheduleExporter`, `role-coverage.ts`, `invitation-manager.tsx`, `use-toast.ts`, `currency.ts`, `auto-schedule-settings-editor.tsx`, `[locale]/login/page.tsx`, `i18n.ts`, `react`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `@types/nodemailer`, `devDependencies`, `clsx`, `exceljs`, `framer-motion`, `@hookform/resolvers`, `lucide-react`, `next-i18next`, `next-themes`, `nodemailer`, `@radix-ui/react-accordion`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-label`, `@radix-ui/react-select`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-toast`, `@radix-ui/react-tooltip`, `react-dom`, `react-hook-form`, `server-only`, `@supabase/ssr`, `@supabase/supabase-js`, `@tanstack/react-query`, `@tanstack/react-query-devtools`, `ts-pattern`, `zod`, `zustand`, `autoprefixer`, `react`, `date-fns`, `@radix-ui/react-checkbox`, `@radix-ui/react-separator`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `dependencies`, `t`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **What connects `start-claude-review.sh script`, `EASY_WORK_REVIEW_MODE`, `npx` to the rest of the system?**
  _518 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06298076923076923 - nodes in this community are weakly interconnected._
- **Should `usePermissions` be split into smaller, more focused modules?**
  _Cohesion score 0.07811447811447811 - nodes in this community are weakly interconnected._
- **Should `anomalies/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07305061559507524 - nodes in this community are weakly interconnected._