import {
  DataTypes, Model,
  type CreationOptional, type InferAttributes, type InferCreationAttributes, type Sequelize,
} from 'sequelize'

export const LIVE_SESSION_STATUSES = ['scheduled', 'live', 'ended', 'cancelled'] as const
export type LiveSessionStatus = (typeof LIVE_SESSION_STATUSES)[number]
export const LIVE_ACTIVITY_TYPES = ['single_choice', 'multiple_choice', 'true_false', 'poll', 'open_question'] as const
export type LiveActivityType = (typeof LIVE_ACTIVITY_TYPES)[number]

export class LiveSession extends Model<InferAttributes<LiveSession>, InferCreationAttributes<LiveSession>> {
  declare id: CreationOptional<string>
  declare courseId: string
  declare teacherId: string
  declare title: string
  declare scheduledAt: Date | null
  declare status: CreationOptional<LiveSessionStatus>
  declare publicSlug: string
  declare guestSlug: string
  declare guestLearnersEnabled: CreationOptional<boolean>
  declare maxParticipants: CreationOptional<number>
  declare startedAt: CreationOptional<Date | null>
  declare endedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveSession.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      courseId: { type: DataTypes.UUID, allowNull: false, field: 'course_id' },
      teacherId: { type: DataTypes.UUID, allowNull: false, field: 'teacher_id' },
      title: { type: DataTypes.STRING(255), allowNull: false },
      scheduledAt: { type: DataTypes.DATE, allowNull: true, field: 'scheduled_at' },
      status: { type: DataTypes.ENUM(...LIVE_SESSION_STATUSES), allowNull: false, defaultValue: 'scheduled' },
      publicSlug: { type: DataTypes.STRING(48), allowNull: false, unique: 'live_sessions_public_slug_uq', field: 'public_slug' },
      guestSlug: { type: DataTypes.STRING(48), allowNull: false, unique: 'live_sessions_guest_slug_uq', field: 'guest_slug' },
      guestLearnersEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'guest_learners_enabled' },
      maxParticipants: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 200, field: 'max_participants' },
      startedAt: { type: DataTypes.DATE, allowNull: true, field: 'started_at' },
      endedAt: { type: DataTypes.DATE, allowNull: true, field: 'ended_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_sessions', modelName: 'LiveSession', underscored: true })
    return LiveSession
  }
}

export class LiveActivity extends Model<InferAttributes<LiveActivity>, InferCreationAttributes<LiveActivity>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare type: LiveActivityType
  declare question: string
  declare options: string[]
  declare correctAnswers: number[]
  declare status: CreationOptional<'pending' | 'open' | 'closed'>
  declare revealedAt: CreationOptional<Date | null>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveActivity.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      type: { type: DataTypes.ENUM(...LIVE_ACTIVITY_TYPES), allowNull: false },
      question: { type: DataTypes.TEXT, allowNull: false },
      options: { type: DataTypes.JSON, allowNull: false },
      correctAnswers: { type: DataTypes.JSON, allowNull: false, field: 'correct_answers' },
      status: { type: DataTypes.ENUM('pending', 'open', 'closed'), allowNull: false, defaultValue: 'pending' },
      revealedAt: { type: DataTypes.DATE, allowNull: true, field: 'revealed_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_activities', modelName: 'LiveActivity', underscored: true })
    return LiveActivity
  }
}

export class LiveActivityResponse extends Model<InferAttributes<LiveActivityResponse>, InferCreationAttributes<LiveActivityResponse>> {
  declare id: CreationOptional<string>
  declare activityId: string
  declare userId: string | null
  declare participantId: string | null
  declare answer: string | number[]
  declare isCorrect: boolean | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveActivityResponse.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      activityId: { type: DataTypes.UUID, allowNull: false, field: 'activity_id' },
      userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
      participantId: { type: DataTypes.UUID, allowNull: true, field: 'participant_id' },
      answer: { type: DataTypes.JSON, allowNull: false },
      isCorrect: { type: DataTypes.BOOLEAN, allowNull: true, field: 'is_correct' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_activity_responses', modelName: 'LiveActivityResponse', underscored: true })
    return LiveActivityResponse
  }
}

export const LIVE_PARTICIPANT_TYPES = ['teacher', 'admin', 'member', 'guest', 'visitor'] as const
export type LiveParticipantType = (typeof LIVE_PARTICIPANT_TYPES)[number]
export const LIVE_PARTICIPANT_STATUSES = ['waiting', 'admitted', 'rejected', 'joined', 'left', 'removed'] as const
export type LiveParticipantStatus = (typeof LIVE_PARTICIPANT_STATUSES)[number]

