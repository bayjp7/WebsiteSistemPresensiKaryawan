import { BaseController } from './BaseController.js';
import { ReportService } from '../services/ReportService.js';

export class ReportController extends BaseController {
  #reportService;

  constructor(reportService = new ReportService()) {
    super();
    this.#reportService = reportService;
  }

  recap = this.handle(async (req, res) => {
    const data = await this.#reportService.getRecapSummary(req.query);
    return this.ok(res, data);
  });

  exportExcel = this.handle(async (req, res) => {
    const data = await this.#reportService.exportExcel(req.query);
    return this.ok(res, data);
  });

  exportPDF = this.handle(async (req, res) => {
    const data = await this.#reportService.exportPDF(req.query, req.currentEmployeeRow);
    return this.ok(res, data);
  });
}
