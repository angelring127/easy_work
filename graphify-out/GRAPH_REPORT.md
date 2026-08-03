# Graph Report - .  (2026-08-01)

## Corpus Check
- 367 files · ~235,105 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1709 nodes · 4592 edges · 119 communities (77 shown, 42 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 52 edges (avg confidence: 0.75)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin Anomaly APIs
- Admin Provisioning Scripts
- Admin Console UI
- Auth Callback and Break Rules
- Store Settings Editor
- Authentication Route Handlers
- Project Dependencies
- Dashboard and Profile Pages
- Schedule Assignment APIs
- Auto Assignment Engine
- Schedule Management Page
- Authentication Entry Pages
- Authentication Flow UI
- User Detail Week Grid
- Account Profile APIs
- Store Role Access APIs
- TypeScript Build Types
- Operating Pattern Week Grid
- Dashboard Page Objects
- Store Invitation Fixtures
- E2E Database Utilities
- Dashboard Overview API
- Invitation Page Objects
- React Form Components
- Invitation Availability APIs
- App Root Layout
- Demo Reset Contracts
- Shared Domain Types
- Architecture and Design Principles
- Tablet Schedule Interface
- Store Job Role APIs
- Auto Schedule Settings API
- Assignment Ranking Logic
- UI Component Configuration
- Operations Dashboard UI
- Graphify Workflow Tooling
- Dropdown Menu Components
- Dashboard Overview Logic
- Operating Pattern Documentation
- Schedule Validation Logic
- Auto Schedule Settings UI
- Store Creation E2E
- Invitation Acceptance E2E
- Signup and Resend APIs
- Toast State Management
- Store Creation Page Object
- Store List Page Object
- Policy and Currency Utilities
- Role Allocation Logic
- English Mobile Schedule
- Core UI Dependencies
- Mobile Schedule Overview
- Scrolled Mobile Week Grid
- Schedule Export UI
- Playwright Mobile Grid QA
- Final Mobile Schedule View
- Horizontal Mobile Week Grid
- Auth Session Provider
- Session Lifecycle Manager
- Mobile Assignment Dialog
- Work Hours API
- Store Detail APIs
- Invitation Service API
- Locale Middleware
- Store Holiday APIs
- Invitation Email Templates
- Staffing Target APIs
- Supabase Connection Diagnostics
- Staff Limit Validation
- Mobile Grid Test Script
- E2E Documentation
- Playwright MCP Configuration
- EasyNext Brand Asset
- Accordion Components
- Supabase Bootstrap Docs
- Invite Email Sender
- Autoprefixer Dependency
- clsx Dependency
- ES Toolkit Dependency
- ESLint Configuration
- ExcelJS Dependency
- Framer Motion Dependency
- Hook Form Resolvers
- Lucide Icons Dependency
- Next.js Dependency
- Next.js Configuration
- Next i18next Dependency
- Next Themes Dependency
- Nodemailer Dependency
- Radix Accordion Dependency
- Radix Avatar Dependency
- Radix Dialog Dependency
- Radix Dropdown Dependency
- Radix Label Dependency
- Radix Select Dependency
- Radix Slot Dependency
- Radix Switch Dependency
- Radix Tabs Dependency
- Radix Toast Dependency
- Radix Tooltip Dependency
- React DOM Dependency
- React Hook Form
- Server Only Dependency
- Supabase SSR Dependency
- Supabase JS Client
- React Query Dependency
- React Query Devtools
- TS Pattern Dependency
- Zod Validation Dependency
- Zustand State Dependency
- PostCSS Configuration
- Product Specifications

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

## Communities (119 total, 42 thin omitted)

### Community 0 - "Admin Anomaly APIs"
Cohesion: 0.05
Nodes (68): handlePatchAnomaly(), PATCH(), updateSchema, GET, handleGetAnomalies(), GET, handleGetAuditLogs(), GET (+60 more)

### Community 1 - "Admin Provisioning Scripts"
Cohesion: 0.05
Nodes (57): DEFAULT_ENV_FILES, listAllUsers(), loadEnvironment(), parsePlatformAdminRole(), parseUserRole(), provisionAdmin(), requireEnv(), POST (+49 more)

### Community 2 - "Admin Console UI"
Cohesion: 0.08
Nodes (61): AdminAnomaliesPage(), getSeverityTone(), getStatusTone(), AdminLogsPage(), getSeverityTone(), AdminOverviewPage(), useOverviewUrl(), AdminStoresPage() (+53 more)

### Community 3 - "Auth Callback and Break Rules"
Cohesion: 0.06
Nodes (44): GET(), DELETE(), PATCH(), PatchSchema, GET(), POST(), CopyWeekSchema, POST() (+36 more)

### Community 4 - "Store Settings Editor"
Cohesion: 0.08
Nodes (45): getWeekdayName(), HoursEditor(), minutesToTime(), StoreData, issueKeys, formatTime(), OperatingPatternJobRole, OperatingPatternSegmentEditor() (+37 more)

### Community 5 - "Authentication Route Handlers"
Cohesion: 0.07
Nodes (40): POST(), resolveLocale(), POST(), resolveLocale(), acceptInvitation(), createAcceptInvitationSchema(), POST(), resolveLocale() (+32 more)

### Community 6 - "Project Dependencies"
Cohesion: 0.04
Nodes (47): dotenv, eslint, eslint-config-next, @eslint/eslintrc, devDependencies, dotenv, eslint, eslint-config-next (+39 more)

### Community 7 - "Dashboard and Profile Pages"
Cohesion: 0.14
Nodes (30): AnalyticsPage(), DashboardPage(), ProfilePage(), ProfilePageProps, UserProfile, SchedulePage(), CreateStorePage(), EditStorePage() (+22 more)

### Community 8 - "Schedule Assignment APIs"
Cohesion: 0.11
Nodes (33): DELETE(), PATCH(), UpdateAssignmentSchema, CreateAssignmentSchema, DELETE(), formatMinutesToTime(), GET(), POST() (+25 more)

### Community 9 - "Auto Assignment Engine"
Cohesion: 0.10
Nodes (34): addDays(), AssignmentLike, assignmentPaidMinutes(), Candidate, CandidateEvaluation, ConditionKey, defaultConditionPriorities, getDates() (+26 more)

### Community 10 - "Schedule Management Page"
Cohesion: 0.11
Nodes (30): BusinessHour, dateLocales, TODO: 배정 상세 보기 또는 편집 다이얼로그 열기, TODO: 출근 불가 상태 변경 API 호출, ScheduleAssignment, UserAvailability, UserManagementPageProps, AnalyticsData (+22 more)

### Community 11 - "Authentication Entry Pages"
Cohesion: 0.18
Nodes (16): WorkItemRoleManagerExampleProps, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Invite (+8 more)

### Community 12 - "Authentication Flow UI"
Cohesion: 0.12
Nodes (30): AdminSignInContent(), AuthCallbackPage(), SignupCompletePage(), VerifyEmailPage(), AcceptInvitationPage(), AcceptInvitationPageProps, InviteErrorPage(), SetupPasswordPage() (+22 more)

### Community 13 - "User Detail Week Grid"
Cohesion: 0.10
Nodes (24): UserDetail, RoleBadge(), BusinessHour, dateLocales, ScheduleAssignment, UserAvailability, WeekGrid(), BusinessHour (+16 more)

### Community 14 - "Account Profile APIs"
Cohesion: 0.12
Nodes (26): changePassword(), ChangePasswordRequest, changePasswordSchema, POST(), GET, cancelInvite(), DELETE(), GET() (+18 more)

### Community 15 - "Store Role Access APIs"
Cohesion: 0.13
Nodes (23): GET(), getSecureStoreMembers(), grantRoleSchema, grantUserRole(), POST(), POST(), revokeRoleSchema, revokeUserRole() (+15 more)

### Community 16 - "TypeScript Build Types"
Cohesion: 0.07
Nodes (29): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, **/*.ts (+21 more)

### Community 17 - "Operating Pattern Week Grid"
Cohesion: 0.10
Nodes (25): OperatingPatternWeekdaySelector(), weekdayKeys, weekdays, BusinessHour, dateLocales, ScheduleAssignment, UserAvailability, WeekGrid() (+17 more)

### Community 18 - "Dashboard Page Objects"
Cohesion: 0.09
Nodes (4): loginAs(), DashboardPage, LoginPage, SignupPage

### Community 19 - "Store Invitation Fixtures"
Cohesion: 0.12
Nodes (21): StoreFixtures, test, TestStore, EmailInviteData, GuestInviteData, ImportInviteData, deleteInvitationViaDB(), getInvitationTokenFromDB() (+13 more)

### Community 20 - "E2E Database Utilities"
Cohesion: 0.20
Nodes (19): test, cleanup(), TEST_USERS, seedTestUsers(), TEST_USERS, cleanupTestStores(), deleteStoreViaDB(), addUserToStore() (+11 more)

### Community 21 - "Dashboard Overview API"
Cohesion: 0.10
Nodes (24): AssignmentRow, dateSchema, desiredWeeklyHours(), firstRelation(), GET(), getDates(), includedStatuses, managerRoles (+16 more)

### Community 23 - "React Form Components"
Cohesion: 0.14
Nodes (21): react, react, FormControl, FormDescription, FormField(), FormFieldContext, FormFieldContextValue, FormItem (+13 more)

### Community 24 - "Invitation Availability APIs"
Cohesion: 0.13
Nodes (20): GET(), POST(), checkManagerPermission(), CreateAvailabilitySchema, DELETE(), GET(), POST(), NOTE: GET 파라미터는 느슨하게 처리 (+12 more)

### Community 25 - "App Root Layout"
Cohesion: 0.12
Nodes (17): geistMono, geistSans, metadata, Providers(), ProvidersProps, queryClient, Toast, ToastAction (+9 more)

### Community 26 - "Demo Reset Contracts"
Cohesion: 0.12
Nodes (19): coverageFixMigrationSql, coverageFixMigrationUrl, initialResetMigrationSql, initialResetMigrationUrl, normalizedResetMigrationSql, operatingSegments, workItems, calculateWorkItemOverflowMinutes() (+11 more)

### Community 27 - "Shared Domain Types"
Cohesion: 0.10
Nodes (20): BusinessHours, ChatPolicy, ContactInfo, CreateInvitationRequest, DaySchedule, Enums, Functions, Invitation (+12 more)

### Community 28 - "Architecture and Design Principles"
Cohesion: 0.12
Nodes (20): Custom URL-Based i18n System, Store-Scoped Role-Based Access Control, Supabase Client Separation Pattern, Workeasy Application Architecture, Operating Pattern Editor Design, Calm Information-Dense Operational UI, Workeasy Design System, Automatic Schedule Assignment Engine (+12 more)

### Community 29 - "Tablet Schedule Interface"
Cohesion: 0.11
Nodes (19): Active Week View, Advanced Schedule Settings, Authenticated Test Master User, Empty Daily Schedule Cells, English Locale, Schedule Export Action, Horizontally Overflowing Week Grid, Master Administrator Schedule Row (+11 more)

### Community 30 - "Store Job Role APIs"
Cohesion: 0.15
Nodes (14): DELETE(), PATCH(), GET(), POST(), DELETE(), GET(), POST(), StoreJobRoleInput (+6 more)

### Community 31 - "Auto Schedule Settings API"
Cohesion: 0.18
Nodes (17): canManageAutoScheduleSettings(), conditionKeys, conditionPrioritySchema, defaultConditionPriorities, GET(), getAuthUserNames(), getErrorMessage(), getSettings() (+9 more)

### Community 32 - "Assignment Ranking Logic"
Cohesion: 0.19
Nodes (14): calculateDesiredDailyHoursFitScore(), calculateDesiredWeeklyHoursScore(), calculateDesiredWeeklyOverflowMinutes(), calculateFutureCoverageClosureRisk(), calculateFutureCoverageGain(), compareOperatingAssignmentChoices(), Candidate, candidates (+6 more)

### Community 33 - "UI Component Configuration"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, rsc, $schema (+8 more)

### Community 34 - "Operations Dashboard UI"
Cohesion: 0.16
Nodes (16): DashboardCoverageWarning, DashboardDay, DashboardOverviewData, DashboardShift, DashboardWorkload, formatMinutes(), formatTime(), getCurrentWeek() (+8 more)

### Community 35 - "Graphify Workflow Tooling"
Cohesion: 0.13
Nodes (16): Incremental Folder Watcher, URL Corpus Ingestion, Graph Export Backends, Provenance-Aware Semantic Extraction, Cross-Repository Graph Merge, Post-Commit Graph Synchronization, Constrained Graph Vocabulary Expansion, Saved Query Feedback Loop (+8 more)

### Community 36 - "Dropdown Menu Components"
Cohesion: 0.15
Nodes (14): DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuShortcut(), DropdownMenuSubContent (+6 more)

### Community 37 - "Dashboard Overview Logic"
Cohesion: 0.19
Nodes (14): buildDashboardWeekOverview(), DashboardCoverageStatus, DashboardCoverageWarning, DashboardMemberInput, DashboardShift, DashboardWeekOverview, DashboardWorkloadSummary, getPaidMinutes() (+6 more)

### Community 38 - "Operating Pattern Documentation"
Cohesion: 0.17
Nodes (15): 운영 패턴 구현 계획, 요일 기반 운영 패턴 시스템, 미충족 시간 구간 경고, 운영 패턴 구현 Todo, Workeasy 시스템 기능 설명서, 한국어 영어 일본어 다국어 구조, 스케줄 관리, 교차 지점 기능 구현 체크리스트 (+7 more)

### Community 39 - "Schedule Validation Logic"
Cohesion: 0.22
Nodes (13): AssignmentSchema, POST(), NOTE: フリーズチェックはシンプル化（厳密には勤務開始日時のタイムゾーン変換が必要）, resolveLocale(), calculateRoleCoverage(), formatRoleCoverageMessage(), getUserJobRoles(), getWorkItemRoleRequirements() (+5 more)

### Community 40 - "Auto Schedule Settings UI"
Cohesion: 0.17
Nodes (14): AutoScheduleSettings, AutoScheduleSettingsEditor(), ConditionKey, conditionLabelKeys, ConditionPriority, JobRole, rankConditionPriorities(), rankUserPriorities() (+6 more)

### Community 41 - "Store Creation E2E"
Cohesion: 0.19
Nodes (7): AuthFixtures, test, StoreData, cleanupTestInvitations(), CreateStoreResponse, GetInvitationsResponse, getStoreIdByNameFromDB()

### Community 43 - "Signup and Resend APIs"
Cohesion: 0.25
Nodes (11): createSignUpSchema(), POST(), POST(), resendInvitation(), resolveLocale(), buildAbsoluteUrl(), getEmailVerificationRedirectUrl(), getSiteBaseUrl() (+3 more)

### Community 44 - "Toast State Management"
Cohesion: 0.20
Nodes (13): Action, ActionType, actionTypes, addToRemoveQueue(), dispatch(), genId(), listeners, memoryState (+5 more)

### Community 47 - "Policy and Currency Utilities"
Cohesion: 0.23
Nodes (11): PoliciesEditor(), timeToMinutes(), convertCentsToCurrency(), convertCurrencyToCents(), CURRENCY_INFO, CurrencyInfo, CurrencyUnit, formatCurrency() (+3 more)

### Community 48 - "Role Allocation Logic"
Cohesion: 0.23
Nodes (11): compareRoleAllocationMetrics(), evaluateRoleAllocationCandidate(), EvaluateRoleAllocationCandidateParams, findMostConstrainedRoleIds(), minimumCandidatesToCoverRoles(), RoleAllocationMetrics, rankCandidates(), reservableRoleIds (+3 more)

### Community 49 - "English Mobile Schedule"
Cohesion: 0.20
Nodes (12): English Localization, Master Administrator Role, Mobile Responsive Layout, Export and Advanced Settings Actions, Schedule Management, Workeasy Mobile Schedule Management Screenshot, Morning and Afternoon Staffing Summary, Store Selector (+4 more)

### Community 50 - "Core UI Dependencies"
Cohesion: 0.18
Nodes (11): class-variance-authority, date-fns, dependencies, class-variance-authority, date-fns, @radix-ui/react-checkbox, @radix-ui/react-separator, @types/nodemailer (+3 more)

### Community 51 - "Mobile Schedule Overview"
Cohesion: 0.22
Nodes (11): Advanced Schedule Settings, Schedule Export Action, Master Administrator Role Badge, Mobile-Responsive Schedule Layout, Workeasy Mobile Schedule Management Screen, Morning and Afternoon Staffing Counts, Store Selector, User Schedule Row (+3 more)

### Community 52 - "Scrolled Mobile Week Grid"
Cohesion: 0.22
Nodes (11): Morning and Afternoon Availability, Horizontally Scrollable Mobile Grid, Export and Advanced Settings Actions, Schedule Management, Mobile Week Grid Scrolled Screenshot, Daily Shift Counts, Store Selector, Master Administrator User Role (+3 more)

### Community 53 - "Schedule Export UI"
Cohesion: 0.25
Nodes (10): BusinessHour, dateLocales, parseTimeToMinutes(), resolveScheduleRows(), ScheduleAssignment, ScheduleExporter(), ScheduleExporterProps, StoreUser (+2 more)

### Community 54 - "Playwright Mobile Grid QA"
Cohesion: 0.22
Nodes (10): Playwright Test Generator Agent, Playwright Test Healer Agent, Playwright Test Planner Agent, Mobile-First Week Grid Compaction, Compact Grid Accessibility Tradeoff, Mobile Week Grid Optimization Summary, Authenticated Screenshot Limitation, Responsive Week Grid Validation (+2 more)

### Community 55 - "Final Mobile Schedule View"
Cohesion: 0.22
Nodes (10): Export and Advanced Settings Controls, Master Administrator Assignment, Responsive Mobile Layout, Schedule Management, Mobile Schedule Management Screenshot, Morning and Afternoon Staffing Summary, Store Selector, Week and Month View Switcher (+2 more)

### Community 56 - "Horizontal Mobile Week Grid"
Cohesion: 0.22
Nodes (10): Horizontally Scrollable Grid on Mobile, Korean Localized Interface, Master Manager Role Badge, Mobile Schedule Management Interface, Mobile Week Grid Horizontal Scroll Screenshot, Store Selector, User Availability Indicators, Weekly and Monthly View Tabs (+2 more)

### Community 57 - "Auth Session Provider"
Cohesion: 0.31
Nodes (8): AuthProvider(), getLocaleFromPathname(), getLoginRedirectPath(), clearLocalSupabaseSession(), INVALID_REFRESH_TOKEN_MESSAGES, isInvalidRefreshTokenError(), SessionState, Database

### Community 59 - "Mobile Assignment Dialog"
Cohesion: 0.25
Nodes (9): test-master - 02/01 (일) Assignment Modal, 02/01 (일), Mobile Assignment Dialog Screenshot, Focused Modal Interaction, 스케줄 관리, test-master, test-store-1770152912827, 근무 항목을 선택하세요 Dropdown (+1 more)

### Community 60 - "Work Hours API"
Cohesion: 0.33
Nodes (8): AssignmentRow, calcPaidMinutes(), GET(), INCLUDED_STATUSES, parseMinutes(), QuerySchema, toDisplayId(), toOneDecimalHours()

### Community 61 - "Store Detail APIs"
Cohesion: 0.31
Nodes (8): DELETE(), deleteStore(), GET(), getStore(), PATCH(), updateStore(), UpdateStoreRequest, updateStoreSchema

### Community 62 - "Invitation Service API"
Cohesion: 0.36
Nodes (7): createCreateInviteSchema(), createInvite(), CreateInviteRequest, GET, getInvites(), POST, resolveLocale()

### Community 63 - "Locale Middleware"
Cohesion: 0.36
Nodes (6): detectLocale(), getLocaleFromCookie(), isValidLocale(), createClient(), config, proxy()

### Community 64 - "Store Holiday APIs"
Cohesion: 0.38
Nodes (5): DELETE(), GET(), POST(), HolidayInput, HolidaySchema

### Community 65 - "Invitation Email Templates"
Cohesion: 0.52
Nodes (6): generateInviteEmailHTML(), generateInviteEmailSubject(), generateInviteEmailText(), getRoleName(), getRolePermissions(), InviteEmailData

### Community 66 - "Staffing Target APIs"
Cohesion: 0.47
Nodes (4): GET(), POST(), StaffingTargetInput, StaffingTargetSchema

### Community 67 - "Supabase Connection Diagnostics"
Cohesion: 0.60
Nodes (3): GET(), testServerConnection(), validateEnvironmentVariables()

### Community 68 - "Staff Limit Validation"
Cohesion: 0.47
Nodes (4): getPeakConcurrentHeadcount(), StaffLimitCheck, StaffLimitInterval, wouldExceedConcurrentStaffLimit()

### Community 69 - "Mobile Grid Test Script"
Cohesion: 0.40
Nodes (3): { chromium }, fs, path

### Community 70 - "E2E Documentation"
Cohesion: 0.50
Nodes (4): E2E Testing Implementation Progress, 단계별 E2E 커버리지, E2E Testing with Playwright, Workeasy Playwright Test Suite

### Community 71 - "Playwright MCP Configuration"
Cohesion: 0.50
Nodes (3): npx, playwright-test, run-test-mcp-server

### Community 72 - "EasyNext Brand Asset"
Cohesion: 0.67
Nodes (4): Black Letter N Monogram, EasyNext Logo Asset, Round Cracker Motif, Warm Food-Inspired Branding

### Community 73 - "Accordion Components"
Cohesion: 0.50
Nodes (3): AccordionContent, AccordionItem, AccordionTrigger

### Community 74 - "Supabase Bootstrap Docs"
Cohesion: 0.67
Nodes (3): Internal Administrator Provisioning, EasyNext Project Bootstrap, Supabase Environment Setup

## Knowledge Gaps
- **490 isolated node(s):** `npx`, `run-test-mcp-server`, `$schema`, `style`, `rsc` (+485 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useToast()` connect `Authentication Flow UI` to `Store Settings Editor`, `Dashboard and Profile Pages`, `Auto Schedule Settings UI`, `Schedule Management Page`, `Authentication Entry Pages`, `Toast State Management`, `User Detail Week Grid`, `Policy and Currency Utilities`, `Operating Pattern Week Grid`, `Schedule Export UI`, `React Form Components`, `App Root Layout`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Core UI Dependencies` to `Project Dependencies`, `React Form Components`, `Autoprefixer Dependency`, `clsx Dependency`, `ES Toolkit Dependency`, `ExcelJS Dependency`, `Framer Motion Dependency`, `Hook Form Resolvers`, `Lucide Icons Dependency`, `Next.js Dependency`, `Next i18next Dependency`, `Next Themes Dependency`, `Nodemailer Dependency`, `Radix Accordion Dependency`, `Radix Avatar Dependency`, `Radix Dialog Dependency`, `Radix Dropdown Dependency`, `Radix Label Dependency`, `Radix Select Dependency`, `Radix Slot Dependency`, `Radix Switch Dependency`, `Radix Tabs Dependency`, `Radix Toast Dependency`, `Radix Tooltip Dependency`, `React DOM Dependency`, `React Hook Form`, `Server Only Dependency`, `Supabase SSR Dependency`, `Supabase JS Client`, `React Query Dependency`, `React Query Devtools`, `TS Pattern Dependency`, `Zod Validation Dependency`, `Zustand State Dependency`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Why does `react` connect `React Form Components` to `Core UI Dependencies`, `Authentication Flow UI`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **What connects `npx`, `run-test-mcp-server`, `$schema` to the rest of the system?**
  _490 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin Anomaly APIs` be split into smaller, more focused modules?**
  _Cohesion score 0.05284810126582278 - nodes in this community are weakly interconnected._
- **Should `Admin Provisioning Scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.0547945205479452 - nodes in this community are weakly interconnected._
- **Should `Admin Console UI` be split into smaller, more focused modules?**
  _Cohesion score 0.08034061458718993 - nodes in this community are weakly interconnected._