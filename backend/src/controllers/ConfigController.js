import { BaseController } from './BaseController.js';
import { SystemConfigService } from '../services/SystemConfigService.js';

export class ConfigController extends BaseController {
  #configService;

  constructor(configService = new SystemConfigService()) {
    super();
    this.#configService = configService;
  }

  get = this.handle(async (_req, res) => {
    const data = await this.#configService.getConfig();
    return this.ok(res, data);
  });

  update = this.handle(async (req, res) => {
    const data = await this.#configService.updateConfig(req.currentUser, req.body || {});
    return this.ok(res, data, 'Pengaturan sistem & geofence berhasil disimpan.');
  });
}
