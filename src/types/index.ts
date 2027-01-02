export type CompanyPlan = 'free' | 'starter' | 'pro' | 'enterprise'
export type UserRole = 'owner' | 'admin' | 'agent'
export type ConversationStatus = 'open' | 'closed' | 'pending'
export type AiState = 'waiting_name' | 'human_requested' | null
export type MessageDirection = 'inbound' | 'outbound'
export type MessageType = 'text' | 'image' | 'audio' | 'video' | 'document' | 'template'
export type MessageStatus = 'sent' | 'delivered' | 'read' | 'failed'

export interface Company {
  id: string
  name: string
  email: string
  plan: CompanyPlan
  isActive: boolean
  balanceCents: number
  enabledModules: string[]
  createdAt: string
  updatedAt: string
}

export interface Site {
  id: string
  companyId: string
  slug: string
  name: string
  domain: string | null
  content: string
  isActive: boolean
  draftContent?: string | null
  draftNote?: string | null
  draftSource?: string | null
  draftUpdatedAt?: string | null
  previewToken?: string | null
  contentUpdatedAt?: string
  domainStatus?: 'pending_dns' | 'pending_verification' | 'active' | 'error' | null
  domainManaged?: boolean
  createdAt: string
  updatedAt: string
}

export interface SiteVersion {
  id: string
  siteId: string
  source: 'user' | 'claude' | 'ai' | 'restore'
  note: string | null
  userId: string | null
  createdAt: string
  content?: string
}

export interface SitePost {
  id: string
  siteId: string
  slug: string
  title: string
  excerpt: string | null
  content?: string
  coverImageUrl: string | null
  status: 'draft' | 'published'
  source: string
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface ClaudeConnection {
  id: string
  clientName: string | null
  userName: string | null
  createdAt: string
  lastUsedAt: string | null
}

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  companyId: string
  company?: Company
  isActive: boolean
  allowedNumberIds: string[] | null
  canConfigureBot: boolean
  canSendBroadcast: boolean
  isPlatformAdmin: boolean
  teamId: string | null
  createdAt: string
  updatedAt: string
}

export type WhatsappProvider = 'meta' | 'evolution'
export type WhatsappConnectionStatus = 'qr' | 'connected' | 'disconnected'

export interface WhatsappNumber {
  id: string
  companyId: string
  /** 'meta' = API Oficial; 'evolution' = conectado por QR Code. */
  provider?: WhatsappProvider
  /** Só para QR Code: 'qr' (aguardando leitura), 'connected' ou 'disconnected'. */
  connectionStatus?: WhatsappConnectionStatus | null
  phoneNumberId: string | null
  wabaId: string | null
  /** No QR Code fica vazio até o celular conectar. */
  phoneNumber: string | null
  displayName: string
  isActive: boolean
  webhookVerifyToken: string
  botEnabled?: boolean
  systemPrompt: string | null
  promptSourceId?: string | null
  botHistoryLimit: number
  enabledToolNames: string[] | null
  enabledFlowNames: string[] | null
  defaultDepartmentId?: string | null
  dailySpendLimitCents: number | null
  monthlySpendLimitCents: number | null
  createdAt: string
  updatedAt: string
}

export interface Department {
  id: string
  companyId: string
  name: string
  memberCount?: number
  members?: User[]
  createdAt: string
  updatedAt: string
}

export interface WebhookTriggerEvent {
  id: string
  whatsappNumberId: string
  companyId: string
  phone: string
  promptName: string | null
  flowName: string | null
  idempotencyKey: string | null
  status: 'success' | 'error'
  errorMessage: string | null
  createdAt: string
}

export interface Contact {
  id: string
  companyId: string
  phone: string
  name: string
  email?: string
  companyName?: string
  notes?: string
  birthDate?: string | null
  externalId?: string | null
  tags?: Tag[]
  metadata?: Record<string, any>
  automationOptOut?: boolean
  conversationId?: string | null
  createdAt: string
  updatedAt: string
}

// Um contato pode ter vários negócios (compra de novo, outra frente de
// venda) — é o Deal que carrega raia/valor/dono/perda, não mais o Contact.
export interface Deal {
  id: string
  companyId: string
  contactId: string
  contact: Contact
  title: string
  kanbanColumnId: string | null
  kanbanColumnChangedAt: string | null
  dealValue: number | null
  dealOwnerId: string | null
  dealOwner?: User | null
  lostAt: string | null
  lostReason: string | null
  conversation: Conversation | null
  createdAt: string
  updatedAt: string
}

