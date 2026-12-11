import { BaseController } from './BaseController.js';
import { LeaveService } from '../services/LeaveService.js';

export class LeaveController extends BaseController {
  #leaveService;

  constructor(leaveService = new LeaveService()) {
    super();
    this.#leaveService = leaveService;
  }

  submit = this.handle(async (req, res) => {
    const data = await this.#leaveService.submitRequest(req.currentEmployeeRow, req.body || {});
    return this.ok(res, data, 'Permohonan berhasil dikirim dan menunggu persetujuan HRD.', 201);
  });

  myRequests = this.handle(async (req, res) => {
    const data = await this.#leaveService.getMyRequests(req.currentEmployeeRow.id);
    return this.ok(res, data);
  });

  listAll = this.handle(async (req, res) => {
    const { status, kategori } = req.query;
    const data = await this.#leaveService.getAllRequests({
      status: status || 'semua',
      kategori: kategori || 'semua'
    });
    return this.ok(res, data);
  });

  approve = this.handle(async (req, res) => {
    const data = await this.#leaveService.processApproval(
      req.currentUser,
      req.params.id,
      req.body || {}
    );
    return this.ok(res, data, 'Keputusan approval berhasil disimpan.');
  });

  attachmentUrl = this.handle(async (req, res) => {
    const preview = await this.#leaveService.getAttachmentPreview(req.params.id, req.currentEmployeeRow);
    return this.ok(res, preview);
  });
}
