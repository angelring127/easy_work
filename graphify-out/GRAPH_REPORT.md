# Graph Report - easy_work  (2026-08-03)

## Corpus Check
- 368 files · ~258,863 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1767 nodes · 4646 edges · 144 communities (100 shown, 44 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 52 edges (avg confidence: 0.75)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `01ffb51c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- use-permissions.ts
- anomalies/page.tsx
- createClient
- types/auth.ts
- isValidLocale
- devDependencies
- auth/middleware.ts
- cross-store.ts
- auto-assign/route.ts
- Locale
- i18n-config.ts
- t
- button.tsx
- AI 에이전트 구현·검증 운영 가이드
- withAuth
- compilerOptions
- job-roles.ts
- LoginPage
- test-data-factory.ts
- getAdminClient
- dashboard/overview/route.ts
- InvitationPage
- signin-form.tsx
- availability/route.ts
- providers.tsx
- lib/schedule/operating-patterns.ts
- types.ts
- Automatic Schedule Assignment Engine
- Schedule Management
- auto-schedule-settings/route.ts
- normalizeRangeQuery
- assignment-ranking-granvile.test.ts
- components.json
- operations-dashboard.tsx
- Graphify Knowledge Graph Pipeline
- store-switcher.tsx
- platform-admin.ts
- 스케줄 관리
- role-coverage.ts
- week-grid.tsx
- api-helpers.ts
- InviteAcceptPage
- resend/route.ts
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
- admin/export/route.ts
- test-master - 02/01 (일) Assignment Modal
- work-hours/route.ts
- stores/[id]/route.ts
- invites/route.ts
- break-rules/route.ts
- proxy.ts
- invite-templates.ts
- permission-guard.tsx
- toast.tsx
- createPureClient
- test-mobile-week-grid.js
- E2E Testing Implementation Progress
- playwright-test
- EasyNext Logo Asset
- [id]/users/page.tsx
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
- provision-admin.ts
- anomalies/[id]/route.ts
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
- i18n.ts
- store-holidays/route.ts
- start-claude-review.sh
- validate-review-inputs.sh
- react
- review-mode-guard.py
- date-fns
- @radix-ui/react-checkbox
- @radix-ui/react-separator
- @types/nodemailer
- sheet.tsx
- es-toolkit
- auth-context.tsx
- SessionManager
- Schedule coverage visual clarification
- store-context.tsx
- staffing-targets/route.ts
- store-business-hours/route.ts
- test.ts
- staff-limits.ts
- UserProfile
- temporary-assign/route.ts
- @radix-ui/react-dialog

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

## Communities (144 total, 44 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.15
Nodes (20): AdminAuditLogItem, AdminOverviewData, AdminQueryOptions, AdminStoreItem, AnomalyDraft, detectAnomalies(), FAIL_STATUSES, getDefaultDateRange() (+12 more)

### Community 1 - "use-permissions.ts"
Cohesion: 0.29
Nodes (14): UserRoleManager(), canChangeUserRole(), checkAllPermissions(), checkAnyPermission(), checkUserPermission(), getMinimumRoleForPermission(), getRoleDisplayName(), getRoleLevel() (+6 more)

### Community 2 - "anomalies/page.tsx"
Cohesion: 0.07
Nodes (68): AdminAnomaliesPage(), getSeverityTone(), getStatusTone(), AdminLogsPage(), getSeverityTone(), AdminOverviewPage(), useOverviewUrl(), AdminStoresPage() (+60 more)

### Community 3 - "createClient"
Cohesion: 0.08
Nodes (32): GET(), DELETE(), PATCH(), PatchSchema, GET(), POST(), CopyWeekSchema, POST() (+24 more)

### Community 4 - "types/auth.ts"
Cohesion: 0.17
Nodes (13): POST, promoteToMaster(), POST, updateUserRole(), RoleBadgeProps, MobileNav(), MobileNavProps, ResponsiveHeaderProps (+5 more)

### Community 5 - "isValidLocale"
Cohesion: 0.14
Nodes (18): POST(), resolveLocale(), POST(), resolveLocale(), acceptInvitation(), createAcceptInvitationSchema(), POST(), resolveLocale() (+10 more)

### Community 6 - "devDependencies"
Cohesion: 0.04
Nodes (47): dotenv, eslint, eslint-config-next, @eslint/eslintrc, devDependencies, dotenv, eslint, eslint-config-next (+39 more)

### Community 7 - "auth/middleware.ts"
Cohesion: 0.12
Nodes (28): changePassword(), ChangePasswordRequest, changePasswordSchema, POST(), GET, cancelInvite(), DELETE(), GET() (+20 more)

### Community 8 - "cross-store.ts"
Cohesion: 0.09
Nodes (39): DELETE(), PATCH(), UpdateAssignmentSchema, CreateAssignmentSchema, DELETE(), formatMinutesToTime(), GET(), POST() (+31 more)

### Community 9 - "auto-assign/route.ts"
Cohesion: 0.10
Nodes (34): addDays(), AssignmentLike, assignmentPaidMinutes(), Candidate, CandidateEvaluation, ConditionKey, defaultConditionPriorities, getDates() (+26 more)

### Community 10 - "Locale"
Cohesion: 0.08
Nodes (44): BusinessHour, dateLocales, TODO: 배정 상세 보기 또는 편집 다이얼로그 열기, TODO: 출근 불가 상태 변경 API 호출, ScheduleAssignment, UserAvailability, AnalyticsData, AnalyticsUserHours (+36 more)

### Community 11 - "i18n-config.ts"
Cohesion: 0.14
Nodes (23): SignupCompletePage(), VerifyEmailPage(), SignUpPage(), UserRoleTable(), WorkItemRoleManagerExampleProps, Card, CardContent, CardDescription (+15 more)

### Community 12 - "t"
Cohesion: 0.10
Nodes (52): AdminSignInContent(), AnalyticsPage(), DashboardPage(), InviteErrorPage(), SetupPasswordPage(), SetupPasswordPage(), VerifyEmailPage(), SignInContent() (+44 more)

### Community 13 - "button.tsx"
Cohesion: 0.11
Nodes (28): issueKeys, formatTime(), OperatingPatternJobRole, OperatingPatternSegmentEditor(), parseTime(), Segment, OperatingPatternWeekdaySelector(), weekdayKeys (+20 more)

### Community 14 - "AI 에이전트 구현·검증 운영 가이드"
Cohesion: 0.08
Nodes (24): 1. 목적, 2.1 요구사항을 단일 문서로 관리한다, 2.2 검증자는 구현자의 사고 과정을 전달받지 않는다, 2.3 검증자는 첫 단계에서 코드를 수정하지 않는다, 2.4 검증 결과를 무조건 수용하지 않는다, 2. 기본 원칙, 3. 권장 작업 흐름, 4. 검증 결과 형식 (+16 more)

### Community 15 - "withAuth"
Cohesion: 0.12
Nodes (25): GET(), getSecureStoreMembers(), grantRoleSchema, grantUserRole(), POST(), POST(), revokeRoleSchema, revokeUserRole() (+17 more)

### Community 16 - "compilerOptions"
Cohesion: 0.07
Nodes (29): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, **/*.ts (+21 more)

### Community 17 - "job-roles.ts"
Cohesion: 0.16
Nodes (14): DELETE(), PATCH(), GET(), POST(), DELETE(), GET(), POST(), StoreJobRoleInput (+6 more)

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
Cohesion: 0.16
Nodes (20): FormControl, FormDescription, FormField(), FormFieldContext, FormFieldContextValue, FormItem, FormItemContext, FormItemContextValue (+12 more)

### Community 24 - "availability/route.ts"
Cohesion: 0.43
Nodes (6): checkManagerPermission(), CreateAvailabilitySchema, DELETE(), GET(), POST(), NOTE: GET 파라미터는 느슨하게 처리

### Community 25 - "providers.tsx"
Cohesion: 0.22
Nodes (7): geistMono, geistSans, metadata, Providers(), ProvidersProps, queryClient, StoreProvider()

### Community 26 - "lib/schedule/operating-patterns.ts"
Cohesion: 0.12
Nodes (19): coverageFixMigrationSql, coverageFixMigrationUrl, initialResetMigrationSql, initialResetMigrationUrl, normalizedResetMigrationSql, operatingSegments, workItems, calculateWorkItemOverflowMinutes() (+11 more)

### Community 27 - "types.ts"
Cohesion: 0.10
Nodes (20): BusinessHours, ChatPolicy, ContactInfo, CreateInvitationRequest, DaySchedule, Enums, Functions, Invitation (+12 more)

### Community 28 - "Automatic Schedule Assignment Engine"
Cohesion: 0.12
Nodes (20): Custom URL-Based i18n System, Store-Scoped Role-Based Access Control, Supabase Client Separation Pattern, Workeasy Application Architecture, Operating Pattern Editor Design, Calm Information-Dense Operational UI, Workeasy Design System, Automatic Schedule Assignment Engine (+12 more)

### Community 29 - "Schedule Management"
Cohesion: 0.11
Nodes (19): Active Week View, Advanced Schedule Settings, Authenticated Test Master User, Empty Daily Schedule Cells, English Locale, Schedule Export Action, Horizontally Overflowing Week Grid, Master Administrator Schedule Row (+11 more)

### Community 30 - "auto-schedule-settings/route.ts"
Cohesion: 0.18
Nodes (17): canManageAutoScheduleSettings(), conditionKeys, conditionPrioritySchema, defaultConditionPriorities, GET(), getAuthUserNames(), getErrorMessage(), getSettings() (+9 more)

### Community 31 - "normalizeRangeQuery"
Cohesion: 0.17
Nodes (14): GET, handleGetAnomalies(), GET, handleGetAuditLogs(), GET, handleGetOverview(), GET, handleGetStores() (+6 more)

### Community 32 - "assignment-ranking-granvile.test.ts"
Cohesion: 0.19
Nodes (14): calculateDesiredDailyHoursFitScore(), calculateDesiredWeeklyHoursScore(), calculateDesiredWeeklyOverflowMinutes(), calculateFutureCoverageClosureRisk(), calculateFutureCoverageGain(), compareOperatingAssignmentChoices(), Candidate, candidates (+6 more)

### Community 33 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 34 - "operations-dashboard.tsx"
Cohesion: 0.16
Nodes (16): DashboardCoverageWarning, DashboardDay, DashboardOverviewData, DashboardShift, DashboardWorkload, formatMinutes(), formatTime(), getCurrentWeek() (+8 more)

### Community 35 - "Graphify Knowledge Graph Pipeline"
Cohesion: 0.13
Nodes (16): Incremental Folder Watcher, URL Corpus Ingestion, Graph Export Backends, Provenance-Aware Semantic Extraction, Cross-Repository Graph Merge, Post-Commit Graph Synchronization, Constrained Graph Vocabulary Expansion, Saved Query Feedback Loop (+8 more)

### Community 36 - "store-switcher.tsx"
Cohesion: 0.21
Nodes (10): DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut(), DropdownMenuSubContent (+2 more)

### Community 37 - "platform-admin.ts"
Cohesion: 0.47
Nodes (5): requirePlatformAdminWrite(), canReadAdminConsole(), canWriteAdminConsole(), PLATFORM_ADMIN_READ_ROLES, PLATFORM_ADMIN_WRITE_ROLES

### Community 38 - "스케줄 관리"
Cohesion: 0.17
Nodes (15): 운영 패턴 구현 계획, 요일 기반 운영 패턴 시스템, 미충족 시간 구간 경고, 운영 패턴 구현 Todo, Workeasy 시스템 기능 설명서, 한국어 영어 일본어 다국어 구조, 스케줄 관리, 교차 지점 기능 구현 체크리스트 (+7 more)

### Community 39 - "role-coverage.ts"
Cohesion: 0.22
Nodes (13): AssignmentSchema, POST(), NOTE: フリーズチェックはシンプル化（厳密には勤務開始日時のタイムゾーン変換が必要）, resolveLocale(), calculateRoleCoverage(), formatRoleCoverageMessage(), getUserJobRoles(), getWorkItemRoleRequirements() (+5 more)

### Community 40 - "week-grid.tsx"
Cohesion: 0.11
Nodes (22): BusinessHour, dateLocales, ScheduleAssignment, UserAvailability, WeekGridProps, StoreJobRole, WorkItemRoleRequirement, Alert (+14 more)

### Community 41 - "api-helpers.ts"
Cohesion: 0.21
Nodes (5): StoreData, cleanupTestInvitations(), CreateStoreResponse, GetInvitationsResponse, getStoreIdByNameFromDB()

### Community 43 - "resend/route.ts"
Cohesion: 0.25
Nodes (11): createSignUpSchema(), POST(), POST(), resendInvitation(), resolveLocale(), buildAbsoluteUrl(), getEmailVerificationRedirectUrl(), getSiteBaseUrl() (+3 more)

### Community 44 - "use-toast.ts"
Cohesion: 0.20
Nodes (13): Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId(), listeners, memoryState (+5 more)

### Community 47 - "currency.ts"
Cohesion: 0.23
Nodes (11): PoliciesEditor(), timeToMinutes(), convertCentsToCurrency(), convertCurrencyToCents(), CURRENCY_INFO, CurrencyInfo, CurrencyUnit, formatCurrency() (+3 more)

### Community 48 - "role-allocation.ts"
Cohesion: 0.23
Nodes (11): compareRoleAllocationMetrics(), evaluateRoleAllocationCandidate(), EvaluateRoleAllocationCandidateParams, findMostConstrainedRoleIds(), minimumCandidatesToCoverRoles(), RoleAllocationMetrics, rankCandidates(), reservableRoleIds (+3 more)

### Community 49 - "Schedule Management"
Cohesion: 0.20
Nodes (12): English Localization, Master Administrator Role, Mobile Responsive Layout, Export and Advanced Settings Actions, Schedule Management, Workeasy Mobile Schedule Management Screenshot, Morning and Afternoon Staffing Summary, Store Selector (+4 more)

### Community 50 - "dependencies"
Cohesion: 0.18
Nodes (11): autoprefixer, class-variance-authority, next, dependencies, autoprefixer, class-variance-authority, next, @radix-ui/react-avatar (+3 more)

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

### Community 58 - "admin/export/route.ts"
Cohesion: 0.23
Nodes (9): GET, handleExport(), SUPPORTED_RESOURCES, getAdminExportData(), logPlatformAudit(), buildCsv(), DateRange, normalizeDateRange() (+1 more)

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
Cohesion: 0.36
Nodes (6): detectLocale(), getLocaleFromCookie(), isValidLocale(), createClient(), config, proxy()

### Community 65 - "invite-templates.ts"
Cohesion: 0.52
Nodes (6): generateInviteEmailHTML(), generateInviteEmailSubject(), generateInviteEmailText(), getRoleName(), getRolePermissions(), InviteEmailData

### Community 66 - "permission-guard.tsx"
Cohesion: 0.18
Nodes (9): AuthenticatedOnly(), MasterOnly(), PermissionGuard(), PermissionGuardProps, UnauthenticatedOnly(), CurrentUserRoleBadge(), useConditionalRender(), useRole() (+1 more)

### Community 67 - "toast.tsx"
Cohesion: 0.24
Nodes (10): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+2 more)

### Community 68 - "createPureClient"
Cohesion: 0.22
Nodes (13): GET, handleGetUsers(), ASSIGNMENT_DONE_STATUSES, buildTrendRows(), fetchAllAuthUsers(), getAdminOverview(), getAdminUsers(), isActiveWithinDays() (+5 more)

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

### Community 73 - "[id]/users/page.tsx"
Cohesion: 0.11
Nodes (28): ProfilePageProps, UserProfile, UserManagementPageProps, UserDetail, RoleBadge(), ResponsiveHeader(), BusinessHour, dateLocales (+20 more)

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

### Community 90 - "provision-admin.ts"
Cohesion: 0.46
Nodes (7): DEFAULT_ENV_FILES, listAllUsers(), loadEnvironment(), parsePlatformAdminRole(), parseUserRole(), provisionAdmin(), requireEnv()

### Community 91 - "anomalies/[id]/route.ts"
Cohesion: 0.48
Nodes (6): handlePatchAnomaly(), PATCH(), updateSchema, parseAdminStatus(), updateAnomalyStatus(), withPlatformAdminWriteAuth()

### Community 95 - "accordion.tsx"
Cohesion: 0.50
Nodes (3): AccordionContent, AccordionItem, AccordionTrigger

### Community 119 - "i18n.ts"
Cohesion: 0.14
Nodes (11): AuthCallbackPage(), AcceptInvitationPage(), AcceptInvitationPageProps, DEFAULT_LOCALE, LOCALE_NAMES, localeNames, locales, SUPPORTED_LOCALES (+3 more)

### Community 120 - "store-holidays/route.ts"
Cohesion: 0.38
Nodes (5): DELETE(), GET(), POST(), HolidayInput, HolidaySchema

### Community 123 - "react"
Cohesion: 0.67
Nodes (3): react, react, useFormField()

### Community 124 - "review-mode-guard.py"
Cohesion: 0.43
Nodes (4): consume_wrapper_options(), git_subcommand(), segment_mutates(), strip_prefixes()

### Community 131 - "sheet.tsx"
Cohesion: 0.17
Nodes (13): AssignmentSheet(), DateActionSheet(), DateActionSheetProps, WeekGrid(), SheetContent, SheetContentProps, SheetDescription, SheetFooter() (+5 more)

### Community 133 - "auth-context.tsx"
Cohesion: 0.33
Nodes (9): AuthContext, AuthProvider(), getLocaleFromPathname(), getLoginRedirectPath(), clearLocalSupabaseSession(), INVALID_REFRESH_TOKEN_MESSAGES, isInvalidRefreshTokenError(), SessionState (+1 more)

### Community 135 - "Schedule coverage visual clarification"
Cohesion: 0.22
Nodes (8): Completion criteria, Edge cases, Exclusions, Purpose, Schedule coverage visual clarification, Scope, Test method, User scenarios

### Community 136 - "store-context.tsx"
Cohesion: 0.29
Nodes (7): StoreContext, StoreContextType, StoreProviderProps, useAccessibleStores(), useCurrentStore(), StoreFormProps, Store

### Community 137 - "staffing-targets/route.ts"
Cohesion: 0.47
Nodes (4): GET(), POST(), StaffingTargetInput, StaffingTargetSchema

### Community 138 - "store-business-hours/route.ts"
Cohesion: 0.47
Nodes (4): GET(), PUT(), BusinessHourInput, BusinessHourSchema

### Community 139 - "test.ts"
Cohesion: 0.60
Nodes (3): GET(), testServerConnection(), validateEnvironmentVariables()

### Community 140 - "staff-limits.ts"
Cohesion: 0.47
Nodes (4): getPeakConcurrentHeadcount(), StaffLimitCheck, StaffLimitInterval, wouldExceedConcurrentStaffLimit()

### Community 141 - "UserProfile"
Cohesion: 0.40
Nodes (5): UserRoleManagerProps, UserRoleTableProps, AuthContextType, AuthCheckResult, UserProfile

### Community 142 - "temporary-assign/route.ts"
Cohesion: 0.67
Nodes (3): assignTemporaryWork(), POST(), temporaryAssignmentSchema

## Knowledge Gaps
- **525 isolated node(s):** `start-claude-review.sh script`, `EASY_WORK_REVIEW_MODE`, `npx`, `run-test-mcp-server`, `$schema` (+520 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **44 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createClient()` connect `createClient` to `isValidLocale`, `auth/middleware.ts`, `cross-store.ts`, `auto-assign/route.ts`, `staffing-targets/route.ts`, `store-business-hours/route.ts`, `test.ts`, `temporary-assign/route.ts`, `withAuth`, `job-roles.ts`, `dashboard/overview/route.ts`, `availability/route.ts`, `auto-schedule-settings/route.ts`, `role-coverage.ts`, `resend/route.ts`, `work-hours/route.ts`, `stores/[id]/route.ts`, `invites/route.ts`, `break-rules/route.ts`, `api/stores/route.ts`, `invites/accept/route.ts`, `store-holidays/route.ts`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Why does `useToast()` connect `t` to `use-permissions.ts`, `sheet.tsx`, `toast.tsx`, `week-grid.tsx`, `[id]/users/page.tsx`, `Locale`, `i18n-config.ts`, `use-toast.ts`, `button.tsx`, `currency.ts`, `signin-form.tsx`, `i18n.ts`, `auto-schedule-settings-editor.tsx`, `react`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `dependencies`, `t`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **What connects `start-claude-review.sh script`, `EASY_WORK_REVIEW_MODE`, `npx` to the rest of the system?**
  _525 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `anomalies/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07375844842785777 - nodes in this community are weakly interconnected._
- **Should `createClient` be split into smaller, more focused modules?**
  _Cohesion score 0.07890070921985816 - nodes in this community are weakly interconnected._
- **Should `isValidLocale` be split into smaller, more focused modules?**
  _Cohesion score 0.14130434782608695 - nodes in this community are weakly interconnected._