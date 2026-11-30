import { BaseController } from './BaseController.js';
import { EmployeeService } from '../services/EmployeeService.js';

export class EmployeeController extends BaseController {
  #employeeService;

  constructor(employeeService = new EmployeeService()) {
    super();
    this.#employeeService = employeeService;
  }

  list = this.handle(async (req, res) => {
    const { search, divisionId, statusAkun, tipeIkatan } = req.query;
    const data = await this.#employeeService.listEmployees({
      search,
      divisionId,
      statusAkun,
      tipeIkatan
    });
    return this.ok(res, data);
  });

  create = this.handle(async (req, res) => {
    const data = await this.#employeeService.createEmployee(req.body || {});
    return this.ok(res, data, 'Data karyawan baru berhasil ditambahkan.', 201);
  });

  update = this.handle(async (req, res) => {
    const data = await this.#employeeService.updateEmployee(req.params.id, req.body || {});
    return this.ok(res, data, 'Data karyawan berhasil diperbarui.');
  });
}
