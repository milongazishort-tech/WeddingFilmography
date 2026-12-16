import { Booking } from '../models/Booking.model.js';
import { PdfService } from './pdf.service.js';

export interface IReportQueryOptions {
  startDate?: string;
  endDate?: string;
  year?: number;
  month?: number;
}

export class ReportService {
  /**
   * Run financial facet aggregation over bookings
   */
  public static async getFinancialReport(options: IReportQueryOptions): Promise<any> {
    const matchStage: any = {};

    if (options.startDate || options.endDate) {
      matchStage.event_date = {};
      if (options.startDate) matchStage.event_date.$gte = new Date(options.startDate);
      if (options.endDate) matchStage.event_date.$lte = new Date(options.endDate);
    } else if (options.year) {
      const year = Number(options.year);
      if (options.month) {
        const month = Number(options.month);
        const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
        const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
        matchStage.event_date = { $gte: start, $lte: end };
      } else {
        const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
        const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
        matchStage.event_date = { $gte: start, $lte: end };
      }
    }

    const activeBookingMatch = { ...matchStage, booking_status: { $ne: 'Rejected' } };

    const aggregationPipeline: any[] = [
      { $match: matchStage },
      {
        $facet: {
          overall_totals: [
            { $match: { booking_status: { $ne: 'Rejected' } } },
            {
              $group: {
                _id: null,
                total_contract_value: { $sum: { $toDecimal: '$package_snapshot.applied_price' } },
                total_outstanding_balance: { $sum: { $toDecimal: '$remaining_balance' } },
                total_bookings: { $sum: 1 }
              }
            }
          ],
          payments_by_method: [
            { $unwind: '$payments' },
            { $match: { 'payments.status': 'Verified' } },
            {
              $group: {
                _id: '$payments.method',
                total_collected: { $sum: { $toDecimal: '$payments.amount' } },
                transaction_count: { $sum: 1 }
              }
            }
          ],
          bookings_by_status: [
            {
              $group: {
                _id: {
                  booking_status: '$booking_status',
                  payment_status: '$payment_status'
                },
                count: { $sum: 1 }
              }
            }
          ]
        }
      }
    ];

    void activeBookingMatch;
    const [result] = await Booking.aggregate(aggregationPipeline);

    const overallGroup = result?.overall_totals?.[0] || {
      total_contract_value: 0,
      total_outstanding_balance: 0,
      total_bookings: 0
    };

    const contractVal = parseFloat(overallGroup.total_contract_value?.toString() || '0');
    const outstandingVal = parseFloat(overallGroup.total_outstanding_balance?.toString() || '0');

    const paymentsByMethod = (result?.payments_by_method || []).map((m: any) => ({
      _id: m._id,
      total_collected: parseFloat(m.total_collected?.toString() || '0'),
      transaction_count: m.transaction_count
    }));

    const verifiedCashSum = paymentsByMethod.reduce((sum: number, m: any) => sum + m.total_collected, 0);
    const collectedCash = verifiedCashSum > 0 ? verifiedCashSum : Math.max(0, contractVal - outstandingVal);

    // Fetch individual bookings list for table view
    const bookings = await Booking.find(matchStage)
      .select('order_id client_name phone email event_date booking_status payment_status package_snapshot remaining_balance created_at')
      .sort({ event_date: -1 })
      .limit(100);

    return {
      overall: {
        total_contract_value: contractVal,
        total_collected_cash: collectedCash,
        total_outstanding_balance: outstandingVal,
        total_bookings: overallGroup.total_bookings || 0
      },
      payments_by_method: paymentsByMethod,
      bookings_by_status: result?.bookings_by_status || [],
      bookings: bookings.map((b) => ({
        _id: b._id,
        order_id: b.order_id,
        client_name: b.client_name,
        phone: b.phone,
        event_date: b.event_date,
        booking_status: b.booking_status,
        payment_status: b.payment_status,
        contract_value: parseFloat(b.package_snapshot.applied_price?.toString() || '0'),
        remaining_balance: parseFloat(b.remaining_balance?.toString() || '0')
      }))
    };
  }

  /**
   * Export financial report as CSV or PDF
   */
  public static async exportReport(
    options: IReportQueryOptions,
    format: 'csv' | 'pdf' = 'csv'
  ): Promise<{ content: string | Buffer; filename: string; contentType: string }> {
    const reportData = await this.getFinancialReport(options);

    const periodLabel = options.year
      ? `${options.year}${options.month ? `-${String(options.month).padStart(2, '0')}` : ''}`
      : 'All-Time';

    if (format === 'pdf') {
      const pdfBuffer = await PdfService.generateFinancialReportPdf(reportData, periodLabel);
      return {
        content: pdfBuffer,
        filename: `Financial-Report-${periodLabel}.pdf`,
        contentType: 'application/pdf'
      };
    }

    // Default: CSV Export
    const headers = 'Order_ID,Client_Name,Phone,Event_Date,Booking_Status,Payment_Status,Contract_Value_BDT,Remaining_Balance_BDT\n';
    const rows = reportData.bookings.map((b: any) => {
      const orderId = b.order_id || 'N/A';
      const eventDate = b.event_date ? new Date(b.event_date).toISOString().split('T')[0] : '';
      return `"${orderId}","${b.client_name}","${b.phone}","${eventDate}","${b.booking_status}","${b.payment_status}",${b.contract_value},${b.remaining_balance}`;
    });

    return {
      content: headers + rows.join('\n'),
      filename: `Financial-Report-${periodLabel}.csv`,
      contentType: 'text/csv'
    };
  }
}