export class LiveParticipant extends Model<InferAttributes<LiveParticipant>, InferCreationAttributes<LiveParticipant>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare userId: string | null
  declare type: LiveParticipantType
  declare displayName: string
  declare email: string | null
  declare identity: string
  declare status: CreationOptional<LiveParticipantStatus>
  declare waitingTokenHash: string | null
  declare waitingTokenExpiresAt: Date | null
  declare admissionTicketHash: string | null
  declare admissionTicketExpiresAt: Date | null
  declare admissionTicketUsedAt: Date | null
  declare apiTokenHash: string | null
  declare apiTokenExpiresAt: Date | null
  declare screenShareAllowed: CreationOptional<boolean>
  declare joinedAt: Date | null
  declare leftAt: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveParticipant.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      userId: { type: DataTypes.UUID, allowNull: true, field: 'user_id' },
      type: { type: DataTypes.ENUM(...LIVE_PARTICIPANT_TYPES), allowNull: false },
      displayName: { type: DataTypes.STRING(120), allowNull: false, field: 'display_name' },
      email: { type: DataTypes.STRING(190), allowNull: true },
      identity: { type: DataTypes.STRING(64), allowNull: false, unique: 'live_participants_identity_uq' },
      status: { type: DataTypes.ENUM(...LIVE_PARTICIPANT_STATUSES), allowNull: false, defaultValue: 'joined' },
      waitingTokenHash: { type: DataTypes.STRING(64), allowNull: true, field: 'waiting_token_hash' },
      waitingTokenExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'waiting_token_expires_at' },
      admissionTicketHash: { type: DataTypes.STRING(64), allowNull: true, field: 'admission_ticket_hash' },
      admissionTicketExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'admission_ticket_expires_at' },
      admissionTicketUsedAt: { type: DataTypes.DATE, allowNull: true, field: 'admission_ticket_used_at' },
      apiTokenHash: { type: DataTypes.STRING(64), allowNull: true, field: 'api_token_hash' },
      apiTokenExpiresAt: { type: DataTypes.DATE, allowNull: true, field: 'api_token_expires_at' },
      screenShareAllowed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false, field: 'screen_share_allowed' },
      joinedAt: { type: DataTypes.DATE, allowNull: true, field: 'joined_at' },
      leftAt: { type: DataTypes.DATE, allowNull: true, field: 'left_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_participants', modelName: 'LiveParticipant', underscored: true })
    return LiveParticipant
  }
}

export class LiveScreenShareRequest extends Model<InferAttributes<LiveScreenShareRequest>, InferCreationAttributes<LiveScreenShareRequest>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare participantId: string
  declare status: CreationOptional<'pending' | 'approved' | 'rejected'>
  declare decidedAt: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveScreenShareRequest.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      participantId: { type: DataTypes.UUID, allowNull: false, field: 'participant_id' },
      status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), allowNull: false, defaultValue: 'pending' },
      decidedAt: { type: DataTypes.DATE, allowNull: true, field: 'decided_at' },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
      updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
    }, { sequelize, tableName: 'live_screen_share_requests', modelName: 'LiveScreenShareRequest', underscored: true })
    return LiveScreenShareRequest
  }
}

export class LiveEngagementEvent extends Model<InferAttributes<LiveEngagementEvent>, InferCreationAttributes<LiveEngagementEvent>> {
  declare id: CreationOptional<string>
  declare liveSessionId: string
  declare participantId: string | null
  declare eventType: 'reaction' | 'hand_raise' | 'hand_lower' | 'share_requested' | 'share_approved' | 'share_rejected' | 'participant_joined' | 'participant_left'
  declare value: string | null
  declare createdAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize) {
    LiveEngagementEvent.init({
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      liveSessionId: { type: DataTypes.UUID, allowNull: false, field: 'live_session_id' },
      participantId: { type: DataTypes.UUID, allowNull: true, field: 'participant_id' },
      eventType: { type: DataTypes.ENUM('reaction', 'hand_raise', 'hand_lower', 'share_requested', 'share_approved', 'share_rejected', 'participant_joined', 'participant_left'), allowNull: false, field: 'event_type' },
      value: { type: DataTypes.STRING(80), allowNull: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
    }, { sequelize, tableName: 'live_engagement_events', modelName: 'LiveEngagementEvent', underscored: true, updatedAt: false })
    return LiveEngagementEvent
  }
}
