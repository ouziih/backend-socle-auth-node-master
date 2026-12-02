import {
  DataTypes,
  Model,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from 'sequelize'

export class LessonVideo extends Model<
  InferAttributes<LessonVideo>,
  InferCreationAttributes<LessonVideo>
> {
  declare id: CreationOptional<string>
  declare lessonId: string
  declare title: CreationOptional<string | null>
  declare url: string
  declare order: CreationOptional<number>
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static initModel(sequelize: Sequelize): typeof LessonVideo {
    LessonVideo.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        lessonId: { type: DataTypes.UUID, allowNull: false, field: 'lesson_id' },
        title: { type: DataTypes.STRING(255), allowNull: true },
        url: { type: DataTypes.STRING(500), allowNull: false },
        order: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
        createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
        updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
      },
      {
        sequelize,
        tableName: 'lesson_videos',
        modelName: 'LessonVideo',
        underscored: true,
      },
    )
    return LessonVideo
  }

  toLessonVideoJSON() {
    return {
      id: this.id,
      lesson_id: this.lessonId,
      title: this.title ?? null,
      url: this.url,
      order: this.order,
      created_at: this.createdAt,
      updated_at: this.updatedAt,
    }
  }
}
