import { BaseController } from './BaseController.js';
import { DivisionService } from '../services/DivisionService.js';

export class DivisionController extends BaseController {
  #divisionService;

  constructor(divisionService = new DivisionService()) {
    super();
    this.#divisionService = divisionService;
  }

  list = this.handle(async (_req, res) => {
    const data = await this.#divisionService.listDivisionsWithCapacity();
    return this.ok(res, data);
  });

  create = this.handle(async (req, res) => {
    const data = await this.#divisionService.createDivision(req.body || {});
    return this.ok(res, data, 'Divisi baru berhasil ditambahkan.', 201);
  });

  update = this.handle(async (req, res) => {
    const data = await this.#divisionService.updateDivision(req.params.id, req.body || {});
    return this.ok(res, data, 'Data divisi berhasil diperbarui.');
  });
}