export interface FunnelColumn {
  columnId: string
  columnName: string
  columnColor: string
  activeCount: number
  enteredCount: number
}

export interface FunnelReport {
  days: number
  activePipelineCount: number
  lostTotal: number
  conversionRate: number | null
  columns: FunnelColumn[]
  topLostReasons: { reason: string; count: number }[]
}

export interface Tag {
  id: string
  name: string
  color: string
  companyId: string
  createdAt: string
  updatedAt: string
}

export interface KanbanColumn {
  id: string
  companyId: string
  name: string
  color: string
  position: number
  createdAt: string
  updatedAt: string
}

export interface Conversation {
  id: string
  companyId: string
  contactId: string
  contact: Contact
  whatsappNumberId: string
  whatsappNumber: WhatsappNumber
  status: ConversationStatus
  aiState: AiState
  lastMessageAt: string
  lastInboundAt: string | null
  assignedUserId?: string | null
  assignedUser?: User | null
  departmentId?: string | null
  department?: Department | null
  tags: Tag[]
  campaignPrompt: string | null
  campaignBroadcastId: string | null
  campaignExpiresAt: string | null
  waitingReply: boolean
  createdAt: string
  updatedAt: string
}

export type AiPromptSource = 'campaign' | 'system' | 'default'

export interface Message {
  id: string
  conversationId: string
  companyId: string
  direction: MessageDirection
  type: MessageType
  content: string
  whatsappMessageId?: string
  status: MessageStatus
  metadata?: Record<string, any>
  aiPromptSource: AiPromptSource | null
  sentAt?: string
  deliveredAt?: string
  readAt?: string
  createdAt: string
  updatedAt: string
}

export type ConversationEventType =
  | 'campaign_activated'
  | 'campaign_reset_human'
  | 'campaign_reset_manual'
  | 'campaign_expired'
  | 'external_action_called'
  | 'flow_action_executed'
  | 'transferred_to_department'
  | 'transferred_to_user'

export interface ConversationEvent {
  id: string
  conversationId: string
  type: ConversationEventType
  metadata: Record<string, any> | null
  createdAt: string
}

export interface SavedMessage {
  id: string
  companyId: string
  name: string
  content: string
  createdAt: string
  updatedAt: string
}

export type BroadcastType = 'text' | 'template'
export type BroadcastMode = 'standard' | 'csv'
export type BroadcastStatus = 'draft' | 'queued' | 'sending' | 'completed' | 'paused' | 'failed'
export type RecipientStatus = 'pending' | 'sent' | 'failed'

export type LeadSource = 'form' | 'whatsapp'
export type LeadBrand = 'sende' | 'globalsix'

export interface Lead {
  id: string
  name: string
  email: string
  phone: string
  source: LeadSource
  brand: LeadBrand
  createdAt: string
}

export interface IntentRule {
  intent: string
  tagId: string
}

