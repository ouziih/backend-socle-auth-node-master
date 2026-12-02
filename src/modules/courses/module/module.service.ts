import { ForbiddenError, NotFoundError } from '../../../shared/errors.js';
import { AuditEventRecorder, type IAuditEventRecorder } from '../../../shared/audit-event.js'
import { CourseRepository, ICourseRepository } from '../course.repository.js';
import { ModuleRepository, type IModuleRepository } from './module.repository.js'

type ModuleInput = {
  title: string
  order?: number
}

export class ModuleService {
  constructor(
    private readonly modules: IModuleRepository = new ModuleRepository(),
    private readonly courses: ICourseRepository = new CourseRepository(),
    private readonly audit: IAuditEventRecorder = new AuditEventRecorder(),
  ) {}

  async create(userId: string, isAdmin: boolean, courseId: string, input: ModuleInput) {
    if (!isAdmin) {
      throw new ForbiddenError('Seul un administrateur peut définir les modules d’un cours.')
    }

    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    const module = await this.modules.create({
      courseId,
      title: input.title,
      order: input.order ?? 0,
    })
    await this.audit.record({
      userId,
      eventType: 'module.created',
      metadata: { course_id: courseId, module_id: module.id },
    })
    return module.toModuleJSON()
  }

  async update(userId: string, isAdmin: boolean, moduleId: string, input: Partial<ModuleInput>) {
    const module = await this.requireAdminModule(isAdmin, moduleId)
    const updated = await this.modules.update(module, input)
    await this.audit.record({
      userId,
      eventType: 'module.updated',
      metadata: { course_id: module.courseId, module_id: moduleId, changed_fields: Object.keys(input) },
    })
    return updated.toModuleJSON()
  }

  async remove(userId: string, isAdmin: boolean, moduleId: string) {
    const module = await this.requireAdminModule(isAdmin, moduleId)
    await this.modules.delete(module)
    await this.audit.record({
      userId,
      eventType: 'module.deleted',
      metadata: { course_id: module.courseId, module_id: moduleId },
    })
    return { message: 'Module supprimé.' }
  }

  private async requireAdminModule(isAdmin: boolean, moduleId: string) {
    if (!isAdmin) {
      throw new ForbiddenError('Seul un administrateur peut définir les modules d’un cours.')
    }

    const module = await this.modules.findById(moduleId)
    if (!module) throw new NotFoundError('Module introuvable.')

    const course = await this.courses.findById(module.courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')

    return module
  }
}
