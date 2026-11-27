import { Request, Response, NextFunction } from 'express';
import { ReportService } from '../services/report.service.js';

export class ReportController {
  public static async getFinancialReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;
      const month = req.query.month ? parseInt(req.query.month as string, 10) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const report = await ReportService.getFinancialReport({ year, month, startDate, endDate });
      res.json({ success: true, data: report });
    } catch (err) {
      next(err);
    }
  }

  public static async exportReport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const format = (req.query.format as string) === 'pdf' ? 'pdf' : 'csv';
      const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;
      const month = req.query.month ? parseInt(req.query.month as string, 10) : undefined;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const fileData = await ReportService.exportReport({ year, month, startDate, endDate }, format);

      res.setHeader('Content-Type', fileData.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.filename}"`);
      res.send(fileData.content);
    } catch (err) {
      next(err);
    }
  }
}