export interface Broadcast {
  id: string
  companyId: string
  whatsappNumberId: string
  whatsappNumber?: WhatsappNumber
  name: string
  type: BroadcastType
  mode: BroadcastMode
  message: string | null
  templateName: string | null
  templateLanguage: string | null
  campaignPromptId: string | null
  campaignPrompt: string | null
  intentRules: IntentRule[] | null
  tagId: string | null
  tag?: Tag | null
  status: BroadcastStatus
  totalCount: number
  sentCount: number
  failedCount: number
  scheduledAt: string | null
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type ResponseSentiment = 'positive' | 'negative' | 'neutral'

export interface BroadcastRecipient {
  id: string
  broadcastId: string
  contactId: string
  contact: Contact
  status: RecipientStatus
  error: string | null
  sentAt: string | null
  respondedAt: string | null
  responseSentiment: ResponseSentiment | null
  createdAt: string
}

export interface BroadcastResponseEntry {
  recipientId: string
  contactId: string
  contactName: string
  contactPhone: string
  sentAt: string | null
  respondedAt: string
  responseTimeMinutes: number | null
  conversationId: string | null
  conversationStatus: string | null
  sentiment: ResponseSentiment | null
  messages: { content: string; createdAt: string }[]
}

export interface BroadcastNoResponseEntry {
  recipientId: string
  contactId: string
  contactName: string
  contactPhone: string
  sentAt: string | null
  conversationId: string | null
  conversationStatus: string | null
}

export interface BroadcastResponses {
  stats: {
    total: number
    sent: number
    failed: number
    responded: number
    responseRate: number
    avgResponseMinutes: number | null
    sentiment: { positive: number; negative: number; neutral: number }
  }
  responses: BroadcastResponseEntry[]
  noResponse: BroadcastNoResponseEntry[]
}

export interface WhatsappTemplate {
  id: string
  companyId: string
  whatsappNumberId: string
  metaId: string
  name: string
  language: string
  status: string
  category: string | null
  rejectedReason: string | null
  bodyText: string | null
  variablesCount: number
  syncedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CampaignPrompt {
  id: string
  companyId: string
  name: string
  content: string
  enabledToolNames: string[] | null
  enabledFlowNames: string[] | null
  createdAt: string
  updatedAt: string
}

export type ExternalActionMethod = 'GET' | 'POST' | 'PUT'

export interface ExternalActionParameter {
  name: string
  type: 'string' | 'number' | 'boolean'
  description: string
  required: boolean
}

export interface ExternalAction {
  id: string
  companyId: string
  name: string
  description: string
  method: ExternalActionMethod
  url: string
  headersTemplate: Record<string, string> | null
  bodyTemplate: Record<string, any> | null
  parametersSchema: Record<string, any>
  hasAccessToken: boolean
  isActive: boolean
  timeoutMs: number
  createdAt: string
  updatedAt: string
}

export interface TestExternalActionResult {
  success: boolean
  responseData?: any
  error?: string
  latencyMs: number
}

export type SaveAsVariable = { name: string; scope: 'contact' | 'conversation' }

export interface FlowStepOption {
  id: string
  label: string
  value: string
  nextStepId: string | null
  endMessage: string | null
  saveAsVariable: SaveAsVariable | null
}

export type FlowStepType = 'choice' | 'text' | 'content' | 'condition' | 'action'

export type FlowConditionOperator = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'is_empty' | 'is_filled'

export interface FlowConditionBranch {
  id: string
  operator: FlowConditionOperator
  value?: string
  nextStepId: string | null
}

export type FlowActionType = 'add_tag' | 'remove_tag' | 'update_contact' | 'assign_user' | 'close_conversation' | 'start_flow'

export interface ChoiceConfig {
  questionText: string
  options: FlowStepOption[]
  onAnswerActionName?: string | null
}

export interface TextConfig {
  questionText: string
  endMessage: string | null
  saveAsVariable: SaveAsVariable | null
  onAnswerActionName?: string | null
}

export interface ContentConfig {
  contentType: 'text' | 'image'
  text?: string
  imageUrl?: string
  caption?: string
}

export interface ConditionConfig {
  expression: string
  branches: FlowConditionBranch[]
  elseStepId: string | null
}

export interface ActionConfig {
  actionType: FlowActionType
  tagId?: string
  contactField?: string
  contactValue?: string
  userId?: string
  closeReason?: string
  flowName?: string
}

export type FlowStepConfig = ChoiceConfig | TextConfig | ContentConfig | ConditionConfig | ActionConfig

export interface FlowStep {
  id: string
  companyId: string
  flowId: string
  stepType: FlowStepType
  config: FlowStepConfig
  // Só usado quando stepType é text | content | action (blocos lineares).
  // choice usa config.options[].nextStepId; condition usa config.branches[].nextStepId + config.elseStepId.
  nextStepId: string | null
  positionX: number
  positionY: number
  createdAt: string
  updatedAt: string
}

export interface Flow {
  id: string
  companyId: string
  name: string
  description: string
  startStepId: string | null
  createdAt: string
  updatedAt: string
}

export interface PromptVersion {
  id: string
  promptId: string
  name: string
  content: string
  savedAt: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

export type AutomationTriggerType = 'birthday' | 'payment_overdue' | 'repurchase'
export type AutomationExecutionStatus = 'sent' | 'failed'

export interface AutomationRule {
  id: string
  companyId: string
  name: string
  type: AutomationTriggerType
  whatsappNumberId: string
  whatsappNumber?: WhatsappNumber
  triggerOffsetDays: number
  messageType: 'text' | 'template'
  messageTemplate: string | null
  templateName: string | null
  templateLanguage: string | null
  templateVariables: string[] | null
  campaignPromptId: string | null
  campaignPrompt: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AutomationExecution {
  id: string
  companyId: string
  ruleId: string
  rule?: { id: string; name: string; type: AutomationTriggerType }
  contactId: string
  contact?: Contact
  dedupeKey: string
  conversationId: string | null
  resolvedMessage: string | null
  resolvedTemplateVariables: string[] | null
  status: AutomationExecutionStatus
  error: string | null
  // joined from messages:
  messageStatus?: string | null
  responded?: boolean
  createdAt: string
}

export interface UpcomingDispatch {
  date: string
  rule: { id: string; name: string; type: AutomationTriggerType }
  contact: { id: string; name: string; phone: string }
  wouldSkip: boolean
}

export interface AutomationStats {
  sent: number
  failed: number
  delivered: number
  read: number
  responded: number
}

export interface AudienceContact {
  contactId: string
  contactName: string
  contactPhone: string
  status: 'will_send' | 'already_sent' | 'opted_out'
  extra?: string
}

export interface AutomationAudience {
  contacts: AudienceContact[]
  total: number
  willSend: number
}

export interface ContactProductSetting {
  id: string
  companyId: string
  contactId: string
  productId: string
  product?: Product
  repurchaseIntervalDays: number
  createdAt: string
  updatedAt: string
}

export interface Product {
  id: string
  companyId: string
  name: string
  defaultPrice: number | null
  repurchaseIntervalDays: number | null
  createdAt: string
  updatedAt: string
}

export type PaymentStatus = 'paid' | 'pending'

export interface Sale {
  id: string
  externalId: string | null
  companyId: string
  contactId: string
  contact?: Contact
  productId: string
  product?: Product
  saleDate: string
  quantity: number
  unitPrice: number
  totalValue: number
  paymentStatus: PaymentStatus
  dueDate: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type FollowOnType = 'meeting' | 'call' | 'message' | 'message_manual' | 'note'
export type FollowOnStatus = 'pending' | 'done' | 'cancelled'

export interface FollowOn {
  id: string
  companyId: string
  contactId: string
  contact?: Contact
  dealId?: string | null
  // calculado no backend: conversa mais recente desse contato (se houver)
  conversationId?: string | null
  whatsappNumberId: string | null
  assignedUserId: string | null
  assignedUser?: User | null
  activityTypeId: string | null
  type: FollowOnType
  scheduledAt: string
  title: string | null
  note: string | null
  message: string | null
  templateName: string | null
  templateLanguage: string | null
  templateVariables: string[] | null
  status: FollowOnStatus
  sentAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Team {
  id: string
  companyId: string
  name: string
  leaderId: string | null
  leader?: User | null
  memberCount?: number
  members?: User[]
  createdAt: string
  updatedAt: string
}

export interface ActivityType {
  id: string
  companyId: string
  name: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type GoalMetric = 'contacts_created' | 'followup_messages' | 'activity'
export type GoalPeriod = 'day' | 'week' | 'month'
export type GoalScope = 'user' | 'team'

export interface ProductivityGoal {
  id: string
  companyId: string
  scope: GoalScope
  userId: string | null
  teamId: string | null
  metric: GoalMetric
  activityTypeId: string | null
  activityType?: { id: string; name: string } | null
  targetCount: number
  period: GoalPeriod
  createdAt: string
  updatedAt: string
}

export interface GoalProgressItem {
  goalId: string
  metric: GoalMetric
  metricLabel: string
  activityTypeId: string | null
  period: GoalPeriod
  target: number
  current: number
  percent: number
}

export interface TeamMemberProgress {
  userId: string
  userName: string
  goals: GoalProgressItem[]
}

export interface TeamProgress {
  teamId: string
  teamName: string
  goals: GoalProgressItem[]
  members: TeamMemberProgress[]
}

export interface AllTeamsProgressEntry {
  teamId: string
  teamName: string
  leaderName: string | null
  memberCount: number
  goals: GoalProgressItem[]
}

export interface GoalProgressResponse {
  me: { userId: string; teamId: string | null; goals: GoalProgressItem[] }
  team?: TeamProgress
  allTeams?: AllTeamsProgressEntry[]
}

export interface AppNotification {
  id: string
  companyId: string
  userId: string
  title: string
  body: string | null
  conversationId: string | null
  contactId: string | null
  followOnId: string | null
  readAt: string | null
  createdAt: string
}

export interface Service {
  id: string
  companyId: string
  name: string
  durationMinutes: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ProfessionalAvailability {
  id: string
  professionalId: string
  companyId: string
  weekday: number
  startTime: string
  endTime: string
}

export interface ProfessionalTimeOff {
  id: string
  professionalId: string
  companyId: string
  date: string
  startTime: string | null
  endTime: string | null
  reason: string | null
  createdAt: string
}

export interface Professional {
  id: string
  companyId: string
  name: string
  specialty: string | null
  isActive: boolean
  services?: Service[]
  availability?: ProfessionalAvailability[]
  timeOff?: ProfessionalTimeOff[]
  createdAt: string
  updatedAt: string
}

export type AppointmentStatus = 'scheduled' | 'cancelled' | 'completed' | 'no_show'

export interface AvailableSlot {
  professionalId: string
  professionalName: string
  startAt: string
}

export interface Appointment {
  id: string
  companyId: string
  contactId: string
  contact?: Contact
  professionalId: string | null
  professional?: Professional | null
  serviceId: string | null
  service?: Service | null
  scheduledAt: string
  durationMinutes: number
  status: AppointmentStatus
  notes: string | null
  reminderSentAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AuthResponse {
  accessToken: string
  user: User
  company?: Company
}

export interface SpendBreakdown {
  outboundCount: number
  outboundCostCents: number
  botCount: number
  botCostCents: number
  totalCostCents: number
}

export interface NumberUsage {
  whatsappNumberId: string
  displayName: string
  dailySpendLimitCents: number | null
  monthlySpendLimitCents: number | null
  today: SpendBreakdown
  month: SpendBreakdown
}

export interface UsageSummary {
  balanceCents: number
  numbers: NumberUsage[]
}

export interface AdminCompanySummary extends UsageSummary {
  id: string
  name: string
  email: string
  plan: CompanyPlan
  isActive: boolean
  enabledModules: string[]
}

export interface PlatformSettings {
  id: string
  costPerOutboundMessageCents: number
  costPerBotMessageCents: number
  costPerFreeTextMessageCents: number
  costPerMarketingMessageCents: number
  costPerUtilityMessageCents: number
  costPerAuthenticationMessageCents: number
  defaultDailySpendLimitCents: number | null
  defaultMonthlySpendLimitCents: number | null
  kiwifyLateGraceDays: number
  trialOpen: boolean
  trialDays: number
  updatedAt: string
}

export interface KiwifyProduct {
  productId: string
  name: string | null
  modules: string[]
  createdAt: string
}

export interface KiwifyEvent {
  id: string
  eventKey: string
  eventType: string | null
  orderId: string | null
  orderStatus: string | null
  subscriptionId: string | null
  email: string | null
  customerName: string | null
  productId: string | null
  productName: string | null
  result: string
  payload: Record<string, unknown>
  processedAt: string | null
  createdAt: string
}

export interface AccessGrant {
  id: string
  email: string
  productKey: string
  source: 'kiwify' | 'coupon' | 'trial' | 'manual'
  modules: string[]
  status: 'active' | 'late' | 'revoked'
  companyId: string | null
  lateSince: string | null
  note: string | null
  updatedAt: string
}

export interface ReconciliationResult {
  whatsappNumberId: string
  displayName: string
  since: string
  until: string
  meta: {
    byCategory: { category: string; costCents: number }[]
    byCountry: { country: string; costCents: number }[]
    totalCostCents: number
  }
  internal: {
    costCents: number
    outboundCount: number
    botCount: number
  }
  deltaCents: number
}

export type BalanceTransactionType = 'credit' | 'adjustment'

export interface BalanceTransaction {
  id: string
  companyId: string
  amountCents: number
  type: BalanceTransactionType
  reason: string | null
  createdByUserId: string | null
  createdAt: string
}

export interface DailySpend extends SpendBreakdown {
  date: string
}

export interface TypeSpend {
  type: string
  count: number
  costCents: number
}

export interface ExtractEntry {
  date: string
  description: string
  amountCents: number
  balanceAfterCents: number
}
